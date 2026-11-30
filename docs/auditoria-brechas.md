# Auditoría Técnica y Análisis de Brechas (Gap Analysis) — SUBVISION

> **Fecha de Auditoría Inicial:** 20 de noviembre de 2026  
> **Arquitecto Auditor:** Ingeniero de Software Senior & Arquitecto de Sistemas  
> **Repositorio Auditado:** `SUBVISION` (React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + Supabase + Serverless Functions)  
> **Referencia de Requerimientos:** `docs/requerimientos-cliente.md`

---

## 1. Lo que YA ESTÁ IMPLEMENTADO en el Repositorio Actual

| Módulo / Archivo | Funcionalidad Existente | Estado Inicial |
| :--- | :--- | :--- |
| **Autenticación y Perfiles Base** (`src/views/LoginView.tsx`, `src/context/AppContext.tsx`) | Login con soporte híbrido Supabase Auth + fallback local; cuentas para Administrador (`admin@servirov.cl`), Operador (`operador@servirov.cl`), Piloto (`piloto@servirov.cl`) y Cliente (`cliente@servirov.cl`). Registro de nuevos usuarios y centros. | ✅ Implementado (base funcional) |
| **Visor 3D Submarino** (`public/visor.html`, `src/components/shared/Infrastructure3DViewer.tsx`) | Escena Three.js interactiva con jaulas, mallas peceras/loberas, boyas, líneas de fondeo, muertos de anclaje, marcadores 3D clicables, drawer lateral con fotografía OSD, calendario de hallazgos y formulario modal para registrar nuevos hallazgos en el visor. **REGLA INQUEBRANTABLE: NO TOCAR NI REEMPLAZAR.** | ✅ Implementado e Intocable |
| **Tabla de Informes ROV** (`src/views/DashboardView.tsx`) | Listado paginado de informes ROV con búsqueda por texto, filtro por piloto, filtro por estado de puerto (`Abierto` / `Cerrado`), enlace directo al Visor 3D (`/visor.html?center=...&report=...`), modal de creación de informe y vista de Portal Cliente / Administración. | ✅ Implementado (requiere ampliación de campos operativos) |
| **Persistencia Híbrida** (`src/lib/supabase.ts`, `src/context/AppContext.tsx`) | Sincronización automática entre Supabase (`aquaculture_centers`, `rov_reports`, `operator_activities`, `profiles`) y `localStorage`. | ✅ Implementado |
| **Simulador Visual de Teléfono / WhatsApp** (`src/components/shared/PhoneAlertModal.tsx`, `src/views/WhatsAppAutomationsView.tsx`) | Modal visual que simula la pantalla de un smartphone con WhatsApp Business de SERVIROV y constructor de reglas de telemetría. | ✅ Implementado (solo simulación visual, sin despacho REST real) |
| **Endpoint Serverless de Correo con Resend** (`api/send-email.js`, `vite.config.ts`) | Proxy backend para envío de correos electrónicos con adjuntos en Base64 a través de Resend (`notificaciones@subvision.servirov.cl`). | ✅ Implementado (falta generador PDF real y soporte fallback/validación) |

---

## 2. Lo que ESTÁ INCOMPLETO o TIENE ERRORES

