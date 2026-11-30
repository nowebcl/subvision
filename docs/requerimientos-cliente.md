# Levantamiento Profundo de Requerimientos del Cliente — SUBVISION (SERVIROV)

> **Rol:** Ingeniero de Software Senior & Arquitecto de Sistemas  
> **Proyecto:** Plataforma SUBVISION — Sistema de Telemetría, Inspección Submarina ROV y Gestión de Activos Acuícolas  
> **Cliente:** SERVIROV (Servicios de Inspección Submarina con ROV para la industria salmonera: Camanchaca, MultiX, centros de mar y agua dulce)  
> **Fuentes Auditadas:**  
> 1. `Voz 261014_122416.m4a` (Reunión presencial del 14 de octubre — Duración: 23m 18s)  
> 2. `Voz 261030_111509.m4a` (Reunión presencial del 30 de octubre — Duración: 29m 11s)

---

## 1. Contexto del Negocio y Posicionamiento Estratégico

**SERVIROV** presta servicios de inspección submarina mediante robots ROV (Remotely Operated Vehicles) a compañías salmoneras (principalmente **Camanchaca** en centros marítimos y de agua dulce como **Playa Maqui en Frutillar**). Actualmente la industria utiliza sistemas heredados como **Aquaform**, los cuales presentan graves limitaciones operativas identificadas en el diálogo con el cliente:

1. **Desconexión y operación manual ("como un bloc de notas"):** En Aquaform no hay trazabilidad en tiempo real entre lo que registra un piloto en un turno y el estado vivo de las jaulas, mallas o líneas de fondeo.
2. **Falta de cobertura de Fondeos:** Aquaform solo cubre redes peceras y loberas, dejando fuera la inspección de **líneas de fondeo** (boya → cadena/cabo → tensores/taloneras → muerto/anclaje en el fondo marino), donde SERVIROV inicia campañas fuertes y donde ocurren anomalías críticas como **cruces de líneas por roce** o anomalías en el muerto.
3. **Acumulación de hallazgos antiguos sin cerrar ("hallazgos del año de Loli"):** Los pilotos registran roturas u observaciones y olvidan darlas de baja cuando ya fueron reparadas, provocando reclamos de los jefes de área de la salmonera.
4. **Falta de control semanal de Biofouling / Suciedad y Lavado de Redes:** Una vez por semana (generalmente los viernes), los pilotos inspeccionan el grado de suciedad (fouling) de los módulos y estructuras (pontón, OXXO, ensilaje, materiales), pero el software actual no permite clasificar el nivel de suciedad (`Limpio`, `Leve`, `Moderado`, `Sucio`) ni registrar la fecha en que la red fue `Lavada`.
5. **Falta de alertas instantáneas a Jefes de Centro en tránsito:** Cuando ocurre una rotura o emergencia, los jefes de centro están en terreno o conduciendo y necesitan recibir una alerta estructurada por **WhatsApp en tiempo real** al número del jefe de ese centro específico.

---

## 2. Análisis Senior de Requerimientos Explícitos e Implícitos

### 2.1. Requerimientos Explícitos Extraídos del Diálogo

| ID | Módulo / Área | Requerimiento Explícito del Cliente | Referencia en Audios |
| :--- | :--- | :--- | :--- |
| **REQ-01** | **Inspección de Fondeos y Avance Diario** | Permitir registrar inspecciones de líneas de fondeo (boya, cabo, tensores, taloneras, muerto), incluyendo anomalías como **cruce de líneas**, sobretensión o desgaste en muerto, así como observaciones operativas del día (ej. *"mal clima, no pudimos seguir"*, *"se enredó el robot"*, cantidad de líneas revisadas en la jornada). | Audio 1 `[01:54 - 04:41]`, Audio 2 `[00:03 - 01:15]` |
| **REQ-02** | **Renombrar "Módulos" a "Estructuras" y Gestión de 5 Tipos de Estructura** | En la navegación lateral e interior, renombrar/enfocar la sección como **Estructuras** (`Informes ROV`, `Estructuras`, `Hallazgos`, `Agente IA`). Soportar las estructuras clásicas de un centro acuícola: **Módulos de Jaulas (Módulo 100, Módulo 200, etc.)**, **Pontón**, **OXXO (Plataforma de Oxígeno)**, **Ensilaje** y **Plataforma de Materiales**. | Audio 1 `[19:05 - 19:55]` |
| **REQ-03** | **Control Semanal de Grado de Suciedad (Biofouling) y Registro de Lavado** | En la pestaña de Estructuras/Módulos, permitir que los pilotos clasifiquen por jaula/estructura el **Grado de Suciedad** (`Limpio`, `Leve`, `Moderado`, `Sucio`), suban fotografía de evidencia (inspección semanal de los viernes) y marquen la opción **"Lavada / Fueron Lavadas"** registrando la **fecha exacta de lavado**, además de poder exportar un informe de suciedad/lavado. | Audio 1 `[19:58 - 23:07]` |
| **REQ-04** | **Filtro por Rango de Fechas (Inicio / Término) e Informe en Vista Hallazgos** | En la vista **Hallazgos**, incorporar selectores de **Fecha de Inicio** y **Fecha de Término** (además del filtro por centro activo y severidad) y un botón para **generar/descargar en PDF el Informe Consolidado de Hallazgos** encontrados en ese rango de fechas. | Audio 1 `[10:24 - 10:44]`, `[12:55 - 13:15]` |
| **REQ-05** | **Recordatorio Automático al 3er Día y Cierre Rápido de Hallazgos ("¿Fue solucionado? Sí / No")** | Todo hallazgo abierto que cumpla **3 o más días** sin levantarse debe disparar un recordatorio automático visible para el piloto/operador al ingresar a la plataforma y en la vista de Hallazgos: *"¿Este hallazgo fue solucionado? [Sí, solucionado] / [No, sigue pendiente]"*. Al confirmar **Sí**, el hallazgo cambia a estado resuelto/levantado (o se archiva/elimina de pendientes activos) registrando fecha y usuario de cierre. | Audio 1 `[14:05 - 15:35]`, Audio 2 `[18:11 - 18:38]` |
| **REQ-06** | **Alertas de WhatsApp en Tiempo Real con Destinatario Configurable por Centro** | Número emisor único de SERVIROV, pero **número de teléfono/WhatsApp destinatario configurable por cada Centro de Cultivo** (por rotación de Jefes de Centro). Disparo automático y manual cuando se registra una fisura, rotura de red, cruce de línea o emergencia crítica. | Audio 1 `[12:12 - 13:55]`, `[18:20 - 18:55]` |
| **REQ-07** | **Formato Oficial de Informes ROV y Correo Electrónico (Estándar Operaciones / Nelson Barriga)** | El formulario de informe ROV, el cuerpo del correo oficial y el PDF generado deben incluir los campos exigidos por Operaciones (ej. Camanchaca): **Centro**, **Hora de Ingreso**, **Hora de Salida**, **Jornada (AM/PM)**, **Faena Realizada** (ej. *Inspección red pecera módulo 200, inspección red lobera módulo 200*), **Nota de Turno / Equipo ROV** (ej. *cambio de turno / equipo ROV*), **Observaciones detalladas de la faena** y **Áreas de avance / Última fecha de revisión por jaula**. | Audio 2 `[15:05 - 17:45]` |
| **REQ-08** | **Generación Dinámica de PDF Real y Despacho por Correo desde `notificaciones@subvision.servirov.cl`** | Reemplazar el PDF de prueba estático (`/informe_subvision.pdf`) por un motor real que compile en tiempo real el PDF oficial del informe seleccionado al momento de enviarlo por correo o descargarlo, adjuntándolo en Base64 real vía API de correo. | Audio 2 `[12:40 - 14:05]`, `[15:05 - 15:55]` |
| **REQ-09** | **Configurador / Plantillas de Estructura de Centros (Formato "Chocolate" 2xN vs "Tren" 1xN y Mar vs Agua Dulce)** | Al crear o configurar un centro, permitir elegir la plantilla estructural de sus módulos: **Estilo Chocolate (`2x7`, `2x8`, `2x10`)** o **Estilo Tren (`1x8`)**, cantidad de módulos (`Módulo 100`, `Módulo 200`, `Módulo 300`), dimensiones (`15x15m`, `20x20m`, `30x30m`) y tipo de ambiente (**Agua Dulce / Lago: solo red pecera, sin lobera** vs **Marítimo: red pecera + red lobera**). | Audio 2 `[19:50 - 25:50]` |
| **REQ-10** | **Incorporación del Centro Playa Maqui (Frutillar - Agua Dulce) y Perfiles de Pilotos** | Incluir el **Centro Playa Maqui (Frutillar, Lago Llanquihue)**: agua dulce (solo redes peceras, sin loberas), 2 módulos (`Módulo 100` y `Módulo 200`) en formato chocolate `2x7` (14 jaulas de 15x15m), junto con los pilotos mencionados en la operación (incluyendo a **Nelson Barriga**, **Cristian Barcena Córdova**, **Carlos Varas**, **Hugo Díaz**, **Daniel Toro**) y cuenta de centro. | Audio 1 `[16:46 - 17:20]`, Audio 2 `[22:38 - 25:50]`, `[27:00 - 27:30]` |
| **REQ-11** | **Control de Permisos por Rol (Modo Solo Lectura / Visor para Cliente / Centro)** | Cuando ingresa una cuenta con rol **Cliente / Centro** (ej. jefe de centro de la salmonera), debe operar en **modo lectura/monitoreo**: puede ver informes, filtrar hallazgos, descargar PDFs y abrir el Visor 3D, pero **no puede crear, editar ni eliminar informes ni modificar estructuras**. | Audio 1 `[02:44 - 02:55]`, `[03:50 - 04:08]`, Audio 2 `[27:05 - 28:25]` |
| **REQ-12** | **Matriz Visual de Avance y Última Revisión por Jaula ("Layout por Colores y Fechas")** | Mostrar en la plataforma un control visual por colores y fechas de cuándo fue la última vez que se inspeccionó cada jaula/red (pecera, lobera, fondeo), respondiendo de inmediato a la pregunta de gerencia: *"¿Cuándo fue la última vez que lo revisaron?"*. | Audio 2 `[17:10 - 17:50]` |
| **REQ-13** | **Agente IA Acotado al Dominio de Hallazgos, Informes y Uso de la App** | El asistente IA debe responder consultas específicas sobre los hallazgos registrados (ej. *"¿qué falla hubo en tal fecha?"*, *"dame un resumen de hallazgos de tal fecha a tal fecha"*), informes y uso de la plataforma, con control de contexto real y guardrails estrictos para no desviarse ni gastar tokens fuera del dominio. | Audio 1 `[10:45 - 12:08]` |

---

### 2.2. Necesidades Implícitas del Negocio Acuícola / ROV y Casos Borde

1. **Diferenciación Estructural Agua Dulce vs. Agua de Mar:**
   - En centros de lago/agua dulce (como **Playa Maqui** en Frutillar), no existen lobos marinos, por lo que las jaulas **no tienen red lobera**; forzar una red lobera en un centro de agua dulce sería un error de dominio frente al cliente.
