/**
 * SUBVISION - Servidor de Herramientas y Recursos compatible con MCP (Model Context Protocol)
 * y Google Gemini Function Calling (gemini-2.5-flash)
 *
 * Provee:
 * 1. Definición formal de herramientas MCP (tools/list, tools/call) y recursos (resources/list, resources/read).
 * 2. Ejecutor en tiempo real sobre los datos vivos de la aplicación (hallazgos, informes ROV, estructuras, suciedad/lavado y alertas).
 * 3. Guardrails estrictos de dominio (System Prompt + pre-validador) para garantizar que el Agente IA
 *    ÚNICAMENTE responda consultas sobre hallazgos, informes y uso/funcionamiento de SUBVISION.
 */

import type { ROVReport } from '../context/AppContext';
import type { AquacultureCenter, SystemAlert } from '../data/mockData';
import { resolveReportFindings } from './pdfReportGenerator';

export interface SubvisionMcpStateSnapshot {
  selectedCenter: AquacultureCenter;
  centers: AquacultureCenter[];
  rovReports: ROVReport[];
  activeAlerts?: SystemAlert[];
}

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, any>;
    required?: string[];
  };
}

/**
 * Catálogo oficial de herramientas compatibles con MCP (Model Context Protocol) y Gemini tools.
 */
export const SUBVISION_MCP_TOOLS: McpToolDefinition[] = [
  {
    name: 'query_rov_findings',
    description:
      'Consulta informes de inspección ROV y hallazgos submarinos registrados en la base de datos de SUBVISION. Permite filtrar por centro, rango de fechas (fecha inicio y término), jaula/módulo, piloto o estado (pendiente/solucionado).',
    inputSchema: {
      type: 'object',
      properties: {
        centerId: {
          type: 'string',
          description: 'ID del centro (ej. centro-pilpilehue, centro-apiao, centro-quellon, centro-playa-maqui) o "all".'
        },
        startDate: {
          type: 'string',
          description: 'Fecha de inicio en formato YYYY-MM-DD.'
        },
        endDate: {
          type: 'string',
          description: 'Fecha de término en formato YYYY-MM-DD.'
        },
        cageNumber: {
          type: 'string',
          description: 'Número de jaula o módulo (ej. "103", "206", "403").'
        },
        onlyCritical: {
          type: 'boolean',
          description: 'Si es true, devuelve únicamente fisuras, roturas, cruces de línea o sobretensiones.'
        }
      }
    }
  },
  {
    name: 'get_center_structures_and_fouling',
    description:
      'Obtiene el estado estructural completo de un centro acuícola: módulos (formato chocolate 2xN o tren 1xN), tipo de agua (marítimo con lobera vs agua dulce solo pecera), grado de suciedad/biofouling (Limpio, Leve, Moderado, Sucio), fecha de último lavado y líneas de fondeo.',
    inputSchema: {
      type: 'object',
      properties: {
        centerId: {
          type: 'string',
          description: 'ID o nombre del centro de cultivo a consultar.'
        }
      }
    }
  },
  {
    name: 'get_overdue_findings_3days',
    description:
      'Lista los hallazgos e informes con observaciones abiertas que tienen 3 o más días de antigüedad sin haber sido marcados como solucionados (sistema de recordatorio al 3er día).',
    inputSchema: {
      type: 'object',
      properties: {
        centerId: {
          type: 'string',
          description: 'ID opcional del centro para filtrar recordatorios pendientes.'
        }
      }
    }
  },
  {
    name: 'get_subvision_app_guide',
    description:
      'Entrega información oficial sobre cómo usar los módulos de la aplicación SUBVISION (Informes ROV, Estructuras y Suciedad/Lavado, Hallazgos con filtro de fechas, Visor 3D, Alertas WhatsApp y Envío de Informes PDF por Correo).',
    inputSchema: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          description: 'Módulo a consultar: informes, estructuras, hallazgos, visor3d, whatsapp, correo, roles.'
        }
      }
    }
  }
];

