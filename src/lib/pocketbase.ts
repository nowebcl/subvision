import PocketBase from 'pocketbase';

const pbUrl = (import.meta.env.VITE_POCKETBASE_URL || 'https://pocket.servirov.cl').replace(/\/+$/, '');

let isPbOffline = false;

/**
 * Fetch resiliente con circuit-breaker:
 * Si PocketBase no es alcanzable directamente desde el navegador (p. ej. caché DNS local),
 * falla rápido para que el fallback /api/db mantenga la UI fluida.
 */
const resilientPbFetch: typeof fetch = async (input, init) => {
  if (isPbOffline) {
    return new Response(
      JSON.stringify({ message: 'PocketBase modo proxy/local activo', items: [] }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    const response = await window.fetch(input, {
      ...init,
      signal: init?.signal || controller.signal
    });
    clearTimeout(timeoutId);
    const contentType = response.headers.get('content-type') || '';
    if (response.status === 404 && !contentType.includes('application/json')) {
      isPbOffline = true;
      return new Response(
        JSON.stringify({ message: 'PocketBase DNS en propagación — usando proxy /api/db', items: [] }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return response;
  } catch {
    isPbOffline = true;
    return new Response(
      JSON.stringify({ message: 'PocketBase offline — usando proxy /api/db', items: [] }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }
};

export const pb = new PocketBase(pbUrl);
pb.autoCancellation(false);

// Sobrescribimos beforeSend para aplicar fetch resiliente con timeout corto
pb.beforeSend = (url, options) => {
  return {
    url,
    options: {
      ...options,
      fetch: resilientPbFetch
    }
  };
};

export function resetPbCircuitBreaker() {
  isPbOffline = false;
}

export function mapPbCenterToApp(c: any) {
  return {
    id: c.id,
    name: c.name || '',
    location: c.location || '',
    region: c.region || '',
    coordinates: c.coordinates || '',
    isFreshwater: Boolean(c.is_freshwater),
    gridFormat: c.grid_format || '2x7 Chocolate',
    modulesList: Array.isArray(c.modules_list) ? c.modules_list : ['Módulo 100', 'Módulo 200'],
    cageDimensions: c.cage_dimensions || '30x30m',
    whatsappRecipient: c.whatsapp_recipient || '',
    jefeCentro: c.jefe_centro || '',
    structures: Array.isArray(c.structures) ? c.structures : [],
    waterParams: c.water_params || {
      temperature: 11.4,
      dissolvedOxygen: 7.8,
      ph: 8.1,
      salinity: 31.2,
      currentSpeed: 1.2
    },
    cages: Array.isArray(c.cages) ? c.cages : [],
    mooringLines: Array.isArray(c.mooring_lines) ? c.mooring_lines : [],
    historicalOxygen: Array.isArray(c.historical_oxygen) ? c.historical_oxygen : [],
    historicalCurrent: Array.isArray(c.historical_current) ? c.historical_current : []
  };
}

export function mapAppCenterToPb(c: any) {
  return {
    name: c.name || '',
    location: c.location || '',
    region: c.region || '',
    coordinates: c.coordinates || '',
    is_freshwater: Boolean(c.isFreshwater),
    grid_format: c.gridFormat || '2x7 Chocolate',
    modules_list: c.modulesList || ['Módulo 100', 'Módulo 200'],
    cage_dimensions: c.cageDimensions || '30x30m',
    whatsapp_recipient: c.whatsappRecipient || '',
    jefe_centro: c.jefeCentro || '',
    structures: c.structures || [],
    water_params: c.waterParams || {},
    cages: c.cages || [],
    mooring_lines: c.mooringLines || [],
    historical_oxygen: c.historicalOxygen || [],
    historical_current: c.historicalCurrent || []
  };
}

export function mapPbReportToApp(r: any) {
  return {
    id: r.id,
    fecha: r.fecha || '',
    nombre: r.nombre || '',
    jefeCentro: r.jefe_centro || '',
    piloto: r.piloto || '',
    empresa: r.empresa || 'SERVIROV',
    puerto: (r.puerto === 'Cerrado' ? 'Cerrado' : 'Abierto') as 'Abierto' | 'Cerrado',
    redes: r.redes || '',
    centroId: r.centro_id || '',
    userEmail: r.user_email || '',
    findings: Array.isArray(r.findings) ? r.findings : [],
    horaIngreso: r.hora_ingreso || '08:00',
    horaSalida: r.hora_salida || '18:00',
    jornada: (r.jornada || 'Completa') as 'AM' | 'PM' | 'Completa',
    faenaRealizada: r.faena_realizada || '',
    notaTurnoEquipo: r.nota_turno_equipo || '',
    observacionesFaena: r.observaciones_faena || '',
    estadoHallazgo: (r.estado_hallazgo === 'solucionado' ? 'solucionado' : 'pendiente') as 'pendiente' | 'solucionado',
    fechaSolucion: r.fecha_solucion || undefined,
    solucionadoPor: r.solucionado_por || undefined
  };
}

export function mapAppReportToPb(r: any) {
  return {
    fecha: r.fecha || new Date().toISOString().substring(0, 10),
    nombre: r.nombre || 'INFORME DIARIO ROV',
    jefe_centro: r.jefeCentro || '',
    piloto: r.piloto || '',
    empresa: r.empresa || 'SERVIROV',
    puerto: r.puerto || 'Abierto',
    redes: r.redes || '',
    centro_id: r.centroId || '',
    user_email: r.userEmail || '',
    findings: Array.isArray(r.findings) ? r.findings : [],
    hora_ingreso: r.horaIngreso || '08:00',
    hora_salida: r.horaSalida || '18:00',
    jornada: r.jornada || 'Completa',
    faena_realizada: r.faenaRealizada || '',
    nota_turno_equipo: r.notaTurnoEquipo || '',
    observaciones_faena: r.observacionesFaena || '',
    estado_hallazgo: r.estadoHallazgo || 'pendiente',
    fecha_solucion: r.fechaSolucion || '',
    solucionado_por: r.solucionadoPor || ''
  };
}
