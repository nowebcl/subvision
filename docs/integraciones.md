# Guía de Integraciones Externas — SUBVISION (SERVIROV)

Este documento describe los pasos exactos para conectar las credenciales de producción en el archivo `.env` (o en las variables de entorno de Vercel) para:
1. **Alertas de WhatsApp en Tiempo Real** (Evolution API self-hosted o Meta WhatsApp Cloud API).
2. **Despacho de Correos Oficiales con Generador de Informes PDF en Tiempo Real** (Resend o SMTP / Nodemailer).
3. **Agente IA con Contexto Estricto y Herramientas MCP** (Google Gemini API `gemini-2.5-flash`).

---

## 1. Alertas de WhatsApp en Tiempo Real (`src/services/whatsappAlertService.ts` + `/api/whatsapp-alert`)

El servicio de alertas se dispara automáticamente cuando se registra un informe o hallazgo crítico (fisura, rotura de red pecera o lobera, desgarro, cruce de líneas de fondeo, anomalía en muerto o sobretensión), o manualmente desde las tarjetas de hallazgos y estructuras.

### Opción A: Conectar con Evolution API (Self-Hosted)

1. Despliegue su instancia de Evolution API v2 (por ejemplo en Docker o VPS) y vincule el número emisor único de SERVIROV mediante código QR.
2. Abra el archivo `.env` en la raíz del proyecto y pegue las siguientes variables:
   ```env
   WHATSAPP_PROVIDER=evolution
   EVOLUTION_API_URL=https://tu-dominio-evolution.cl
   EVOLUTION_API_KEY=TU_API_KEY_DE_EVOLUTION
   EVOLUTION_INSTANCE_NAME=subvision-servirov
   ```
3. El backend enviará peticiones `POST {EVOLUTION_API_URL}/message/sendText/{EVOLUTION_INSTANCE_NAME}` con encabezado `apikey: {EVOLUTION_API_KEY}` y el número destinatario configurado en cada Centro de Cultivo (formato E.164 sin signos, ej. `56996299010`).

### Opción B: Conectar con Meta WhatsApp Cloud API (Oficial)

1. Ingrese a [Meta for Developers](https://developers.facebook.com/), cree una app de tipo **Empresa (Business)** y active el producto **WhatsApp**.
2. En **Configuración de la API**, copie el **Identificador de número de teléfono (`Phone Number ID`)** y genere un **Token de acceso permanente** en Usuarios del Sistema de Meta Business Suite.
3. Pegue en su archivo `.env`:
   ```env
   WHATSAPP_PROVIDER=meta_cloud
   META_WA_API_VERSION=v21.0
   META_WA_PHONE_NUMBER_ID=123456789012345
   META_WA_ACCESS_TOKEN=EAAG...
   ```

### Destinatario Configurable por Centro / Jefe de Centro

- Dado que los Jefes de Centro pueden rotar en cada centro de cultivo, cada centro almacena su propio número de WhatsApp destinatario (`whatsappRecipient`) editable desde **Administración → Gestión de Centros / Notificaciones WhatsApp**.
- Si ocurre una falla de red temporal en terreno, `whatsappAlertService` ejecuta **3 intentos con backoff exponencial** y registra el estado (`pending`, `retrying`, `sent`, `simulated`, `failed`) en `localStorage` (`subvision_whatsapp_dispatch_log`) sin bloquear la interfaz.

---

## 2. Generador de Informes PDF en Tiempo Real y Envío por Correo (`src/services/pdfReportGenerator.ts` + `/api/send-email`)

Al abrir el modal de envío de correo (`EmailPreviewModal`) o solicitar el envío desde el asistente IA, `generateOfficialRovReportPdf()` compila en memoria un documento PDF real con `jsPDF` + `jspdf-autotable` que incluye:
- Encabezado oficial **SUBVISION • SERVIROV** con folio y fecha/hora de compilación.
- Ficha operativa exigida por Operaciones (**Hora de Ingreso**, **Hora de Salida**, **Jornada AM/PM**, **Faena Realizada**, **Nota de Cambio de Turno / Equipo ROV**, **Observaciones de la Jornada**).
- Resumen cuantitativo de hallazgos en **Red Pecera**, **Red Lobera** (o `N/A` en centros de agua dulce como Playa Maqui), **Líneas de Fondeo** y **Fisuras Críticas**.
- Tabla técnica de hallazgos + **fotografías ROV reales embebidas en Base64** con banda OSD.

### Configuración con Resend (Recomendado)

1. Verifique su dominio (`subvision.servirov.cl`) en [Resend](https://resend.com/domains).
2. Pegue en `.env`:
   ```env
   RESEND_API_KEY=re_he3i49ZZ_...
   RESEND_FROM_EMAIL=notificaciones@subvision.servirov.cl
   ```

### Configuración Alternativa / Respaldo con SMTP (Nodemailer)

Si desea enviar a través de un servidor SMTP corporativo directo (cPanel, Google Workspace, Microsoft 365 o Zoho):
```env
SMTP_HOST=smtp.servirov.cl
SMTP_PORT=587
SMTP_USER=notificaciones@subvision.servirov.cl
SMTP_PASS=TU_CONTRASENA_SMTP
SMTP_FROM="SUBVISION - SERVIROV <notificaciones@subvision.servirov.cl>"
```

---

## 3. Agente IA con Google Gemini API (`gemini-2.5-flash`) y Contexto MCP (`src/services/mcpContextTools.ts` + `/api/chat`)

1. Obtenga una API Key gratuita en [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Pegue la clave en `.env`:
   ```env
   GEMINI_API_KEY=AIzaSy...
   ```
3. El endpoint `/api/chat` invocará automáticamente `gemini-2.5-flash` inyectando:
   - El catálogo de herramientas compatibles con **MCP (`SUBVISION_MCP_TOOLS`)**: `query_rov_findings`, `get_center_structures_and_fouling`, `get_overdue_findings_3days` y `get_subvision_app_guide`.
   - El snapshot completo en vivo de centros, estructuras, grado de suciedad, fechas de lavado e informes ROV.
   - Los **Guardrails estrictos de dominio**, que restringen al asistente exclusivamente a consultas sobre hallazgos, informes y uso de SUBVISION.