| ID Brecha | Componente / Archivo | Problema o Limitación Detectada | Impacto en Requerimientos del Cliente |
| :--- | :--- | :--- | :--- |
| **GAP-01** | `src/components/shared/EmailPreviewModal.tsx` (Líneas 119-138) | **Adjunta un PDF estático de prueba (`/informe_subvision.pdf`):** Cuando el usuario envía un informe por correo, `fetchReportPdfBase64()` descarga el archivo estático `/informe_subvision.pdf` de `public/` en lugar de generar un PDF real con los datos, hallazgos, horarios, observaciones y fotos del informe seleccionado. | **Crítico (REQ-08 / Fase 3):** El cliente señaló en el Audio 2 (`[13:27 - 13:32]`) que el PDF adjunto era solo de prueba y exigió que el PDF enviado por correo sea el informe real generado en tiempo real. |
| **GAP-02** | `src/views/FindingsView.tsx` (Líneas 19-83, 152-181) | **Falta filtro por Rango de Fechas (Fecha Inicio / Fecha Término), exportación de Informe de Hallazgos por fechas y centros dinámicos:** El selector de centros en `FindingsView` tiene solo 3 centros hardcodeados (`centro-pilpilehue`, `centro-apiao`, `centro-quellon`) ignorando centros nuevos o Playa Maqui, no tiene filtro `fechaInicio` / `fechaTermino` y no permite exportar el informe PDF de hallazgos filtrados. | **Alto (REQ-04 / Audio 1 `[10:24 - 10:42]`):** El cliente pidió explícitamente escoger fecha de inicio y fecha de término en Hallazgos y descargar el informe de los hallazgos encontrados en ese período. |
| **GAP-03** | `src/components/shared/Sidebar.tsx`, `src/components/shared/BottomNavBar.tsx`, `src/views/InstallationsView.tsx` | **Sección llamada "Módulos" sin gestión de las 5 Estructuras del centro ni Control Semanal de Suciedad (Biofouling) y Fecha de Lavado:** La navegación dice `Módulos` en vez de `Estructuras` (solicitado en Audio 1 `[19:07 - 19:16]`), no incluye las 5 estructuras típicas (`Módulos`, `Pontón`, `OXXO`, `Ensilaje`, `Plataforma de Materiales`), y los pilotos no pueden actualizar el **Grado de Suciedad** (`Limpio`, `Leve`, `Moderado`, `Sucio`), subir foto de revisión semanal (viernes) ni marcar **"Lavada"** registrando la fecha de lavado. | **Alto (REQ-02, REQ-03 / Audio 1 `[19:05 - 23:07]`):** Es uno de los diferenciadores clave frente a Aquaform pedidos por el cliente. |
| **GAP-04** | `src/views/DashboardView.tsx`, `src/context/AppContext.tsx` | **Formulario de Informe ROV y Plantilla de Correo sin campos exigidos por Operaciones (Estándar Nelson Barriga / Camanchaca):** `ROVReport` no almacena `horaIngreso`, `horaSalida`, `jornada` (`AM`/`PM`), `faenaRealizada`, `notaTurnoEquipo` (cambio de turno / equipo ROV), `observacionesFaena` ni `lineasFondeoInspeccionadas` / `areasAvance`. | **Alto (REQ-01, REQ-07 / Audio 2 `[16:03 - 17:45]`):** Operaciones exige estos campos en cada correo e informe diario. |
| **GAP-05** | `src/components/shared/AIChatbotWidget.tsx`, `src/views/MultimodalAIView.tsx`, `api/chat.js`, `vite.config.ts` | **Asistente IA acoplado a DeepSeek sin Gemini 2.5 Flash, sin arquitectura MCP, sin Guardrails estrictos de dominio y con contexto truncado:** El chatbot usa `deepseek-chat` con una API key hardcodeada en `vite.config.ts`, solo inyecta 3 jaulas del centro actual, simula el envío de correo en `AIChatbotWidget` con un `setTimeout` falso (líneas 55-97) en vez de enviar el PDF real, y no tiene guardrails estrictos para rechazar preguntas fuera de los hallazgos, informes y uso de la app. | **Crítico (REQ-13 / Fase 4):** Debe usar **Google Gemini API (`gemini-2.5-flash`)**, herramientas compatibles con **MCP**, acceso a todos los datos reales y **System Prompt estricto (Guardrails de dominio)**. |
| **GAP-06** | `src/data/mockData.ts`, `src/context/AppContext.tsx` | **Falta el Centro Playa Maqui (Frutillar - Agua Dulce) y el piloto Nelson Barriga:** El cliente detalló en ambos audios el nuevo contrato en **Centro Playa Maqui (Frutillar, Lago Llanquihue)** con 2 módulos (`Módulo 100` y `Módulo 200`), formato chocolate `2x7` (14 jaulas de 15x15m) y **solo redes peceras (sin red lobera por ser agua dulce)**. | **Medio-Alto (REQ-10 / Audio 1 `[16:46 - 17:20]`, Audio 2 `[22:38 - 25:50]`):** Indispensable para la operación y demostración del cliente en Frutillar. |
| **GAP-07** | `src/views/FindingsView.tsx`, `src/views/InstallationsView.tsx` | **Permisos de Rol Cliente / Centro incompletos:** Aunque en `DashboardView` se oculta el botón `+ Nuevo` para el rol `Cliente`, en otras vistas el rol `Cliente` aún ve acciones operativas de edición o despacho que corresponden al piloto/supervisor. | **Medio (REQ-11 / Audio 2 `[27:05 - 28:25]`):** El perfil de Centro/Cliente debe ser estrictamente de monitoreo, consulta, descarga de informes y visualización 3D. |