2. **Sincronización Multi-Pestaña entre el Visor 3D (`/visor.html`) y la Aplicación React:**
   - El Visor 3D se abre en una pestaña independiente (`target="_blank"`) y guarda nuevos hallazgos en `localStorage` y Supabase. La aplicación principal debe escuchar eventos `storage` y `focus` para reflejar instantáneamente cualquier hallazgo creado en el Visor 3D y disparar la alerta de WhatsApp en tiempo real si el hallazgo es crítico.
3. **Resiliencia ante Fallas de Red en Alta Mar / Pontones:**
   - En centros como Pilpilehue, Apiao, Quellón o Playa Maqui la conectividad puede ser intermitente. Las alertas de WhatsApp deben contar con **cola de reintentos con backoff** y registro de estado (`pending`, `retrying`, `sent`, `failed`) sin bloquear jamás el hilo principal de la UI.
4. **Trazabilidad del Cierre de Hallazgos (Auditoría):**
   - Cuando un hallazgo vencido (>3 días) se marca como *"Solucionado = Sí"*, no basta con borrarlo sin rastro: debe quedar registrado en el historial de actividades (`logActivity`) quién lo cerró y cuándo, y debe poder filtrarse entre hallazgos **Activos/Pendientes** y **Solucionados/Cerrados**.
5. **Generación PDF 100% Determinista y Autónoma:**
   - Si el piloto crea un informe nuevo hoy con 3 hallazgos, horario 08:00 a 17:30, jornada PM y observaciones de lavado, y presiona "Enviar Correo" o "Descargar PDF" 5 segundos después, el PDF adjunto en el correo debe contener exactamente esos datos recién ingresados, nunca un PDF pre-fabricado.

---

## 3. Transcripción Completa y Cronológica de los Audios

### 3.1. Audio 1: `Voz 261014_122416.m4a` (14 de Octubre — 23m 18s)