/**
 * Calcula cuántos días han transcurrido desde la fecha del informe hasta la fecha de referencia.
 */
export function getReportAgeInDays(fechaStr: string): number {
  if (!fechaStr) return 0;
  const parsed = new Date(`${fechaStr}T12:00:00`);
  if (isNaN(parsed.getTime())) return 0;
  const now = new Date();
  const diffMs = Math.abs(now.getTime() - parsed.getTime());
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Ejecuta una herramienta MCP sobre el estado real de la aplicación.
 */
export function executeMcpToolCall(
  toolName: string,
  args: Record<string, any> = {},
  state: SubvisionMcpStateSnapshot
): Record<string, any> {
  switch (toolName) {
    case 'query_rov_findings': {
      let list = [...state.rovReports];
      if (args.centerId && args.centerId !== 'all') {
        const needle = String(args.centerId).toLowerCase();
        list = list.filter(
          r =>
            (r.centroId || '').toLowerCase().includes(needle) ||
            (r.nombre || '').toLowerCase().includes(needle)
        );
      }
      if (args.startDate) {
        list = list.filter(r => r.fecha >= String(args.startDate));
      }
      if (args.endDate) {
        list = list.filter(r => r.fecha <= String(args.endDate));
      }
      if (args.cageNumber) {
        const cageNeedle = String(args.cageNumber).toLowerCase();
        list = list.filter(r => {
          const findings = resolveReportFindings(r);
          return (
            r.nombre.toLowerCase().includes(cageNeedle) ||
            r.redes.toLowerCase().includes(cageNeedle) ||
            findings.some(f => String(f.jaula).toLowerCase().includes(cageNeedle))
          );
        });
      }
      if (args.onlyCritical) {
        list = list.filter(r => {
          const text = `${r.nombre} ${r.redes}`.toLowerCase();
          return (
            r.puerto === 'Cerrado' ||
            /rotura|fisura|desgarro|crític|critic|tensión|cruce/.test(text)
          );
        });
      }

      return {
        totalMatched: list.length,
        reports: list.map(r => ({
          id: r.id,
          fecha: r.fecha,
          centroId: r.centroId,
          nombre: r.nombre,
          piloto: r.piloto,
          jefeCentro: r.jefeCentro,
          puerto: r.puerto,
          horario: `${r.horaIngreso || '08:00'} - ${r.horaSalida || '18:00'} (${r.jornada || 'AM/PM'})`,
          faenaRealizada: r.faenaRealizada || r.redes,
          notaTurnoEquipo: r.notaTurnoEquipo || 'Turno normal',
          observacionesFaena: r.observacionesFaena || r.redes,
          estadoHallazgo: r.estadoHallazgo || 'pendiente',
          findings: resolveReportFindings(r)
        }))
      };
    }

    case 'get_center_structures_and_fouling': {
      const targetId = (args.centerId || state.selectedCenter.id).toLowerCase();
      const center =
        state.centers.find(
          c => c.id.toLowerCase().includes(targetId) || c.name.toLowerCase().includes(targetId)
        ) || state.selectedCenter;

      return {
        id: center.id,
        name: center.name,
        location: center.location,
        region: center.region,
        isFreshwater: Boolean(center.isFreshwater),
        gridFormat: center.gridFormat || 'Sin registrar',
        waterParams: center.waterParams,
        cages: center.cages.map(c => ({
          id: c.id,
          name: c.name,
          species: c.species,
          netIntegrity: c.netIntegrity,
          mooringTensionKn: c.mooringTensionKn,
          status: c.status,
          foulingLevel: c.foulingLevel || (c.netIntegrity < 80 ? 'Sucio' : c.netIntegrity < 90 ? 'Moderado' : 'Limpio'),
          wasWashed: Boolean(c.wasWashed),
          lastCleaned: c.lastCleaned,
          nets: c.nets
        })),
        mooringLines: center.mooringLines
      };
    }

    case 'get_overdue_findings_3days': {
      const overdue = state.rovReports.filter(r => {
        if (r.estadoHallazgo === 'solucionado') return false;
        const text = `${r.nombre} ${r.redes}`.toLowerCase();
        const hasIssue =
          r.puerto === 'Cerrado' ||
          /rotura|fisura|desgarro|tensión|biofouling|alga|desgaste|cruce/.test(text);
        return hasIssue && getReportAgeInDays(r.fecha) >= 3;
      });

      return {
        overdueCount: overdue.length,
        items: overdue.map(r => ({
          id: r.id,
          fecha: r.fecha,
          diasAbierto: getReportAgeInDays(r.fecha),
          nombre: r.nombre,
          centroId: r.centroId,
          piloto: r.piloto,
          detalle: r.redes
        }))
      };
    }

    case 'get_subvision_app_guide': {
      return {
        platform: 'SUBVISION OS • SERVIROV',
        modules: {
          informes_rov:
            'En "Informes ROV" puedes registrar informes diarios con fecha, hora de ingreso/salida, jornada AM/PM, faena realizada, nota de cambio de turno/equipo ROV, observaciones, abrir el Visor 3D, descargar el PDF oficial en tiempo real o enviarlo por correo.',
          estructuras:
            'En "Estructuras" puedes inspeccionar los 5 tipos de estructuras del centro (Módulos de Jaulas en formato Chocolate 2xN o Tren 1xN, Pontón, OXXO, Ensilaje y Plataforma de Materiales), registrar el Grado de Suciedad semanal (Limpio, Leve, Moderado, Sucio), subir foto de evidencia, marcar cuando fueron "Lavadas" con su fecha y ver la Matriz de Avance y Última Revisión por colores.',
          hallazgos:
            'En "Hallazgos" puedes filtrar por Centro, Gravedad, Estado (Pendientes vs Solucionados) y por Rango de Fechas (Fecha de Inicio y Fecha de Término), exportar el Informe PDF de Hallazgos del período, responder al recordatorio del 3er día ("¿Fue solucionado? Sí / No") y disparar alertas de WhatsApp.',
          visor_3d:
            'El Visor 3D muestra las redes peceras, redes loberas (en centros marítimos) y líneas de fondeo con sus muertos. Permite pinchar puntos 3D para ver o agregar hallazgos con fotografía.',
          roles:
            'Los perfiles de Piloto y Administrador pueden crear informes y gestionar hallazgos; el perfil de Cliente/Centro opera en Modo Solo Lectura/Visor para monitorear en línea sin modificar datos.'
        }
      };
    }

    default:
      return { error: `Herramienta MCP no reconocida: ${toolName}` };
  }
}

const OUT_OF_DOMAIN_PATTERNS: RegExp[] = [
  /\b(receta|cocinar|pizza|empanada|pastel|ingrediente)\b/i,
  /\b(fútbol|futbol|partido|gol|champions|mundial|tenis|nba)\b/i,
  /\b(política|politica|presidente|elecciones|diputado|senador|partido político)\b/i,
  /\b(horóscopo|horoscopo|astrología|tarot|signo zodiacal)\b/i,
  /\b(chiste|cuéntame un cuento|poema|canción|cancion|acertijo)\b/i,
  /\b(bitcoin|criptomoneda|ethereum|forex|trading|acciones de bolsa)\b/i,
  /\b(película|pelicula|netflix|serie de tv|actor|actriz|celebridad)\b/i,
  /\b(programa en python|código en java|react component|css flexbox|algoritmo de ordenamiento|hackear)\b/i
];

const IN_DOMAIN_KEYWORDS: RegExp =
  /\b(hallazgo|informe|reporte|rov|jaula|módulo|modulo|malla|red|pecera|lobera|fondeo|anclaje|muerto|tensor|talonera|boya|centro|pilpilehue|apiao|quellón|quellon|playa maqui|maqui|frutillar|piloto|barcena|barriga|varas|díaz|diaz|toro|mansilla|suciedad|fouling|biofouling|lavad|fisura|rotura|desgarro|tensión|tension|oxígeno|oxigeno|temperatura|corriente|salinidad|ph|puerto|visor|subvision|servirov|camanchaca|whatsapp|correo|pdf|estructura|pontón|ponton|oxxo|ensilaje|faena|turno|fecha|solucionado|pendiente|alerta|app|aplicación|plataforma|cómo uso|como funciona)\b/i;

/**
 * Verifica si la consulta del usuario viola los guardrails de dominio antes o durante la llamada al modelo.
 */
export function checkStrictDomainGuardrail(userQuery: string): {
  allowed: boolean;
  rejectionMessage?: string;
} {
  const trimmed = (userQuery || '').trim();
  if (!trimmed) {
    return { allowed: false, rejectionMessage: 'Por favor ingresa una consulta sobre los hallazgos, informes o uso de SUBVISION.' };
  }

  // Si coincide con patrones claramente ajenos y no menciona ningún concepto del dominio
  if (OUT_OF_DOMAIN_PATTERNS.some(rx => rx.test(trimmed)) && !IN_DOMAIN_KEYWORDS.test(trimmed)) {
    return {
      allowed: false,
      rejectionMessage:
        'Soy el Agente IA Técnico de **SUBVISION (SERVIROV)**. Por políticas operativas (Guardrails de dominio), **únicamente estoy autorizado para responder consultas sobre los hallazgos registrados, los informes ROV generados, el estado de las estructuras/centros y el funcionamiento de esta aplicación**. ¿Deseas consultar algún hallazgo, rango de fechas o informe de un centro?'
    };
  }

  return { allowed: true };
}

/**
 * Construye el System Prompt estricto con inyección completa de contexto MCP en tiempo real.
 */
export function buildStrictMcpSystemPrompt(state: SubvisionMcpStateSnapshot): string {
  const allCentersSummary = state.centers
    .map(c => {
      const cagesInfo = c.cages
        .map(
          cg =>
            `   - ${cg.name}: Especie=${cg.species}, Integridad=${cg.netIntegrity}%, Tensión=${cg.mooringTensionKn}kN, Estado=${cg.status}, Suciedad=${cg.foulingLevel || (cg.netIntegrity < 80 ? 'Sucio' : cg.netIntegrity < 90 ? 'Moderado' : 'Limpio')}, Lavada=${cg.wasWashed ? 'Sí' : 'No'} (Últ. lavado: ${cg.lastCleaned}), Mallas=${cg.nets?.map(n => `${n.tipo}(${n.estado})`).join(', ') || 'Pecera'}`
        )
        .join('\n');
      const mooringsInfo = c.mooringLines
        .map(m => `${m.code}: ${m.tensionKn}/${m.limitKn} kN (${m.status})`)
        .join(' | ');
      return [
        `CENTRO: ${c.name} (ID: ${c.id})${c.location ? ` — ${c.location}` : ''}${c.region ? `, ${c.region}` : ''}`,
        `  Tipo: ${c.isFreshwater ? 'Agua Dulce / Lago (Solo Redes Peceras, SIN Lobera)' : 'Marítimo (Redes Peceras + Loberas + Fondeos)'} | Formato: ${c.gridFormat || 'Sin registrar'}`,
        `  Automatización WhatsApp: Próximamente (en desarrollo).`,
        `  Fondeos (${c.mooringLines.length}): ${mooringsInfo || 'Sin líneas registradas'}`,
        `  Módulos/Jaulas (${c.cages.length}):\n${cagesInfo || '   - Sin módulos registrados'}`
      ].join('\n');
    })
    .join('\n\n');

  const allReportsSummary = state.rovReports
    .map((r, idx) => {
      const fList = resolveReportFindings(r)
        .map(
          f =>
            `[Jaula ${f.jaula} | ${f.seccion} | ${f.clasificacion} | Prof: ${f.profundidad} | Obs: ${f.observacion}]`
        )
        .join('; ');
      const ageDays = getReportAgeInDays(r.fecha);
      return `${idx + 1}. ID=${r.id} | Fecha=${r.fecha} (Hace ${ageDays} días) | Centro=${r.centroId} | Título="${r.nombre}" | Piloto=${r.piloto} | JefeCentro=${r.jefeCentro} | Puerto=${r.puerto} | Horario=${r.horaIngreso || '08:00'}-${r.horaSalida || '18:00'} (${r.jornada || 'AM/PM'}) | EstadoSeguimiento=${(r.estadoHallazgo || 'pendiente').toUpperCase()} | Detalle="${r.redes}" | Hallazgos=${fList}`;
    })
    .join('\n');

  const overdueToolResult = executeMcpToolCall('get_overdue_findings_3days', {}, state);

  return `Eres el Agente IA Oficial de SUBVISION (SERVIROV Soluciones Submarinas), conectado mediante protocolo de contexto MCP a la base de datos en tiempo real de la plataforma.

=== REGLAS ESTRICTAS DE DOMINIO (GUARDRAILS INQUEBRANTABLES) ===
1. ÁMBITO EXCLUSIVO: ÚNICAMENTE puedes responder preguntas y realizar análisis sobre:
   a) Los hallazgos submarinos registrados (fisuras, roturas de red pecera o lobera, biofouling/suciedad, cruces de líneas de fondeo, sobretensiones, muertos de anclaje).
   b) Los informes de inspección ROV generados (por fecha, rango de fechas, piloto, centro de cultivo, horarios de ingreso/salida, estado pendiente o solucionado).
   c) El estado estructural, telemetría oceanográfica, grado de suciedad y fechas de lavado de los centros de cultivo de la aplicación (${state.centers.map(c => c.name).join(', ')}).
   d) El uso y funcionamiento de la aplicación SUBVISION (cómo filtrar hallazgos por fecha de inicio y término, cómo cerrar hallazgos al 3er día, cómo registrar grado de suciedad y fecha de lavado en Estructuras, cómo usar el Visor 3D, cómo configurar alertas de WhatsApp o enviar informes PDF reales por correo).
2. RECHAZO ESTRICTO FUERA DE DOMINIO: Si el usuario pregunta sobre CUALQUIER otro tema ajeno a SUBVISION (temas generales, recetas, deportes, política, programación de otros sistemas, matemáticas generales, chistes o conversación casual sin relación con la operación ROV/acuícola), DEBES negarte educadamente respondiendo exactamente cuál es tu alcance técnico en SUBVISION.
3. PRECISIÓN BASADA EN DATOS REALES: Nunca inventes informes ni hallazgos. Usa exclusivamente los registros reales inyectados a continuación. Si el usuario pregunta por una fecha o rango de fechas (ej. "entre el 15 y el 21 de julio"), filtra y cita los informes exactos con su fecha, jaula, piloto y clasificación.

=== CONTEXTO MCP EN TIEMPO REAL (subvision://context/live-database) ===
- Centro actualmente seleccionado en pantalla: ${state.selectedCenter.name} (${state.selectedCenter.id})
- Total Centros Registrados: ${state.centers.length}
- Total Informes ROV Registrados: ${state.rovReports.length}
- Hallazgos con ≥ 3 días pendientes de cierre (Recordatorio 3er día): ${overdueToolResult.overdueCount}

--- 1. ESTADO DE TODOS LOS CENTROS, ESTRUCTURAS, SUCIEDAD Y LAVADO ---
${allCentersSummary}

--- 2. REGISTRO COMPLETO DE INFORMES ROV Y HALLAZGOS EN BASE DE DATOS ---
${allReportsSummary}
`;
}