---

## 3. Lo que FALTA CONSTRUIR DESDE CERO

1. **Sistema de Recordatorio Automático al 3er Día y Levantamiento de Hallazgos (`REQ-05`):**
   - Algoritmo que evalúe la antigüedad en días de cada hallazgo/informe con anomalías abiertas (`estadoHallazgo: 'pendiente' | 'solucionado'`).
   - Cuando un hallazgo lleva **≥ 3 días sin levantarse**, mostrar un banner/recordatorio interactivo no intrusivo al piloto (`"Recordatorio de Seguimiento (≥ 3 días): ¿Este hallazgo fue solucionado? [Sí, solucionado] [No, sigue pendiente]"`), permitiendo cerrarlo con un clic en la misma plataforma (como pidió el cliente en Audio 1 `[14:08 - 15:35]` y Audio 2 `[18:14 - 18:36]`).
2. **Configurador de Plantillas de Estructura de Centros (`2x7`, `2x8`, `2x10` Chocolate vs `1x8` Tren, Marítimo vs Agua Dulce) y Matriz Visual de Última Revisión por Jaula (`REQ-09`, `REQ-12`):**
   - Generador automático de estructura de módulos al crear o configurar un centro: elección de formato **Chocolate (`2xN`)** o **Tren (`1xN`)**, módulos (`Módulo 100`, `Módulo 200`, `Módulo 300`), tamaño (`15x15m`) y ambiente (**Agua Dulce: Solo Pecera** vs **Marítimo: Pecera + Lobera + Fondeo**).
   - **Layout / Matriz de Avance y Última Revisión por Colores y Fechas**: vista rápida de cuándo fue revisada y lavada por última vez cada jaula/estructura.
3. **Servicio Desacoplado de Alertas WhatsApp en Tiempo Real (`src/services/whatsappAlertService.ts` + `/api/whatsapp-alert`) (`REQ-06` / Fase 2):**
   - Soporte dual **Evolution API** (self-hosted) y **Meta WhatsApp Cloud API** mediante variables de entorno limpias (`.env.example`).
   - Número de WhatsApp destinatario configurable por Centro de Cultivo (para soportar rotación de Jefes de Centro).
   - Disparo automático ante fisuras, roturas de red, cruces de línea de fondeo o emergencias críticas registradas tanto en la app como desde el Visor 3D.
   - Cola asíncrona con reintentos (exponential backoff), persistencia de historial de envíos (`pending`, `retrying`, `sent`, `failed`) y cero bloqueo de UI.
4. **Motor Dinámico de Generación de Informes PDF Reales (`src/services/pdfReportGenerator.ts`) (`REQ-08` / Fase 3):**
   - Compilación 100% en tiempo real con `jspdf` + `jspdf-autotable` produciendo tanto `Blob` (para descarga directa y previsualización real en `<iframe>` / visor PDF) como `Base64` (para envío inmediato como adjunto real por `/api/send-email`).
   - Inclusión de todos los datos reales: encabezado oficial SERVIROV / SUBVISION, metadatos de faena (centro, fecha, hora ingreso/salida, jornada, piloto, jefe de centro, puerto, turno/equipo ROV, faenas solicitadas), resumen cuantitativo (red pecera, red lobera, fondeos, mortalidad), tabla detallada de hallazgos con evidencias fotográficas reales embebidas en Base64, estado de fisuras, telemetría oceanográfica y matriz de suciedad/lavado.
5. **Backend y Agente IA con Google Gemini (`gemini-2.5-flash`), Herramientas MCP y Guardrails Estrictos de Dominio (`REQ-13` / Fase 4):**
   - Endpoint `/api/chat` actualizado para consumir **Google Gemini API (`gemini-2.5-flash`)** con soporte de **Function Calling / MCP Tools** (`src/services/mcpContextTools.ts`) sobre los datos reales de la aplicación.
   - System Prompt con **Guardrails estrictos de dominio**: solo responde consultas sobre hallazgos registrados, informes generados, estado estructural/suciedad de centros y uso de la aplicación SUBVISION, rechazando cortésmente cualquier consulta ajena al dominio.