```text
[00:00 - 00:04] ...y por ejemplo poner un hallazgo...
[00:04 - 00:07] ...ya me puedo acercar, pero ahí hay un hallazgo...
[00:07 - 00:09] ...y yo pincho ese hallazgo...
[00:09 - 00:11] ...me debería aparecer acá...
[00:11 - 00:13] ...¿me entiendes? acá debería aparecer todo...
[00:13 - 00:17] ...la red, la jaula, la rotura, la imagen...
[00:17 - 00:20] ...que suban ustedes o el piloto nosotros...
[00:23 - 00:25] ...a ver si a este mundo lo podemos...
[00:26 - 00:29] ...la idea es que hay que vender el automotor...
[00:29 - 00:36] Ahora yo creo que el mayor valor que yo puedo dar en esta instancia es que le va a salir barato a lo que habríamos visto en un principio.
[00:37 - 00:38] ¿Barato cuánto?
[00:39 - 00:40] Yo le había dicho 5 millones.
[00:41 - 00:43] Y va a comenzar, bueno, la mitad.
[00:44 - 00:45] ¿5 millones?
[00:47 - 00:52] Incluyendo la IA, incluyendo el servidor de correo, incluyendo la infraestructura, todo.
[00:53 - 00:54] ¿5 millones el software?
[00:54 - 00:57] Sí, y además que lo mensual ya me lo están pagando.
[00:57 - 01:02] Yo dije, voy a absorberlo en la mensualidad de Serviro y yo me hago cargo de...
[01:02 - 01:05] Bueno, la actualización lo tengo que ver yo sí o sí porque yo soy el técnico.
[01:06 - 01:10] Pero cosas como crear usuarios, ver bugs, por ejemplo,
[01:10 - 01:11] mira, ¿sabes que esto no funciona?
[01:12 - 01:13] Parchar, etc.
[01:13 - 01:16] Todo eso lo hago yo con lo que ya me están pagando.
[01:23 - 01:25] Y ahí es donde entraría como...
[01:25 - 01:31] Es buena opción porque un software así anteriormente se cobra...
[01:31 - 01:35] No sé cuánto habrán cobrado por Aquaform, pero según estos clientes que tenía yo,
[01:35 - 01:37] se hizo rico prácticamente cobrando...
[01:37 - 01:41] Pero los locos de Aquaform yo no creo que le hayan vendido el software acá mancha,
[01:41 - 01:44] yo creo que ellos tienen cobrado una mensualidad.
[01:44 - 01:46] Puede ser, puede ser, sí.
[01:49 - 01:49] Puede ser.
[01:50 - 01:54] Pero en comparación con lo que se puede hacer ahora es mucha la diferencia.
[01:54 - 02:05] al final el software de agua por ejemplo si yo quiero marcar otro punto estoy realizando revisando los fondeos M o menos t ya has estado haciendo el tema y ya sabes cu son los fondeos Claro
[02:05 - 02:06] Esto es el tema.
[02:12 - 02:13] Acá hay un fondeo.
[02:13 - 02:15] Alejate un poquito y te voy a...
[02:15 - 02:15] Ya.
[02:16 - 02:17] Que también es un fondeo nosotros.
[02:17 - 02:18] Es un fondeo.
[02:18 - 02:20] Está la boya y va para abajo el fondeo.
[02:21 - 02:24] Y yo encuentro una anomalía abajo,
[02:24 - 02:25] casi en el muerto
[02:25 - 02:27] aquí
[02:27 - 02:30] entonces también tiene que ser sensible al clic aquí
[02:30 - 02:32] entonces aquí la idea sería que yo pueda
[02:32 - 02:34] el piloto me pueda pinchar
[02:34 - 02:36] es que sabéis que creo yo
[02:36 - 02:38] lo que estoy pensando yo es que si
[02:38 - 02:40] ya le damos a esto yo donde primero
[02:40 - 02:42] lo ocuparía creo yo es el fondeo
[02:42 - 02:44] ya perfecto
[02:44 - 02:46] y ahí lo que yo necesitaría es que
[02:46 - 02:48] el de Camanchaca
[02:48 - 02:50] tenga un acceso para que él pueda verlo en línea
[02:50 - 02:51] si pues claro
[02:51 - 02:53] Sí, porque esto es
[02:53 - 02:55] De hecho ya está en línea
[02:55 - 02:57] Lo que hay que crear ahora son las bases de datos de usuario
[02:57 - 03:00] Para que la información sea persistente
[03:00 - 03:01] Que no se pierda
[03:01 - 03:03] Porque esto es un prototipo, etc
[03:03 - 03:05] Pero ya pasando a la base de datos
[03:05 - 03:06] Esto ya va a ser real
[03:06 - 03:09] Entonces, ¿qué pasa? Que el piloto, por ejemplo, termina su inspección
[03:09 - 03:10] Bueno, nosotros lo que hacemos ahora
[03:10 - 03:12] Es enviar un correo
[03:12 - 03:15] Con las líneas que inspeccionó
[03:15 - 03:17] Y con las observaciones
[03:17 - 03:19] Entonces, sería mejor
[03:19 - 03:20] Que poder decirle al compañero
[03:20 - 03:22] estas líneas, métete, y él va a poder ver
[03:22 - 03:24] cuántas líneas inspeccionó en el día
[03:24 - 03:26] de hoy, no sé, a lo mejor
[03:26 - 03:28] pincharlas así, que queden
[03:28 - 03:30] de un color que signifique inspeccionadas
[03:30 - 03:32] y si pilla algo
[03:32 - 03:33] que pueda marcar un punto
[03:33 - 03:35] con una fotito y la observación
[03:35 - 03:38] entonces ahí, no sé si lo estás grabando
[03:38 - 03:40] sí, estoy grabando la pantalla
[03:40 - 03:41] pero estoy grabando el audio
[03:41 - 03:44] ¿por qué? porque ahí sería bueno, porque así
[03:44 - 03:46] el compadre de fondeo, porque a mí siempre
[03:46 - 03:48] me está impresionando, oye, no enviaste el informe
[03:48 - 03:50] oye, cuántas revisaron hoy día
[03:50 - 03:52] yo le diría no, métete a mi página
[03:52 - 03:54] métete a la cuestión con tu fado
[03:54 - 04:08] le damos a un usuario y va a poder ver ah esto bueno buena idea revisaron dos nom qu una observaci mal clima No pudimos seguir bien Claro entiendo Se me enred el robot los cabros pueden poner observaciones pero si pillan una anomal
[04:08 - 04:13] lo marquen, por ejemplo, aquí ya, darte un ejemplo, cruce de línea, porque esto no siempre
[04:13 - 04:17] está aún así, o sea, bueno, esto sí, pero por acá, por ejemplo, puede haber una plataforma
[04:17 - 04:18] que cruce para acá.
[04:19 - 04:23] Entonces, cuando esas líneas se cruzan, si están lejos no hay problema, pero si están
[04:23 - 04:25] juntas así, ahí hay una anomalía
[04:25 - 04:27] ¿por qué? porque con el roce puede cortar
[04:27 - 04:29] y puede caer la barra, entonces esos son puntos
[04:29 - 04:31] que nosotros tenemos que marcar y subir fotos
[04:31 - 04:32] por eso hacemos fondeo
[04:32 - 04:34] yo creo que lo ocuparía
[04:34 - 04:37] primero lo ocuparía creo yo en fondeo
[04:37 - 04:39] y en fondeo nosotros
[04:39 - 04:41] comenzamos en marzo
[04:41 - 04:45] ¿es ahí?
[04:45 - 04:46] sí, sí, sí
[04:46 - 04:48] pero tengo que ver ahora
[04:48 - 04:51] aquí la idea está muy buena, yo me entusiasmo
[04:51 - 04:53] porque me gusta y siempre quiero tener esto
[04:53 - 04:56] El tema sobre las lucas, ¿qué podría hacer yo?
[04:56 - 05:00] Podría, bueno, lo voy a hacer de hecho que es vender equipo, ¿está bien?
[05:01 - 05:05] Quizá vendiendo un equipo yo pueda sacar una parte ahí para poder pasarte aquí, ¿está bien?
[05:05 - 05:06] Ya.
[05:08 - 05:11] Para que tú puedas trabajar, ¿está bien?
[05:11 - 05:13] Si uno trabaja, todo el mundo trabajamos por plata.
[05:13 - 05:13] Sí.
[05:13 - 05:19] Que tú puedas trabajar y como tú me decías la otra vez, al final cuando yo esté operando, el resto.
[05:19 - 05:22] De hecho yo puedo ser flexible
[05:22 - 05:24] Como con el anticipo
[05:24 - 05:26] Lo ideal sería la mitad
[05:26 - 05:27] Que son 2 millones de clientes
[05:27 - 05:30] Y ahí yo cubro todo lo que es infraestructura
[05:30 - 05:32] Y todo el trabajo en realidad
[05:32 - 05:33] Porque después ya cuando esté funcionando
[05:33 - 05:34] Se paga el otro
[05:34 - 05:37] Cuando ya esté realmente funcionando
[05:37 - 05:38] El 50%
[05:38 - 05:40] El 50% me dice la mitad
[05:40 - 05:41] Pero por ejemplo
[05:41 - 05:44] Yo ahora no tengo eso
[05:44 - 05:46] Tiene que yo vender un equipo
[05:46 - 05:48] ¿Cuándo vende ese equipo?
[05:48 - 05:53] no sé, depende mucho de que haya un comprador y me diga, ah ya te compro dos equipos, a
[05:53 - 06:05] ejemplo puta saco la plata y te paso el estilo Claro entiendo La pregunta entonces este 50 si yo lograra tener algo ahora un ejemplo ahora
[06:05 - 06:08] la veintena, ¿veintena sí?
[06:08 - 06:10] En el veintena de octubre,
[06:11 - 06:12] darte un ejemplo,
[06:12 - 06:13] tengo un millón que me está quedando,
[06:14 - 06:15] te lo paso,
[06:15 - 06:17] me quedaría un millón y medio.
[06:17 - 06:18] Sí.
[06:19 - 06:20] Y yo vendo el robot,
[06:21 - 06:22] darte un ejemplo,
[06:22 - 06:23] principio de noviembre,
[06:23 - 06:25] te podría pasar a lo mejor el otro
[06:25 - 06:26] billón y medio, claro
[06:26 - 06:29] y ahí completo el pie, ¿te sirve así?
[06:29 - 06:31] sí, claro, y de hecho tengo otra opción
[06:31 - 06:33] porque igual puede pagar con tarjeta de crédito
[06:33 - 06:33] ¿y ya?
[06:34 - 06:36] ah, tarjeta de crédito la tengo realmente
[06:36 - 06:39] pero igual es una opción, igual puede pagar con crédito
[06:39 - 06:40] porque tengo el link de pago y
[06:40 - 06:42] puede pagar con las cuotas que sea
[06:42 - 06:45] un anticipo
[06:45 - 06:47] y eso a mí me lo pagan al tiro
[06:47 - 06:48] Mercado Pago me lo paga al tiro y usted paga
[06:48 - 06:51] cuota sin interés
[06:51 - 06:52] igual es una opción
[06:52 - 06:58] Si fuera así, y si yo lograra apuntar la plata y poder obviamente pagarte,
[07:00 - 07:01] y trabajamos en esto,
[07:02 - 07:05] la idea sería que tendrías que tenerlo así como operativo en febrero.
[07:06 - 07:07] ¿Para qué?
[07:08 - 07:11] Para que yo haga ojirle, le pide una reunión a este cabrón de fondeo,
[07:12 - 07:15] y ir con el software y mostrarle lo que vamos a hacer.
[07:15 - 07:16] Claro, funcionando.
[07:17 - 07:17] Funcionando.
[07:17 - 07:20] Y decirle, mira, nosotros en esta inspección que vamos a hacer ahora,
[07:20 - 07:22] de hecho creo que la primera inspección es
[07:22 - 07:24] contado
[07:24 - 07:26] contado hasta aquí
[07:26 - 07:28] con un centro igual es
[07:28 - 07:29] entre comillas rápido
[07:29 - 07:31] 7 días y ya están listos
[07:31 - 07:35] y entonces ahí yo decirle a este cabrón
[07:35 - 07:36] vamos a hacerlo
[07:36 - 07:38] darle su usuario y todo lo que pasa
[07:38 - 07:40] para que lo pruebe directamente
[07:40 - 07:42] y obviamente
[07:42 - 07:45] hablar con el piloto que vaya a ir
[07:45 - 07:46] y también hacerle como una leve
[07:46 - 07:48] charla
[07:48 - 07:49] para que lo sepa ocupar
[07:49 - 07:52] y lo hagan, haciendo el primer centro
[07:52 - 07:54] si resulta
[07:54 - 07:55] les compare y les gusta
[07:55 - 07:58] yo estoy seguro que nos van a agarrar con más cosas
[07:58 - 07:59] si, me imagino que si
[08:00 - 08:04] Porque la actualización tremenda de que con la aplicación que usan a esto hace mucha,
[08:05 - 08:07] además que esto tiene capacidad de ir mejorando.
[08:08 - 08:11] Ellos mismos van a decir, oye, si tuviera esto la aplicación...
[08:11 - 08:16] Porque Aquaform solamente ve PCR y lo verá, no ve fondeo.
[08:17 - 08:22] Por eso que al pecado del Darío Atrevi, como que a él no le interesaba mucho el tema,
[08:22 - 08:24] porque Aquaform cuando ve fondeo a él no le interesa.
[08:25 - 08:26] Pero esta sí vería fondeo.
[08:26 - 08:27] Sí.
[08:27 - 08:29] Es un plus.
[08:30 - 08:32] Bueno, es como...
[08:35 - 08:36] Entonces...
[08:42 - 08:45] Me volviste a entusiasmar porque no había visto el...
[08:45 - 08:47] El visor 3D me gustó...
[08:47 - 08:49] Sí, sí, lo mejore bastante ahora
[08:49 - 08:53] Ya, hasta ahí yo me acuerdo que lo había visto el visor igual estaba bonito
[08:53 - 08:55] Donde yo andaba perdido y sentí que...
[08:55 - 08:58] Que quizás estábamos como disparando para otro lado
[08:58 - 09:00] Porque ya esta primera parte, monitoreo de informe y hago, está bien.
[09:01 - 09:01] Sí.
[09:03 - 09:04] Se entiende.
[09:04 - 09:04] Igual está.
[09:04 - 09:05] El visor se entiende.
[09:06 - 09:07] El PDF se entiende.
[09:07 - 09:07] ¿A esta ahí vamos todo bien?
[09:08 - 09:08] Sí.
[09:09 - 09:09] Ya.
[09:10 - 09:14] Luego, aquí donde dice módulos, estructura y módulos, aquí...
[09:17 - 09:19] Yo aquí quedé, me hemos colocado.
[09:20 - 09:21] La vez pasada.
[09:21 - 09:21] Ya.
[09:22 - 09:23] ¿Veis?
[09:23 - 09:25] Aquí sería como...
[09:25 - 09:30] ¿Qué es lo que queremos mostrar aquí?
[09:30 - 09:32] Ahí me imagino que son los centros en realidad
[09:32 - 09:36] Los centros, o sea, lo que uno puede ver en el visor
[09:36 - 09:38] Porque los informes que aparecen primero
[09:38 - 09:41] Son los informes que van guardando los chicos
[09:41 - 09:45] Pero acá deberían aparecer directamente las instalaciones
[09:45 - 09:47] Las que están disponibles, las que están trabajando
[09:47 - 09:49] Y arriba, poder seleccionar el centro peralíaco
[09:49 - 09:54] Yo aquí, en esta plataforma, puedo subir un video
[09:54 - 10:06] s s s s pero s a ver el plan que yo estaba viendo que como que no ahorra costo tiene 120 GB de almacenamiento
[10:06 - 10:06] Ya.
[10:08 - 10:11] Si el video no se pesa aquí igual, sí.
[10:13 - 10:16] Aquí está parte del muro, estoy viendo que...
[10:17 - 10:20] ¿Qué podríamos hacer aquí? Siento que aquí está como esto está...
[10:21 - 10:22] Ya, dejémoslo ahí. Vamos allá.
[10:23 - 10:24] Ya, allá.
[10:24 - 10:30] La idea yo creo que en Hayacos, y que lo que yo he visto en la plataforma, es que tú puedas sacar un informe de Hayacos.
[10:31 - 10:39] Que tú puedas escoger una fecha de inicio, una fecha de término, y que el programa te entregue un informe de los Hayacos en contato.
[10:39 - 10:41] Entiendo, entiendo. Ya, eso lo puedo agregar.
[10:42 - 10:44] Ya, eso es importante.
[10:45 - 10:51] A ver, igual con la idea, yo lo que podría hacer también es que no sea manual, sino que la misma idea lo haga.
[10:51 - 10:53] Pero ahí tengo que ver cuántos tokens se ocupan para eso.
[10:53 - 10:56] porque la IA por ahora es como para responder
[10:56 - 10:58] cosas dentro de la aplicación
[10:58 - 10:58] por ejemplo
[10:58 - 11:02] que falla hubo el 12
[11:02 - 11:03] de septiembre
[11:03 - 11:05] y la IA va a ir al programa
[11:05 - 11:07] lo va a buscar y te va a decir la respuesta
[11:07 - 11:08] porque ya está ahí
[11:08 - 11:11] pero igual sería bueno que la misma IA
[11:11 - 11:13] o sea decirle dame un informe
[11:13 - 11:15] de tal fecha a tal fecha
[11:15 - 11:18] etcétera, eso lo puedo ver también
[11:18 - 11:20] a ver cuántos tokens gastan
[11:20 - 11:21] porque tampoco creo que
[11:21 - 11:23] como que los chicos van a estar cada rato
[11:23 - 11:24] pidiéndole cosas
[11:24 - 11:28] entonces van a hacer cosas específicas
[11:28 - 11:29] como también puedo poner
[11:29 - 11:31] un límite de preguntas a la semana
[11:31 - 11:32] o al día
[11:32 - 11:35] entonces ahí limitaríamos eso
[11:35 - 11:37] y no se ocuparía más allá de lo que
[11:37 - 11:39] tenemos comprado en tokens
[11:39 - 11:42] así que se puede limitar
[11:42 - 11:47] yo creo que aquí en el tema de los hallazgos
[11:47 - 11:49] sería bueno poder poner una page
[11:49 - 11:50] y eso
[11:50 - 11:51] el tema de la
[11:51 - 11:54] de que tú me estabas hablando recién
[11:54 - 12:04] de la IA b ac dice agente que t agente si o si no en que tu puedas hablar con
[12:04 - 12:07] si, y ahí preguntaba, ahora si le digo hola seguramente se que está desconectado al...
[12:07 - 12:12] claro, ahora lo que a todo el mundo le había gustado cuando yo hablaba con ellos
[12:12 - 12:14] era por los jefes
[12:14 - 12:16] por siempre
[12:16 - 12:20] era que por ejemplo, voy va manejando y vas a hacer un whatsapp que voy a estar
[12:20 - 12:26] Ah, rotura, debe estar inspeccionando el centro tanto.
[12:27 - 12:32] Ahí en la sección de hallazgos hay algo que dice alerta o asal.
[12:37 - 12:39] Ahora clica ahí y se va a ver una simulación.
[12:40 - 12:42] ¿Alerta o asal? ¿Dónde?
[12:42 - 12:46] Ahí en los hallazgos, en cualquier hallazgo.
[12:47 - 12:50] En verde dice alerta o asal.
[12:50 - 12:53] Esto que está aquí
[12:53 - 12:54] Son hallazgos
[12:54 - 12:55] Ahora lo estoy entendiendo
[12:55 - 13:00] Acuérdate que nosotros tenemos altos centros
[13:00 - 13:01] Solamente parece muy pílego
[13:01 - 13:03] Si tuvieramos altos centros aquí estaría lleno
[13:03 - 13:05] Arriba está para seleccionar
[13:05 - 13:07] Ahora aquí no cambia
[13:07 - 13:09] Porque es un prototipo
[13:09 - 13:12] Pero la idea es que aparezcan los hallazgos
[13:12 - 13:13] De ese centro
[13:13 - 13:14] Y ahí dice rotura
[13:14 - 13:16] Así sería como un WhatsApp
[13:16 - 13:18] Sí, esa es una simulación
[13:18 - 13:19] La pregunta es ¿A qué WhatsApp?
[13:19 - 13:22] eso hay que dejarlo listo
[13:22 - 13:24] para el whatsapp de ese centro
[13:24 - 13:26] y eso se iría cambiando
[13:26 - 13:27] si, o sea
[13:27 - 13:31] hay un jefe y ese jefe lo echa
[13:31 - 13:31] y llega otro jefe
[13:31 - 13:33] si lo podemos configurar
[13:33 - 13:36] si lo que va a ser constante acá es el número
[13:36 - 13:37] desde el que se envía
[13:37 - 13:39] que yo voy a comprar un chip
[13:39 - 13:41] hago el tema con meta, que me dé la app
[13:41 - 13:43] facebook y whatsapp
[13:43 - 13:45] y ocupamos un solo número
[13:45 - 13:46] que ese es el que va a ser constante
[13:46 - 13:48] pero el número donde van a ir
[13:48 - 13:50] ahí uno lo puede configurar
[13:50 - 13:50] porque ahí
[13:50 - 13:51] es un link
[13:51 - 13:52] es como cuando
[13:52 - 13:53] uno habla en la página web
[13:53 - 13:54] y le dice
[13:54 - 14:05] necesito estos servicios y me tira el whatsapp ya ahora eso para que no pase para que no esto que le pasa a los fondos que los tipos est alegando que puta que nos sacan
[14:05 - 14:07] los informes, tienen que eliminar esos hallazgos
[14:07 - 14:08] para que no pase eso
[14:08 - 14:10] darle un ejemplo, darle un tiempo
[14:10 - 14:13] se pille un hallazgo, pum, que la aplicación
[14:13 - 14:14] lo tenga
[14:14 - 14:16] dar tu ejemplo, tres días, al tercer día
[14:16 - 14:18] si no se ha levantado la observación
[14:18 - 14:20] que llegue una alerta
[14:20 - 14:23] o un mensaje, como yo he visto que llega la alerta
[14:23 - 14:25] un mensaje en otras cosas y que diga
[14:25 - 14:27] este hallazgo
[14:27 - 14:28] fue solucionado, si o no
[14:28 - 14:30] y eso lo pasa
[14:30 - 14:32] no se
[14:32 - 14:34] si, si, si
[14:34 - 14:36] comprar y ir a ayudar
[14:36 - 14:37] porque de repente se olvida un poco
[14:37 - 14:41] y ahí se borra automático
[14:41 - 14:43] claro, también puede ser el whatsapp
[14:43 - 14:45] o puede también aparecer aquí en la misma plataforma
[14:45 - 14:47] como un pop-up, así como donde dice necesitan
[14:47 - 14:48] ayuda, aquí puede decir
[14:48 - 14:51] no se, hay hallazgos que tienen que cerrar
[14:51 - 14:52] o borrar, no se
[14:52 - 14:54] Como un recordatorio
[14:54 - 14:56] Yo creo que sería mejor
[14:56 - 14:58] Un recordatorio para el piloto
[14:58 - 15:00] Cuando ingrese, ah, yo le tengo que hacer mi informe
[15:00 - 15:02] La cica está un menos toque
[15:02 - 15:04] Si hay una misma
[15:04 - 15:06] ¿Puedo solucionar así o no?
[15:06 - 15:08] Entonces el compario puede ir sacando su ayacu
[15:08 - 15:10] Claro, si, si, se puede automatizar eso también
[15:10 - 15:12] Pero lo mejor es hacerlo aquí mismo
[15:12 - 15:14] No en Guasán, que la cica está un menos toque
[15:14 - 15:16] Tiene razón, mejor hacerlo aquí mismo
[15:16 - 15:18] Pero yo creo que esa sería la forma
[15:18 - 15:20] Más rápida y mejor de sacar su ayacu
[15:20 - 15:22] eso hay algo, porque esos ganas de Acuaforn nos tienen
[15:22 - 15:23] chatos con la cuestión.
[15:23 - 15:24] Claro.
[15:24 - 15:27] Y que eso sería una buena forma de vender
[15:27 - 15:30] quizás la... porque viendo yo los problemas
[15:30 - 15:31] que tiene con Acuaforn...
[15:31 - 15:33] Es que eso hay que atacar, pues.
[15:33 - 15:35] Es que atacar los problemas que tienen y solucionarlos.
[15:35 - 15:37] Y ese es uno de los problemas.
[15:37 - 15:40] El otro problema era que no tenía fonteo, que ya lo solucionamos.
[15:40 - 15:42] El otro tema era el tema del WhatsApp,
[15:42 - 15:43] que también ya lo hace el start.
[15:44 - 15:46] Nada más se llama entusiasmático y yo creo que le vamos a dar.
[15:46 - 15:47] Pero el tema es la plata.
[15:47 - 15:47] con la planta
[15:47 - 15:50] yo puedo revisar
[15:50 - 15:51] yo te podría pasar
[15:51 - 15:51] un millón ahora
[15:51 - 15:53] el millón y medio
[15:53 - 15:54] para hacer el 50%
[15:54 - 15:55] esperamos un poco
[15:55 - 15:56] que te hagan a vender
[15:56 - 15:56] un equipo
[15:56 - 15:57] yo vendo un equipo
[15:57 - 15:58] y te paso a hacer
[15:58 - 15:59] otro millón y medio
[15:59 - 15:59] yo hago un
[16:00 - 16:04] Si puedo hacer que empiezo a trabajar desde ahora porque me interesa bastante este proyecto,
[16:05 - 16:09] de hecho de lo que estoy haciendo porque yo hago sistemas de reserva, cosas pequeñas,
[16:09 - 16:15] e-commerce, tiendas, pero esto para mí es un proyecto que me interesa bastante
[16:15 - 16:20] porque pude hacerlo también con los chicos de Robótica en CUT pero al final no salió muy bien
[16:20 - 16:24] y ocupaban el otro, entonces para mí me sirve un montón.
[16:24 - 16:26] Así que con eso podemos hacerlo.
[16:26 - 16:27] ¿Y qué más?
[16:27 - 16:29] Esto yo lo necesito, como decía
[16:29 - 16:31] Bueno, él me dijo que si fuera enero
[16:31 - 16:33] Me fuera antes, porque hay que probarlo
[16:33 - 16:34] Sí, ¿verdad?
[16:34 - 16:36] Yo, a ver
[16:36 - 16:39] Otra cosa más
[16:39 - 16:41] Te hablaba que en marzo yo tengo fondeo
[16:41 - 16:43] Estaba pensando, así como voy
[16:43 - 16:44] Y acordándome
[16:44 - 16:46] Por lo que me dijeron
[16:46 - 16:49] Las disitaciones, sí o sí nosotros vamos a entrar
[16:49 - 16:49] A frutillar
[16:49 - 16:52] En un centro que se llama Playa Maki
[16:52 - 16:54] Que está ahí, aquí un frutillar abajo
[16:54 - 16:57] Ese centro no depende
[16:57 - 16:58] tanto de este guante de operaciones pesca
[16:58 - 17:00] que me está haciendo un rago
[17:00 - 17:02] pertenece a otra área
[17:02 - 17:04] yo creo que ahí igual sería bueno
[17:04 - 17:06] meter esto
[17:06 - 17:08] y para eso estaríamos hablando de diciembre
[17:08 - 17:10] es que yo el tema de
[17:10 - 17:12] ellos ahí tienen puras peceras
[17:12 - 17:14] no tienen loberas
[17:14 - 17:16] tienen solo peceras porque en el lago
[17:16 - 17:18] no anda lobo, entonces solamente tienen la pecera
[17:18 - 17:19] pero quizás ahí sería bueno
[17:19 - 17:22] yo puedo hablar con el jefe, pedir una autorización
[17:22 - 17:24] que entremos, aparte ya nos queda cerca
[17:24 - 17:26] podemos ir a los... bueno nos juntamos
[17:26 - 17:33] nos vamos, entramos y para que tú salgas como decía la red de varias dudas de cosas que tengo que ver ahí
[17:33 - 17:37] porque como no me dedico al área, hay cosas que no voy a conocer 100%
[17:37 - 17:42] Claro, entonces ahí podemos hacer una visita al terreno, tú puedes conocer como se los muevo
[17:42 - 17:59] tendr que los pilotos que mand para all ya vayan con una capacitaci de la plataforma qu Para que empezamos a trabajar y hacemos una reuni con estos j a esos j les gusta todo este show
[17:59 - 18:03] a los de agua dulce. Y les mostramos, esto es lo que va a pasar, los chicos van a hacer
[18:03 - 18:10] esto todos los días y tú vas a poder ir viendo, te ha llegado informes y ahora si la persona
[18:10 - 18:13] quiere entrar o es que presente y tenerle un acceso
[18:13 - 18:15] porque él puede ingresar como a mirar
[18:15 - 18:17] claro, para que lo pruebe
[18:17 - 18:19] y yo con esto, si conflictamos ahora
[18:19 - 18:20] yo lo primero que haría
[18:20 - 18:22] sería empezar a
[18:22 - 18:24] moverme con la vida de WhatsApp
[18:24 - 18:26] ya que lo empezaría a hacer llevando a la casa
[18:26 - 18:28] porque como le comentaba, es algo que uno
[18:28 - 18:30] ve como sencillo como programador
[18:30 - 18:32] pero lamentablemente tiene que ser
[18:32 - 18:33] la oficial
[18:33 - 18:36] y para eso tengo que crear un perfil
[18:36 - 18:38] una página de servidor que creo que yo
[18:38 - 18:39] no la he tenido, pero tengo que
[18:39 - 18:40] no le hemos hecho
[18:40 - 18:42] porque no le dimos como
[18:42 - 18:45] enfoque las redes sociales en algún momento
[18:45 - 18:46] pero ahora lo tengo que hacer
[18:46 - 18:49] y teniendo eso, teniendo la API
[18:49 - 18:49] voy a hacer pruebas
[18:49 - 18:52] que la aplicación mande
[18:52 - 18:54] Whatsapp, etc
[18:54 - 18:57] y con eso puedo ir avanzando con cosas concretas
[18:57 - 18:59] y hacer todas las modificaciones que me pido
[18:59 - 19:01] y eso digamos que igual
[19:01 - 19:03] yo voy a llegar al lado
[19:03 - 19:04] yo le enviaron un informe de Roblox
[19:04 - 19:07] allá con la gente, dice que ese módulo
[19:07 - 19:09] quizá más que módulo
[19:09 - 19:11] podría decir estructuras
[19:11 - 19:12] claro, claro
[19:12 - 19:15] informe ROP, estructuras
[19:15 - 19:16] hallargo, agente y ar
[19:16 - 19:18] y en estructura, cuando yo pinche
[19:18 - 19:21] por ejemplo, que me aparezca
[19:21 - 19:22] el módulo
[19:22 - 19:25] la estructura de un centro
[19:25 - 19:25] claro
[19:25 - 19:29] o módulo 100, módulo 200
[19:29 - 19:30] ah, un ejemplo
[19:30 - 19:32] y, no sé
[19:32 - 19:33] una plataforma
[19:33 - 19:46] que es lo cl que hay un OXO que es m o menos lo cl que hay siempre hay un pont un m un oxo un ensilaje
[19:46 - 19:48] y una de materiales, siempre son como esas
[19:48 - 19:49] las 5 estructuras que hay
[19:49 - 19:55] se puede hacer así
[19:55 - 19:57] si no la otra opción sería
[19:57 - 19:58] que nosotros
[19:58 - 20:01] una vez a la semana
[20:01 - 20:03] tenemos que hacer infección
[20:03 - 20:05] del fobri, de la suciedad
[20:05 - 20:07] eso tampoco lo vemos
[20:07 - 20:09] que sería bueno si quizás nosotros lo viéramos antes
[20:09 - 20:10] claro
[20:10 - 20:12] aquí en esta pestaña de modos
[20:12 - 20:15] que diga
[20:15 - 20:17] el centro tanto
[20:17 - 20:19] por Habla
[20:19 - 20:23] y aquí que diga el grado de suciedad
[20:23 - 20:25] aquí dice integridad, tensión
[20:25 - 20:27] a lo mejor podría ser que tú pinches
[20:27 - 20:29] que los chicos pinchen y suban las imágenes
[20:29 - 20:31] porque siempre lo hacen un viernes por ejemplo
[20:31 - 20:35] Y ellos pongan el grado de suciedad.
[20:35 - 20:35] Ellos lo pongan.
[20:36 - 20:37] Dependiendo de lo que están visualizando.
[20:38 - 20:40] Ahí tú puedes ver en qué nivel de suciedad va.
[20:41 - 20:41] Claro.
[20:42 - 20:44] Y después, es un módulo.
[20:44 - 20:49] Después lo que dice Puntón, también porque a veces los chicos revisan para ver cómo está el sucio.
[20:50 - 20:56] Quizás esa pestaña que dice Módulo aquí está enfocada a ese tema, al tema de la suciedad.
[20:56 - 20:56] Claro.
[20:57 - 21:01] El tema del visor, porque aquí yo lo tenía como ya, está el módulo 3.
[21:01 - 21:04] 301 y ahí está el ojito
[21:04 - 21:05] el icono, entonces ahí
[21:05 - 21:07] uno puede ver el visor
[21:07 - 21:09] pero el visor sería, por eso crees como
[21:09 - 21:11] la sección de módulo, o el visor sería mejor
[21:11 - 21:13] desde los informes, porque igual se puede
[21:13 - 21:14] dice visor 3D
[21:14 - 21:16] para ver el visor
[21:16 - 21:18] quizás, para ver el visor
[21:18 - 21:21] claro, visor 3D si se entiende
[21:21 - 21:22] el visor 3D
[21:22 - 21:36] o sea para tener m ordenado la infraestructura porque en m aqu de informes Por lo menos en Aquaform se hace de informes pero ah dice y ah t vas poniendo
[21:36 - 21:38] tu anomalía
[21:38 - 21:40] y aquí a lo mejor
[21:40 - 21:42] no, ver visual también
[21:42 - 21:44] pero solamente desde informes
[21:44 - 21:46] no como tener los módulos
[21:46 - 21:47] en este caso las instalaciones
[21:47 - 21:50] y que desde ahí ver la instalación
[21:50 - 21:51] ¿o no?
[21:51 - 21:54] No, yo creo que solo lo informe
[21:54 - 21:55] Y en cada vez de ese módulo
[21:55 - 21:57] Nos enfocamos a lo que es su ciudad
[21:57 - 21:59] Ya, pues, sí, claro
[21:59 - 22:01] Si eso funciona, está bien
[22:01 - 22:03] Módulo 100, por ejemplo
[22:03 - 22:05] Módulo 200, con todo
[22:05 - 22:06] Date un ejemplo, esas tres cosas
[22:06 - 22:08] Tú pincha uno
[22:08 - 22:11] Y que se despliegue, no un visor
[22:11 - 22:13] Sino que se despliegue tal cual como lo tiene aquí
[22:13 - 22:14] Así
[22:14 - 22:16] Y con la cantidad de jaul
[22:16 - 22:18] Y que diga ahí que los chicos pueden poner
[22:18 - 22:21] Leve, moderado
[22:21 - 22:22] sucio
[22:22 - 22:23] claro, claro
[22:23 - 22:24] entonces ahí en lugar
[22:24 - 22:25] los GPS
[22:25 - 22:26] van a poder entrar
[22:26 - 22:28] o de repente
[22:28 - 22:28] que puedas
[22:28 - 22:29] sacar un informe
[22:29 - 22:29] de esto
[22:29 - 22:30] claro
[22:30 - 22:32] ¿por qué?
[22:32 - 22:32] porque eso fue
[22:32 - 22:33] muy importante
[22:33 - 22:34] el tema de la sociedad
[22:34 - 22:34] eso fue importante
[22:34 - 22:35] y ese
[22:35 - 22:36] a lo mejor
[22:36 - 22:36] tampoco
[22:36 - 22:37] no lo cubre
[22:37 - 22:38] claro
[22:38 - 22:38] no lo cubre
[22:38 - 22:39] bueno, vea
[22:39 - 22:39] ya
[22:39 - 22:41] es que como
[22:41 - 22:42] la información
[22:42 - 22:43] que va a estar ahí
[22:43 - 22:44] lo va a subir
[22:44 - 22:45] el piloto
[22:45 - 22:46] la persona que va a estar
[22:46 - 22:46] en la aplicación
[22:46 - 22:47] no habría problema
[22:47 - 22:47] al final
[22:47 - 22:48] es como ingresar
[22:48 - 22:49] información
[22:49 - 22:49] y que está bien
[22:49 - 22:50] de allá
[22:50 - 22:55] y el limpio medio sucio
[22:55 - 22:57] y por último tiene que haber una opción que diga
[22:57 - 22:58] lavada
[22:58 - 23:00] cuando las van a lavar
[23:00 - 23:03] lavadas o fueron lavadas
[23:03 - 23:05] si quiero registrar la fecha que fueron lavadas
[23:05 - 23:06] claro, entiendo
[23:06 - 23:07] perfecto
```

---

### 3.2. Audio 2: `Voz 261030_111509.m4a` (30 de Octubre — 29m 11s)

```text
[00:00 - 00:01] ¿No se está acabando?
[00:01 - 00:02] Sí, ahora sí.
[00:02 - 00:05] Entonces este trabajo se trata de ir a revisarle el fondo.
[00:05 - 00:11] Es como que a mí la gerencia de producción me contratara para ir a sapear los centros.
[00:11 - 00:12] Claro, para hacerlo.
[00:13 - 00:14] Si tienes muy la barra en el fondo.
[00:15 - 00:17] Entonces yo tengo que después diariamente subir.
[00:18 - 00:25] Yo me pidieron que envíe una información por correo, pero también yo le decía hasta la opción de la plataforma y ustedes lo pueden ver en línea.
[00:25 - 00:28] Entonces yo como que igual los tronote como que les llamó la atención.
[00:28 - 00:33] porque el mejor sería que esperar primero a ver si...
[00:33 - 00:36] cómo vamos a la licitación.
[00:36 - 00:37] Claro.
[00:37 - 00:39] Depende de eso porque si no, no...
[00:39 - 00:42] no, no vamos para atrás, no.
[00:42 - 00:44] Claro, entiendo.
[00:44 - 00:49] Pero como que les gustó el tema y como que sería bueno quizá hacerlo.
[00:49 - 00:52] Porque nosotros ahí hemos visto la pega diaria, una inspección.
[00:52 - 00:53] Claro.
[00:53 - 00:56] Sería como lo mismo, solamente con una inspección que se marca.
[00:56 - 01:05] En realidad, creo que no hay que ni siquiera hacer nada porque es como que van en el fondo a la hora, marcaron un punto y suben una foto de los fondos.
[01:06 - 01:06] Claro.
[01:06 - 01:08] Y colocan la observación ahí. ¿Cierto?
[01:08 - 01:08] Sí.
[01:09 - 01:11] ¿No es necesario hacerle algo extra a la aplicación?
[01:12 - 01:12] No.
[01:13 - 01:14] Ahora que lo pienso bien, no.
[01:15 - 01:15] Ya ven.
[01:17 - 01:18] ¿Cómo lo vamos acá?
[01:18 - 01:18] ¿O así?
[01:19 - 01:22] Depende. Es que aquí uno puede agregar las funciones que uno quiera.
[01:23 - 01:26] Pero con el tema de los tiempos lo tenemos que conversar.
[01:26 - 01:33] porque esto por ejemplo si le sale para cuando lo querrían tener como funcionando y robándose
[01:33 - 01:35] Fibre, ya estamos recién
[01:35 - 01:37] Hacer la rueda
[01:37 - 01:41] Claro, bueno aquí cambié algunas cosas y ahora el...
[01:41 - 01:43] A ver voy a hacer una maleta
[01:43 - 01:47] Ahora el... todas las mallas son... son Taclecos
[01:47 - 01:52] Ya entonces si yo quiero hacer una revisión ahí lo puedo hacer, porque se guarda
[01:52 - 01:53] Ya
[01:53 - 02:06] el tema de los pol tambi lo estoy trabajando pero ahora todas las mallas son t o se tienen tienen soporte para poder escribirlo
[02:06 - 02:09] y si ya es perfecto
[02:09 - 02:16] adentro yo no puede manipularlo como quiera ahora
[02:16 - 02:20] es que eso tenía no tenía un claro de nuevo el tema de la logera porque tengo
[02:20 - 02:27] el audio y tengo una imagen también pero pero tengo que ver dónde estamos para diferenciarla
[02:27 - 02:37] lo más fácil que te haga un dibujo porque eso que me estás mostrando ahí es lo que
[02:37 - 02:42] se ve esto para lo que nosotros vamos a hacer en agua dulce está perfecto no quiero nada más porque en agua dulce no hay lobe
[02:42 - 02:44] Ya, solamente usé.
[02:44 - 02:47] Pero pongamos que este es el módulo, ¿cierto?
[02:47 - 02:49] Sí.
[02:49 - 02:52] Medio así, ¿cierto? Lo estamos viendo así.
[02:52 - 02:54] Sí.
[02:54 - 02:57] Y aquí, tú estás bajando con una pecera aquí.
[02:57 - 02:59] Ahí, ¿cierto? Es una pecera.
[02:59 - 03:00] Claro.
[03:00 - 03:03] Y aquí baja la otra pecera, y aquí baja la otra pecera.
[03:03 - 03:04] Así como lo estamos viendo aquí.
[03:04 - 03:05] Sí.
[03:08 - 03:10] Ya ven, ese es el pasillo central.
[03:10 - 03:11] Eso es lo que estamos viendo.
[03:11 - 03:13] ¿Qué es lo que hace la lobera?
[03:13 - 03:15] La lobera es lo siguiente
[03:15 - 03:17] Aquí está la boya
[03:17 - 03:21] que nosotros lo vemos desde arriba de la superficie
[03:21 - 03:23] que es esa boya que tiene en el suelo
[03:23 - 03:25] esa boya baja con
[03:25 - 03:27] contrapeso grandote acá
[03:27 - 03:29] todas estas cosas
[03:29 - 03:31] este sistema todos nosotros lo revisamos
[03:31 - 03:33] es importante que los chicos puedan
[03:33 - 03:35] subir su información
[03:35 - 03:37] ¿Dónde va la lobera?
[03:37 - 03:39] para que te quede claro, dentro de tu boya y tu pecera
[03:39 - 03:46] la aloeira va de aquí, desde la punta del pasillo, se abre un poquito, siempre se va a abrir,
[03:46 - 03:52] porque la idea es que haya una separación, esta, se abre para acá, de aquí del pasillo
[03:52 - 04:06] se abre para ac qu porque la idea es que haya una separaci entre la piscina y la aloeira haya harto espacio para que el lobo qu porque los lobos son tan mayosos ma que si no hay un buen espacio pongamos que esta la peceria aqu y la alubra esta muy junta
[04:06 - 04:10] empujan la red aunque es lo que hay, lo empujan en grupo y van moviendo de uno
[04:10 - 04:14] y van moviendo por apegamiento, entonces por eso el que tiene que llevar
[04:14 - 04:18] está abierto, como mas o menos de ahí
[04:18 - 04:22] hasta como por ahí, pero esta es mi línea
[04:22 - 04:26] estas son las lineas que salen desde el pasillo
[04:26 - 04:28] para hacer la puya, esto es fondeo
[04:28 - 04:30] y eso va para abajo a hacer un muerto
[04:30 - 04:32] esto es fondeo, fondeo se hace en eso
[04:32 - 04:36] el otro es una red, porque este es un solo cabo
[04:36 - 04:40] el otro es una red igual que la red pecera que sale desde ahí así
[04:40 - 04:42] para acá, más o menos a esta distancia
[04:42 - 04:44] así como te que mira por acá
[04:44 - 04:48] así, y de ahí baja, resta
[04:48 - 04:50] baja, resta
[04:50 - 04:54] un poquito más o menos como a esta altura, ¿cierto?
[04:54 - 04:58] y de ahí le da la vuelta y acá lo mismo, también se abre un poquito y baja recta
[04:58 - 05:04] ¿qué es lo que hace esto? generar como un segundo, un espacio de protección a las peceras
[05:04 - 05:07] o sea que en este espacio ya guau guau guau guau, ¿cachai?
[05:07 - 05:11] para que el lobo no pueda morder por el pegamento, entonces el lobo
[05:11 - 05:17] la única forma que ingresa es que esto se rompa y el puede ingresar acá dentro de este espacio a matar pescado
[05:17 - 05:21] Pero se llama retrovera, está enfocado a los lobos.
[05:21 - 05:23] Esto se tendría que hacer otra vez.
[05:23 - 05:26] Lo que puedes hacer, como tienes las peceras de color verde que estoy haciendo,
[05:26 - 05:28] podrías dejar a la lobera un color distinto,
[05:28 - 05:31] para que sea más fácil visualizarlo.
[05:31 - 05:35] Entonces sería acá, hasta por acá más o menos.
[05:35 - 05:37] De aquí, más o menos está como por aquí,
[05:37 - 05:42] y de ahí vas a ir resto para abajo cubriendo la parte de la lobera.
[05:42 - 05:44] O sea, perdón, así.
[05:44 - 05:48] Sí, pues, que cubre este espacio. Tiene que haber una separación visible.
[05:48 - 06:04] Y la estructura igual tiene que ser as como con esto en l no Para que puedan hacer los uniformes Es que mira t me preguntaste reci que era un cabo negro que se hab ah Si Ese cabo negro es el que sale desde aqu del pasillo central
[06:04 - 06:06] Este es el pasillo central.
[06:06 - 06:08] Por donde tu caminas.
[06:08 - 06:12] Desde ese pasillo, sale una cadena hacia la boya.
[06:12 - 06:14] Que es el que tiene puesto aquí.
[06:14 - 06:16] Esa cadena y después desde esta,
[06:16 - 06:18] sale hacia abajo hacia los muertos.
[06:18 - 06:20] Que tu igual no tienes tu cabo.
[06:20 - 06:22] Ya.
[06:22 - 06:28] La lobera, salen tensores que se amarran a este contrapeso,
[06:28 - 06:33] ya, así, eso se llaman tensores, y luego de este contrapeso,
[06:34 - 06:37] se amarran otros cabos que se van al fondeo, eso se llaman taloneras,
[06:37 - 06:40] ya, así, para que esto no se muera, ¿peche?
[06:40 - 06:43] Claro, para que, ya, entonces, pero,
[06:43 - 06:45] pero no es necesario que haga todo este tipo,
[06:45 - 06:47] claro, no, porque eso no lo van a marcar,
[06:47 - 06:49] no, no, yo lo estoy explicando,
[06:49 - 06:54] lo que funciona abajo el agua todo desenramado, porque abajo el agua es como una telaraña
[06:54 - 06:55] en la postura.
[06:55 - 06:56] Si, como me imagino.
[06:56 - 07:02] Pero los pilotos, esta parte tiene que ser sensible al clic para poner en alguna parte
[07:02 - 07:04] de acá una rotura.
[07:04 - 07:06] Y eso tiene que ser eso mismo.
[07:06 - 07:10] Este es el fondo y este es el color lateral, entonces los chicos revisan, como tienen una
[07:10 - 07:14] rotura aquí, tiene que ser para que pinchen y marquen un punto ahí.
[07:14 - 07:18] O acá abajo en el fondo y marquen ahí una rotura.
[07:18 - 07:20] y ahí no tendría que romper el diseñador
[07:20 - 07:22] y tendría que seguir con la misma
[07:22 - 07:26] lo fácil es que tiren de ahí para acá
[07:26 - 07:28] como una pequeña red que embolse todo eso
[07:28 - 07:30] y que sea de un color distinto a esto
[07:30 - 07:32] esta puedes dejarla toda verde
[07:32 - 07:34] porque tiene un color como más rojizo
[07:34 - 07:36] claro, perfecto
[07:36 - 07:38] ahora me queda clarísimo el que más la rojiza
[07:38 - 07:40] obviamente mira, le da un poquito
[07:40 - 07:42] obviamente que tiene que ser más abajo que este contrapeso
[07:42 - 07:44] ya lo delisimo
[07:44 - 07:46] porque esto queda por dentro
[07:46 - 07:51] perfecto y eso me queda clarísimo eso lo puedo hacer, tengo que modelarlo y hacerlo por aquí
[07:51 - 07:56] para que no se rompa lo que ya tengo, para que no se rompa y ya, pero me quedo claro, me quedo clarísimo.
[07:56 - 07:59] Habitado caso, cuidado, el circuito de un chargando igual tenía un buen
[08:00 - 08:08] Este es el cerramado que tu estas haciendo aqui, este no lo sabe cualquiera porque bajo el agua es super complicado
[08:08 - 08:13] es lo que estoy hablando aqui, cualquiera, la escalonera, los tensores, todos estos tensores loberos
[08:13 - 08:18] este que esta ahi rojito, este sale del pasillo, sale del pasillo hacia abajo, hasta aqui
[08:18 - 08:26] y estos son, se colocan los tensores de la pecera y luego desde aqui hacia la lobera, en el mismo sentido que aca
[08:26 - 08:31] claro es una locura entonces cuando nosotros nos metemos con el rojo son tan fáciles de que te
[08:31 - 08:40] enredes porque tú vas con un cable que te da la condición. Me queda clarísimo entonces voy a
[08:40 - 08:46] hacer el mismo tema del programa para que en la lobera se puedan seguirle el clic y puedan poner
[08:46 - 08:52] los informes a la... aquí donde... ¿de que un favor? cortito mira
[08:52 - 08:59] Porque tu puedes grabar pantalla, cierto?
[08:59 - 09:09] Tu me podrias hacer una grabacion de pantalla por ejemplo aquí, haciendo un zoom, moviendote, metiéndote a tropeciar, saliendo y yendo abajo al muerto por ejemplo, así como un video.
[09:09 - 09:15] Por cierto, no se, que no doy mas de 30 segundos por ejemplo, o 100 kilos puedo hacer con la aplicacion de Apple.
[09:15 - 09:23] ¿para qué? para que yo eso se lo comparta precisamente a los tipos con los que estoy hablando
[09:23 - 09:31] esto yo lo quiero poner en práctica en playa mágica porque iba a ser facilito
[09:31 - 09:34] y ahí es donde yo te decía que voy a pedir un permiso para que ingresemos
[09:35 - 09:37] para que tú puedas ir saliendo de dudas
[09:37 - 09:39] porque la idea es que lo manejemos
[09:39 - 09:41] vayamos allá
[09:41 - 09:43] y con eso ya termine de sacar
[09:43 - 09:45] los últimos detalles que quizás nos falten
[09:45 - 09:46] claro
[09:46 - 09:49] de hecho le podría preguntar al de mí
[09:49 - 09:51] voy a cargar el OBS
[09:51 - 09:53] que es el que ocupa en otro computador
[09:53 - 09:54] que trabajo para
[09:54 - 10:06] para instalarlo por mi esto le muestro los correos yo pens que iba a ser m dif el tema de ejecuci pero la verdad est bien
[10:06 - 10:08] Pero ahí tengo una pregunta.
[10:08 - 10:10] Por ejemplo aquí tenemos los informes, ¿cierto?
[10:10 - 10:13] Tenemos los informes y aquí aparece el correo, ¿cierto?
[10:13 - 10:17] Vamos a correo y acá... ¿Tiene algún correo aquí este? ¿Tiene el celular?
[10:17 - 10:19] Ah, mancilla.
[10:19 - 10:21] Ah, mancilla.
[10:21 - 10:23] ¿Ahora va a ser el menú?
[10:23 - 10:25] ¿Cómo que se ve?
[10:25 - 10:28] Bueno, este informe aún no va a aparecer como un informe de prueba
[10:28 - 10:30] Pero aquí está la plantilla
[10:30 - 10:34] El tema, que ya, si yo le pongo enviar correo
[10:34 - 10:35] ¿Pero me va a llegar?
[10:35 - 10:37] Eso es lo que vamos a ver
[10:37 - 10:41] A ver, se le nota en el servidor
[10:41 - 10:43] ¿Por qué?
[10:43 - 10:51] Tengo un drama con la ambi
[10:51 - 10:53] Donde me cambié de computador
[10:53 - 10:54] Pero esta cuestión funciona
[10:54 - 10:57] Porque yo lo voy a mostrar acá
[10:57 - 11:03] Le diría a mi señora que se mete el otro computador
[11:03 - 11:03] Para ver que pasa
[11:03 - 11:07] Oh no
[11:13 - 11:14] Gracias.
[11:43 - 11:48] ¿Qué cuestión que me están pidiendo que tengo que apuntar?
[11:52 - 12:07] As amigo Oscar As que ah ando jugando por estos ojos Hablando para all para ac para all para ac Ya aqu se supone que
[12:07 - 12:19] Ah, pero aquí tengo el correo
[12:19 - 12:22] Si tú me envías ese video, ¿cuál se lo quiero enviar?
[12:22 - 12:23] Sí, ahora estoy escalando, lo voy a decir para
[12:23 - 12:25] de operaciones de
[12:25 - 12:27] salmón y dicen, ahí quiero hacer varios
[12:27 - 12:28] inventos, quiero ir a una reunión con él
[12:28 - 12:31] bueno, si voy a ir a la reunión con él, puedo mostrarle que es en línea
[12:31 - 12:33] y me puedo meter, o sea, si yo me meto, está así
[12:33 - 12:34] en línea, pero está así
[12:34 - 12:36] lo único que ahora es que hice
[12:36 - 12:39] a listable, es que yo estoy trabajando
[12:39 - 12:40] en la computadora, el que tengo en la casa
[12:40 - 12:43] y esto lo cogeo para la reunión y hice la actualización
[12:43 - 12:44] para que podáis verlo online
[12:44 - 12:47] pero ahora no me pesca la API que instalé ayer para los correos
[12:47 - 12:47] pero es un tema
[12:47 - 12:51] pero mire, este correo lo envíe de prueba
[12:51 - 12:53] esto es lo que llega
[12:53 - 12:56] es que no tengo conectado
[12:56 - 12:58] no sé qué pasó ahí
[12:58 - 12:59] lo tengo conectado en otro computador
[12:59 - 13:02] pero este correo llegó
[13:02 - 13:04] ayer, ayer yo hice la prueba
[13:04 - 13:05] agrandelo para que
[13:05 - 13:08] para que yo lo vea como usted
[13:08 - 13:09] claro, y llega
[13:09 - 13:11] de este correo, notificaciones
[13:11 - 13:14] arroba, subdivision.celero.cl
[13:14 - 13:16] entonces uno le da enviar
[13:16 - 13:18] y automáticamente envía
[13:18 - 13:19] este correo, es una plantilla
[13:19 - 13:22] y ahí la plantilla lo podemos poner tal cual
[13:22 - 13:24] como nosotros queramos
[13:24 - 13:26] y aquí debería haber un
[13:26 - 13:27] un pdf también
[13:27 - 13:30] este acá, pero por ahora es un pdf
[13:30 - 13:32] de prueba, pero si yo le doy
[13:32 - 13:33] clic, abre el pdf
[13:33 - 13:36] y esto se hace desde la aplicación
[13:36 - 13:44] y se hace con un clic
[13:44 - 13:45] hice varias pruebas
[13:45 - 13:48] ahí hay otro correo también
[13:48 - 13:49] que envié
[13:49 - 13:51] hice varios pruebas
[13:51 - 13:52] y funcionaba perfecto
[13:52 - 14:09] ya pero as funciona uno va ac le da a enviar y deberia enviar sin problema
[14:09 - 14:11] ¿Modificaste la página?
[14:11 - 14:13] ¿La de ServiRoc?
[14:13 - 14:15] Sí, la de Special Access Reaction
[14:15 - 14:17] Sí, sí, eso lo estoy haciendo la primera vez que nos juntamos
[14:19 - 14:21] Ya
[14:23 - 14:25] Pero voy a intentar de...
[14:25 - 14:27] Y aquí descargué la OS y cuadraba la pantalla
[14:27 - 14:29] Y yo le pregunto con el tema de los tiempos
[14:29 - 14:33] Porque claro, me puedo acelerar bastante con esto
[14:33 - 14:37] A ver, ¿y aquí le pongo a entrar a la app?
[14:37 - 14:39] Ahí tengo que linkear el video.
[14:39 - 14:41] O sea, el link.
[14:41 - 14:42] Porque estamos ocupando.
[14:42 - 14:44] No, porque todavía no subo como un link
[14:44 - 14:47] como público, por decirlo.
[14:47 - 14:49] Este es un link que conocemos nosotros, ¿no?
[14:53 - 14:54] Ahí está enterándolo eso.
[14:55 - 14:56] Yo me puedo acelerar con esto.
[14:57 - 14:59] Y tenerlo para que lo prueben ahora
[14:59 - 15:02] a mediados de noviembre.
[15:02 - 15:02] No, fin de noviembre
[15:02 - 15:04] yo creo que sería una buena fecha.
[15:05 - 15:06] Ahora mi consulta es sobre el correo.
[15:06 - 15:08] el correo que yo configure es ese
[15:08 - 15:09] y
[15:09 - 15:13] notificaciones
[15:13 - 15:14] tanto tanto, entonces
[15:14 - 15:16] cuando el piloto está, todos los correos
[15:16 - 15:18] que se van a enviar desde la aplicación son de ese
[15:18 - 15:20] ya, no sé si está bien
[15:20 - 15:22] porque yo había igual planteado
[15:22 - 15:24] poner como cuando el piloto ponga su
[15:24 - 15:26] correo que se envíe desde ese correo
[15:26 - 15:28] pero eso es mucho más complicado y probablemente
[15:28 - 15:29] tenga que pagar
[15:29 - 15:32] pero acá llega desde un solo correo que es notificación
[15:32 - 15:34] o sea el piloto pone, pone su nombre
[15:34 - 15:36] etcétera, le pone ok
[15:36 - 15:38] y le llegan al centro
[15:38 - 15:39] o a la persona que tiene que llegar
[15:39 - 15:41] y le llega automáticamente
[15:41 - 15:42] y se demora nada
[15:42 - 15:46] pero llega desde ese correo
[15:46 - 15:48] claro, porque está la opción que lo envíe ese correo
[15:48 - 15:50] como también está la opción que él descargue el pdf
[15:50 - 15:52] y lo envíe desde su propio correo
[15:52 - 15:54] pero la idea es que todo se haga por el lado
[15:54 - 15:56] entonces por eso si necesitan que sea
[15:56 - 15:57] desde el correo de la persona
[15:57 - 15:59] ahí tendríamos que entrar a modificar eso
[15:59 - 15:59] ¿no?
[16:00 - 16:03] Ahí tenemos que poner dos servicios de nuestro envío.
[16:03 - 16:08] Aquí tengo los correos de los chicos que envían normalmente.
[16:08 - 16:11] Por ejemplo, Nelson Barriga.
[16:11 - 16:16] Esto es lo típico que lleva el cuerpo de los correos, o que al menos nos está exigiendo operación nosotros.
[16:17 - 16:21] Le diga al centro, que haya un punto donde diga hora de ingreso, hora de salida.
[16:22 - 16:27] ¿Qué falla hicieron? Ahí dice, inspección red pesera módulo 200, inspección red robera módulo 200.
[16:27 - 16:29] una nota le tienen puesto
[16:29 - 16:31] el día de hoy se realiza cambio turno
[16:31 - 16:32] eso cuando hay cambio turno, equipo ROP
[16:32 - 16:34] eso no es siempre
[16:34 - 16:37] observaciones, y ahí coloca las observaciones
[16:37 - 16:39] de la faena que hizo
[16:39 - 16:41] tenemos la faena
[16:41 - 16:43] y tenemos la observación y la faena
[16:43 - 16:44] entonces dice observaciones
[16:44 - 16:46] al hacer ingreso a la jornada PM
[16:46 - 16:48] nos dedicamos a inspeccionar
[16:48 - 16:50] la relojera lateral costa
[16:50 - 16:52] 206, 8, 10, 12 y 14
[16:52 - 16:53] se observó un buen lavado
[16:53 - 16:56] de los 1 a los 20 metros y sin rotura
[16:56 - 17:02] Después dice en la inspección de la red pecera, porque la otra es la de las loberas, la red
[17:02 - 17:07] pecera de la 14 también se observa un buen lavado tanto en laterales como en fondo y
[17:07 - 17:11] la baja. Después ahí dice por ejemplo áreas de avance
[17:11 - 17:17] de la red de lobera. Y tienen esto, pero esto lo traje a Camanchaca
[17:17 - 17:21] de forma interna. Esto que está aquí que es como un layout
[17:21 - 17:25] en línea que tienen estos locos, donde tienen que ir poniendo por colores y fechas, que
[17:25 - 17:29] lo que ha ido inspeccionando, no sé si se nota acá.
[17:29 - 17:31] Esto es como lo que nos está pidiendo nosotros como en Chacabra.
[17:33 - 17:37] Es como para que ellos creen ya un control de cuándo fue la última vez,
[17:37 - 17:40] cuando pillan algo, lo primero que preguntan, ¿y cuándo fue la última vez que lo revisaron?
[17:41 - 17:44] Para eso este es el hallado, este es el hallado que ellos hicieron.
[17:44 - 17:45] Claro.
[17:45 - 17:50] Porque eso tampoco como que lo, no sé, no entiendo para qué piden eso
[17:50 - 17:53] si tienen aquafor, suponen que ahí podrían ver cuándo fue la última vez que registró el piloto.
[17:53 - 18:11] Es que aquafor es algo s manual no es como en tiempo real por decirlo as Ya voy a enviar el video hay que reportarlo Y aqu por ejemplo ya esto es lo que est diciendo de las reuniones que le
[18:11 - 18:14] habíamos, los problemas que tenían era lo que yo te decía el otro día, porque cuando
[18:14 - 18:19] tú registras un hallazgo en Aguafone después tenés que irlos borrando, y lo que hablábamos
[18:19 - 18:24] nosotros por ejemplo de que esté programado el sistema para que al tercer día te envíe
[18:24 - 18:26] una nota ya, pum, ¿se solucionó este hallazgo?
[18:27 - 18:27] ¿sí o no?
[18:28 - 18:30] le ponen sí, se borró
[18:30 - 18:32] para que no vayan quedando esos hallazgos porque después
[18:32 - 18:34] Tokugan en Aguafort
[18:34 - 18:36] tienen hallazgos del año Loli que no lo han borrado
[18:36 - 18:38] me imagino, sí, es que como digo
[18:38 - 18:39] es que el Aguafort es como
[18:39 - 18:42] es muy manual, no hay como una conexión
[18:42 - 18:44] entre lo que pone
[18:44 - 18:46] un piloto con otro
[18:46 - 18:47] o con la
[18:47 - 18:50] misma aplicación, todo es muy manual
[18:50 - 18:51] es como tener un blog de nota
[18:51 - 18:53] así funciona la otra
[18:53 - 18:56] aquí no, la idea es que todo esté conectado
[18:56 - 18:58] por lo mismo también cuando uno envía un correo
[18:58 - 19:00] se conecta con el mismo informe que hizo
[19:00 - 19:02] o con la misma jaula que revisó
[19:02 - 19:03] etcétera
[19:03 - 19:05] esa es la diferencia, ahí no
[19:05 - 19:08] es pura información que uno
[19:08 - 19:10] escribe así nomás
[19:10 - 19:12] como en un bloque y ahí se llena
[19:12 - 19:14] entonces claro, para ir a ese bloque es que ir específicamente
[19:14 - 19:16] a ese bloque y transcribirlo
[19:16 - 19:17] entonces por eso ellos también hacen eso
[19:17 - 19:20] porque no tienen como el acceso en tiempo real
[19:20 - 19:21] de lo que están escribiendo
[19:21 - 19:23] acá no, acá es diferente
[19:23 - 19:26] revísalo porque no se si esta con audio
[19:26 - 19:29] revísalo
[19:29 - 19:31] igual lo puede cortar al principio y al final
[19:31 - 19:32] porque como estoy grabando así
[19:32 - 19:36] y vea si tiene audio porque debería estar sin audio
[19:36 - 19:37] porque vos tu estabas hablando
[19:37 - 19:39] si pero no se supone que debe estar sin audio
[19:39 - 19:41] si está
[19:41 - 19:42] no se escucha
[19:42 - 19:45] eso
[19:45 - 19:47] bueno eso es el tema de los correos
[19:47 - 19:48] que ya me quedo claro
[19:48 - 19:52] yo creo que lo que yo estoy viendo
[19:52 - 19:54] que deberías ir cachando
[19:54 - 20:09] c el programa esto mismo que t tienes hecho ah mira porque aqu tienen jaulas 2 4 6 8 10 12 14 Que el programa ya eso que sea como una
[20:09 - 20:13] plantilla, ¿cierto? Pero que tú cuando vayas, un ejemplo, voy a crear el centro, porque
[20:13 - 20:18] tú callate aquí, yo me cierro un centro, me voy a... y todo tiene distintas estructuras,
[20:18 - 20:20] Formato, distintas estructuras.
[20:20 - 20:22] Eso pasa.
[20:22 - 20:24] Que tu le puedas decir al programa
[20:24 - 20:26] Como en el Excel cuando tu vas a crear una tabla
[20:26 - 20:28] y tomas 2, 4, pum
[20:28 - 20:30] y te genera la tabla de 2 por 8 por ejemplo.
[20:30 - 20:32] Entonces las estructuras
[20:32 - 20:34] de cada centro son distintas.
[20:34 - 20:36] Son distintas, no son iguales.
[20:36 - 20:38] Entonces, que tu puedas
[20:38 - 20:40] la forma de que
[20:40 - 20:42] el programa sepa
[20:42 - 20:44] que después tu por ejemplo digas ya cagó el modo
[20:44 - 20:46] formato 2 por 10, pum
[20:46 - 20:47] por 10
[20:47 - 20:50] y te genere eso
[20:50 - 20:51] la idea es esta, por ejemplo
[20:51 - 20:53] esto es uno, aquí vamos a otro
[20:53 - 20:56] y aquí, para ver el visual
[20:56 - 20:58] sería con el formato de IS
[20:58 - 21:00] vamos a la otra
[21:00 - 21:01] y viene el formato de IS
[21:01 - 21:04] y lo otro, que tiene que ser programado
[21:04 - 21:06] que hay centros que tienen dos módulos
[21:06 - 21:09] entonces aquí en alguna parte
[21:09 - 21:10] por lo menos en Aquaform
[21:10 - 21:12] los que tienen dos módulos, tú los cogés aquí
[21:12 - 21:15] pinchás y te da la opción del módulo 200
[21:15 - 21:16] o módulo 300 por ejemplo
[21:16 - 21:18] Pero visualmente se van a ver iguales.
[21:18 - 21:20] Depende, porque por ejemplo
[21:20 - 21:22] el lote, un módulo estilo chocolate.
[21:23 - 21:24] Estos son los módulos.
[21:25 - 21:27] Y el otro módulo es un tren.
[21:28 - 21:29] Así.
[21:30 - 21:32] Son ocho jaulas seguidas
[21:32 - 21:34] mientras que el otro son de dos jaulas.
[21:35 - 21:36] Pero no necesariamente son iguales
[21:36 - 21:38] las...
[21:38 - 21:39] Las estructuras.
[21:39 - 21:41] Claro, el formato de los módulos.
[21:41 - 21:43] Entonces tendría que tener una idea de...
[21:43 - 21:45] En todo caso tenía estos dos estilos módulos nomás.
[21:45 - 21:53] porque los circulares ya no nos ocupan mucho, los circulares independientes ya nos están ocupando
[21:53 - 22:05] o es tren o es m de tiro de chocolate Entiendo entonces claro estoy pensando en una forma de automatizar eso porque pero con cu centros ya Correcto automatizarlo
[22:05 - 22:09] Que tú le digas al programa, este centro tiene un formato de...
[22:09 - 22:09] Elegirlo.
[22:09 - 22:15] 2x7, que sería de a 2x7 para acá, o 2x8, de a 2x7 para acá,
[22:15 - 22:19] o de 1x8, por ejemplo, que te lo arroja el tiro 1x8 así.
[22:20 - 22:21] Entendiendo.
[22:21 - 22:24] En realidad son los formatos, 2x o 1x.
[22:24 - 22:27] que esté lista la mantilla
[22:27 - 22:28] para lo que uno
[22:28 - 22:31] que el programa tira pum y te arroja esto mismo
[22:31 - 22:31] pero
[22:31 - 22:34] y cuantos centros van a haber
[22:34 - 22:35] puta
[22:35 - 22:38] aquí en noviembre cuando estemos trabajando
[22:38 - 22:39] solamente Silhouette
[22:39 - 22:41] y Maki
[22:41 - 22:43] lo estoy peleando, lo estoy peleando
[22:43 - 22:45] se supone que deberíamos de tomarlo pero
[22:45 - 22:47] pero puta
[22:47 - 22:48] tenemos que ponerle mucho puesto
[22:48 - 22:51] Maki se supone que va a ser así
[22:51 - 22:54] formato de chocolate
[22:54 - 23:04] ¿cuánto me dijo que tenían ahora?
[23:04 - 23:04] ¿cuánto me dijo que tenían ahora?
[23:08 - 23:09] me elimino
[23:09 - 23:15] y son por ejemplo
[23:15 - 23:18] le dan el tamaño 15x15
[23:18 - 23:21] eso no interesa porque son cuadrados
[23:21 - 23:21] Claro
[23:21 - 23:30] Entonces avanzo con eso
[23:30 - 23:32] Que son cosas nuevas
[23:32 - 23:34] Que puede ir un poquito de tiempo
[23:34 - 23:35] Pero
[23:35 - 23:37] Nos podemos hacer
[23:37 - 23:39] Avanzo con algunas
[23:39 - 23:41] Checando
[23:51 - 23:51] ¿Cómo estás?
[23:52 - 23:52] ¿Qué es lo que está pasando?
[24:00 - 24:02] ...
[24:30 - 24:39] Yo te voy avisando ya, pero para que lo que cae ahí es un libro que aquí está con un plan diseñado para salir a tirar las publicidades de ver si estamos juntos en el campo del río, estamos juntos en el campo del río.
[24:39 - 24:46] Bueno, como le decía, lo que vamos a hacer es que todos los que nos quedan en la ciudad,
[24:46 - 24:50] todos los que nos quedan en la ciudad, y se meten en el primer campo de la ciudad,
[24:50 - 24:54] la que se les desee, pero no nos tardamos y nos vamos a dar a las salidas así de arriba,
[24:54 - 24:58] la que estamos acompañando, estamos en el proceso de la ciudad.
[24:58 - 25:05] En un mes que cuando hablamos por teléfono directo que me dijo eran 14, si no me equivoco son 14
[25:05 - 25:06] Ya
[25:06 - 25:12] Si son 14, eran 12 la otra vez, o eran 10 y ahora son 12, ya no puedo
[25:12 - 25:29] Pero son dos m de todo m 100 m 200 as y son puras peceras no tienen lobera agua dulce no tiene lobera no tiene el lago de la luna del lujo claro ya entiendo perfecto
[25:29 - 25:37] bueno aquí tengo un cheque de las modificaciones y voy a agregarlo hasta ahora, yo voy uno por uno,
[25:37 - 25:51] Son 14 caolas, 2 por 14, ambos bolos, sin los mover, si quieres hacer una foto para que te acuerdes
[25:51 - 25:56] Si, de hecho voy a sacar una foto a las dos cosas que dibujo
[25:58 - 26:04] El otro dibujo
[26:04 - 26:06] ¿Verdad?
[26:06 - 26:08] ¿Verdad?
[26:08 - 26:10] ¿A ver si lo entiendes?
[26:10 - 26:12] Si no, si no, si no tengo la audio
[26:12 - 26:14] ¿Se imaginan el tema de las loberas?
[26:14 - 26:16] No lo tenia claro ahora, si
[26:16 - 26:18] Ya
[26:18 - 26:20] Entonces estoy
[26:20 - 26:22] Estoy así, estoy avanzando
[26:22 - 26:24] Parte por parte con las modificaciones
[26:24 - 26:26] Tengo que ver el tema
[26:26 - 26:28] de la inteligencia artificial
[26:28 - 26:41] Igual tengo que invertir ah Invertir en el modelo por mientras podr dejarlo sin la idea por mientras claro empezar con lo m importante que ya es
[26:41 - 26:43] para mí
[26:43 - 26:45] lo más importante, así como lo estoy viendo
[26:45 - 26:47] que los chicos puedan ingresar, que puedan registrar
[26:47 - 26:49] su hallazgo, que puedan descargar un pdf
[26:49 - 26:51] hasta ahí lo más importante
[26:51 - 26:52] y luego lo podemos ir avanzando
[26:52 - 26:54] día a día
[26:54 - 26:56] claro, eso igual le va a preguntar
[26:56 - 26:59] cuántos pilotos, cuántas cuentas
[26:59 - 27:00] necesitan
[27:00 - 27:04] Para comenzar en playamaki
[27:04 - 27:06] Van a ser 4 pilotos
[27:06 - 27:09] Y la idea de que le llegue
[27:09 - 27:12] No, dijimos que íbamos a empezar
[27:12 - 27:13] Todavía enviando la información
[27:13 - 27:15] Pero crear una cuenta
[27:15 - 27:17] Para el centro
[27:17 - 27:19] Para que ellos puedan ingresar y monitorear
[27:19 - 27:20] También online
[27:20 - 27:23] Serían 5
[27:23 - 27:24] Vale
[27:24 - 27:27] Para playamaki
[27:27 - 27:29] Son 5 meses
[27:29 - 27:31] ¿Sí?
[27:31 - 27:33] Eso es lo que tenemos para...
[27:33 - 27:35] Entonces...
[27:35 - 27:39] Está el perfil de usuario que es este
[27:39 - 27:41] Tendría que crear otro perfil para que...
[27:41 - 27:43] O el mismo
[27:43 - 27:45] La misma...
[27:45 - 27:47] Por ejemplo, aquí si entra un piloto
[27:47 - 28:07] Va a ver esto va a ver los informes los m All va a poder ver El correo y modificarlo pero el centro en este caso no tendr que ver lo mismo que m no deber poder modificar solamente
[28:07 - 28:14] mirar pero mirar el visor mirar el visor solamente nadie entiendo perfecto y ahí entonces sería
[28:14 - 28:25] Ahí me mandan los nombres para crear las cuentas y creo también de modo visor, para que vean solamente el visor para mí.
[28:26 - 28:27] Son varias cosas.
[28:30 - 28:32] Sí, pero lo puedo terminar de aquí a...
[28:32 - 28:34] Aquí estaba empezando el caso, empezamos el mes.
[28:35 - 28:36] Sí.
[28:36 - 28:39] Voy a requerir más tiempo de ejecución.
[28:41 - 28:43] Para poder terminarlo.
[28:44 - 28:49] No sé qué, pero con tal estar este no lo podemos.
[28:51 - 28:52] Ah, es mi vieja.
[28:53 - 28:53] Sí.
[28:53 - 28:54] Yo lo hago.
[28:55 - 28:56] Yo lo hago.
[29:00 - 29:01] Yo lo hago.
[29:02 - 29:02] Ahí.
[29:03 - 29:03] A ver.
```