---

## 4. Registro de Ejecución y Estado de Completitud (100% Completado)

- [x] **Fase 1.1 - 1.3:** Transcripción completa de los dos audios de reunión con el cliente (`Voz 261014_122416.m4a` y `Voz 261030_111509.m4a`) en `docs/requerimientos-cliente.md` y Auditoría de Brechas en `docs/auditoria-brechas.md`.
- [x] **Fase 1.4:** Implementación de todos los requerimientos del cliente respetando el diseño minimalista original y sin tocar el Visor 3D (`public/visor.html`):
  - **Centro Playa Maqui (Frutillar — Agua Dulce):** Formato Chocolate `2x7` (14 jaulas de `15x15m`), 2 módulos (`Módulo 100` y `Módulo 200`), solo redes peceras (sin red lobera por ser agua dulce) y piloto **Nelson Barriga**.
  - **Sección "Estructuras" (antes "Módulos"):** Gestión de las 5 estructuras operativas del centro (`Módulos`, `Pontón`, `OXXO`, `Ensilaje`, `Plataforma de Materiales`), clasificación semanal de **Grado de Suciedad** (`Limpio`, `Leve`, `Moderado`, `Sucio`), subida de fotografía de evidencia, marcado de **"Lavada"** con **Fecha de Lavado** (`lastCleaned`), control diario de **Líneas de Fondeo Inspeccionadas** y descarga en PDF del Informe de Suciedad y Lavado.
  - **Filtro por Rango de Fechas (`Fecha Inicio` / `Fecha Término`) e Informe PDF en Hallazgos:** Selector dinámico de centros (incluyendo Playa Maqui), filtro de fechas desde/hasta, filtro de estado (`Pendientes` vs `Solucionados`) y exportación directa en PDF del informe de hallazgos del período.
  - **Sistema de Recordatorio Automático al 3er Día ("¿Este hallazgo fue solucionado? Sí / No"):** Detección automática de hallazgos con ≥ 3 días abiertos y cierre en un clic desde `Informes ROV` y `Hallazgos`.
  - **Estándar de Informes y Correo Exigido por Operaciones (Camanchaca / Nelson Barriga):** Inclusión de `Hora de Ingreso`, `Hora de Salida`, `Jornada (AM/PM/Completa)`, `Faena Realizada`, `Nota Turno / Equipo ROV` y `Observaciones Detalladas de la Faena`.
  - **Configurador de Plantillas de Estructura de Centros (`2x7 / 2x8 / 2x10 Chocolate` vs `1x8 Tren`, `Agua Dulce` vs `Marítimo`) y Permisos Solo Lectura para Rol `Cliente`.**
- [x] **Fase 2:** Servicio desacoplado de Alertas WhatsApp en Tiempo Real (`src/services/whatsappAlertService.ts`, `api/whatsapp-alert.js`, middleware en `vite.config.ts`, `.env.example`, `docs/integraciones.md`) compatible con **Evolution API** y **Meta WhatsApp Cloud API**, con cola de reintentos y destinatario configurable por centro.
- [x] **Fase 3:** Motor de generación dinámica de informes PDF en tiempo real (`src/services/pdfReportGenerator.ts` con `jspdf` + `jspdf-autotable`) integrado en `EmailPreviewModal.tsx`, `AIChatbotWidget.tsx`, `DashboardView.tsx`, `FindingsView.tsx` e `InstallationsView.tsx`, adjuntando el PDF compilado en Base64 real en `/api/send-email` (con soporte Resend + SMTP/Nodemailer).
- [x] **Fase 4:** Agente IA con **Google Gemini API (`gemini-2.5-flash`)**, herramientas compatibles con **MCP (`src/services/mcpContextTools.ts`)** y **Guardrails estrictos de dominio** verificados en vivo en `/api/chat`.
- [x] **Verificación Continua:** `npx tsc --noEmit` (0 errores) y `npm run build` (`vite build` exitoso en 634ms).
