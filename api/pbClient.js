/**
 * SUBVISION - Cliente PocketBase para backend Node / Vercel / Vite middleware.
 * Centraliza autenticación de superuser, mapeo de esquemas y fallback por IP directa
 * cuando el DNS local aún cachea un servidor previo.
 */
import https from 'https';
import http from 'http';

const DEFAULT_PB_URL = 'https://pocket.servirov.cl';

function getConfig() {
  const pbUrl = (process.env.POCKETBASE_URL || process.env.VITE_POCKETBASE_URL || DEFAULT_PB_URL).replace(/\/+$/, '');
  const originIp = (process.env.POCKETBASE_ORIGIN_IP || '').trim();
  const adminEmail = (process.env.POCKETBASE_ADMIN_EMAIL || '').trim();
  const adminPassword = (process.env.POCKETBASE_ADMIN_PASSWORD || '').trim();
  return { pbUrl, originIp, adminEmail, adminPassword };
}

let cachedToken = null;
let tokenExpiresAt = 0;

function requestWithDirectIp(pbUrl, originIp, method, apiPath, bodyBuffer, headers) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(pbUrl);
    const isHttps = parsed.protocol === 'https:';
    const transport = isHttps ? https : http;
    const req = transport.request(
      {
        host: originIp || parsed.hostname,
        port: parsed.port || (isHttps ? 443 : 80),
        servername: isHttps ? parsed.hostname : undefined,
        path: apiPath,
        method,
        timeout: 8000,
        headers: {
          Host: parsed.host,
          ...headers,
          ...(bodyBuffer ? { 'Content-Length': bodyBuffer.length } : {})
        }
      },
      res => {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => {
          resolve({
            status: res.statusCode || 500,
            headers: res.headers,
            text: Buffer.concat(chunks).toString('utf-8')
          });
        });
      }
    );
    req.on('timeout', () => req.destroy(new Error('PocketBase request timeout')));
    req.on('error', reject);
    if (bodyBuffer) req.write(bodyBuffer);
    req.end();
  });
}

/**
 * Ejecuta una petición HTTP hacia PocketBase; si la respuesta es HTML 404 (p. ej. caché DNS
 * hacia otro servidor web) o falla la red y existe POCKETBASE_ORIGIN_IP, reintenta directo a la IP.
 */
export async function pbFetch(method, apiPath, body = null, { token = null, rawBody = null, contentType = 'application/json' } = {}) {
  const { pbUrl, originIp } = getConfig();
  const headers = {};
  if (contentType) headers['Content-Type'] = contentType;
  if (token) headers['Authorization'] = token;

  const bodyBuffer = rawBody
    ? rawBody
    : body !== null
      ? Buffer.from(JSON.stringify(body), 'utf-8')
      : null;

  try {
    const res = await fetch(`${pbUrl}${apiPath}`, {
      method,
      headers,
      body: bodyBuffer || undefined,
      signal: AbortSignal.timeout(6000)
    });
    const text = await res.text();
    const resCt = res.headers.get('content-type') || '';
    if (originIp && res.status === 404 && !resCt.includes('application/json')) {
      return await requestWithDirectIp(pbUrl, originIp, method, apiPath, bodyBuffer, headers);
    }
    return { status: res.status, headers: Object.fromEntries(res.headers.entries()), text };
  } catch (err) {
    if (originIp) {
      return await requestWithDirectIp(pbUrl, originIp, method, apiPath, bodyBuffer, headers);
    }
    throw err;
  }
}

export async function getSuperuserToken() {
  if (cachedToken && Date.now() < tokenExpiresAt) return cachedToken;
  const { adminEmail, adminPassword } = getConfig();
  if (!adminEmail || !adminPassword) return null;

  const res = await pbFetch('POST', '/api/collections/_superusers/auth-with-password', {
    identity: adminEmail,
    password: adminPassword
  });
  if (res.status === 200) {
    const data = JSON.parse(res.text);
    cachedToken = data.token;
    tokenExpiresAt = Date.now() + 1000 * 60 * 30;
    return cachedToken;
  }
  return null;
}

export function mapPbCenterToApp(c) {
  return {
    id: c.id,
    name: c.name || '',
    location: c.location || '',
    region: c.region || '',
    coordinates: c.coordinates || '',
    isFreshwater: Boolean(c.is_freshwater),
    gridFormat: c.grid_format || '',
    modulesList: Array.isArray(c.modules_list) ? c.modules_list : [],
    cageDimensions: c.cage_dimensions || '',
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

export function mapAppCenterToPb(c) {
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

export function mapPbReportToApp(r) {
  return {
    id: r.id,
    fecha: r.fecha || '',
    nombre: r.nombre || '',
    jefeCentro: r.jefe_centro || '',
    piloto: r.piloto || '',
    empresa: r.empresa || 'SERVIROV',
    puerto: r.puerto === 'Cerrado' ? 'Cerrado' : 'Abierto',
    redes: r.redes || '',
    centroId: r.centro_id || '',
    userEmail: r.user_email || '',
    findings: Array.isArray(r.findings) ? r.findings : [],
    horaIngreso: r.hora_ingreso || '08:00',
    horaSalida: r.hora_salida || '18:00',
    jornada: r.jornada || 'Completa',
    faenaRealizada: r.faena_realizada || '',
    notaTurnoEquipo: r.nota_turno_equipo || '',
    observacionesFaena: r.observaciones_faena || '',
    estadoHallazgo: r.estado_hallazgo === 'solucionado' ? 'solucionado' : 'pendiente',
    fechaSolucion: r.fecha_solucion || undefined,
    solucionadoPor: r.solucionado_por || undefined
  };
}

export function mapAppReportToPb(r) {
  return {
    fecha: r.fecha || new Date().toISOString().substring(0, 10),
    nombre: r.nombre || 'INFORME DIARIO ROV',
    jefe_centro: r.jefeCentro || r.jefe_centro || '',
    piloto: r.piloto || '',
    empresa: r.empresa || 'SERVIROV',
    puerto: r.puerto || 'Abierto',
    redes: r.redes || '',
    centro_id: r.centroId || r.centro_id || '',
    user_email: r.userEmail || r.user_email || '',
    findings: Array.isArray(r.findings) ? r.findings : [],
    hora_ingreso: r.horaIngreso || r.hora_ingreso || '08:00',
    hora_salida: r.horaSalida || r.hora_salida || '18:00',
    jornada: r.jornada || 'Completa',
    faena_realizada: r.faenaRealizada || r.faena_realizada || '',
    nota_turno_equipo: r.notaTurnoEquipo || r.nota_turno_equipo || '',
    observaciones_faena: r.observacionesFaena || r.observaciones_faena || '',
    estado_hallazgo: r.estadoHallazgo || r.estado_hallazgo || 'pendiente',
    fecha_solucion: r.fechaSolucion || r.fecha_solucion || '',
    solucionado_por: r.solucionadoPor || r.solucionado_por || ''
  };
}

export function mapPbUserToApp(u) {
  const name = u.nombre || u.name || u.email || 'Operador';
  return {
    id: u.id,
    email: u.email || '',
    name,
    role: u.role || u.cargo || 'Piloto ROV',
    avatar: u.avatar_initials || name.substring(0, 2).toUpperCase(),
    company: u.company || 'SERVIROV',
    centerId: u.center_id || '',
    centerName: u.center_name || ''
  };
}

export async function pbAuthUser(email, password) {
  const res = await pbFetch('POST', '/api/collections/users/auth-with-password', {
    identity: email,
    password
  });
  if (res.status !== 200) return null;
  const data = JSON.parse(res.text);
  return data?.record ? mapPbUserToApp(data.record) : null;
}

export async function pbListAll(collection, sort = '') {
  const token = await getSuperuserToken();
  const qs = `?perPage=500${sort ? `&sort=${encodeURIComponent(sort)}` : ''}`;
  const res = await pbFetch('GET', `/api/collections/${collection}/records${qs}`, null, { token });
  if (res.status !== 200) throw new Error(`PocketBase list ${collection} failed: ${res.status}`);
  const parsed = JSON.parse(res.text);
  return parsed.items || [];
}

export async function pbUpsertRecord(collection, id, payload) {
  const token = await getSuperuserToken();
  const safeId = encodeURIComponent(id);
  const existing = await pbFetch('GET', `/api/collections/${collection}/records/${safeId}`, null, { token });
  if (existing.status === 200) {
    const res = await pbFetch('PATCH', `/api/collections/${collection}/records/${safeId}`, payload, { token });
    if (res.status >= 400) throw new Error(`PocketBase PATCH ${collection}/${id}: ${res.status} ${res.text}`);
    return JSON.parse(res.text);
  }
  const res = await pbFetch('POST', `/api/collections/${collection}/records`, { id, ...payload }, { token });
  if (res.status >= 400) throw new Error(`PocketBase POST ${collection}/${id}: ${res.status} ${res.text}`);
  return JSON.parse(res.text);
}

export async function pbCreateRecord(collection, payload) {
  const token = await getSuperuserToken();
  const res = await pbFetch('POST', `/api/collections/${collection}/records`, payload, { token });
  if (res.status >= 400) throw new Error(`PocketBase POST ${collection}: ${res.status} ${res.text}`);
  return JSON.parse(res.text);
}

export async function pbDeleteRecord(collection, id) {
  const token = await getSuperuserToken();
  const res = await pbFetch('DELETE', `/api/collections/${collection}/records/${encodeURIComponent(id)}`, null, { token });
  if (res.status >= 400 && res.status !== 404) {
    throw new Error(`PocketBase DELETE ${collection}/${id}: ${res.status}`);
  }
  return true;
}

export async function pbCreateUser(userData) {
  const token = await getSuperuserToken();
  const res = await pbFetch('POST', '/api/collections/users/records', userData, { token });
  if (res.status >= 400) throw new Error(`PocketBase create user failed: ${res.status} ${res.text}`);
  return mapPbUserToApp(JSON.parse(res.text));
}

export async function pbDeleteUserByEmail(email) {
  const users = await pbListAll('users');
  const match = users.find(u => u.email === email);
  if (!match) return false;
  return pbDeleteRecord('users', match.id);
}

export async function pbUpdateUserPasswordByEmail(email, newPassword) {
  const users = await pbListAll('users');
  const match = users.find(u => u.email === email);
  if (!match) return false;
  const token = await getSuperuserToken();
  const res = await pbFetch('PATCH', `/api/collections/users/records/${encodeURIComponent(match.id)}`, {
    password: newPassword,
    passwordConfirm: newPassword
  }, { token });
  return res.status === 200;
}

export async function pbUploadMedia(buffer, filename, mimeType, source = 'subvision') {
  const { pbUrl } = getConfig();
  const token = await getSuperuserToken();
  const boundary = `----SubvisionPB${Date.now().toString(16)}`;
  const part1 = Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="filename"\r\n\r\n${filename}\r\n` +
    `--${boundary}\r\nContent-Disposition: form-data; name="source"\r\n\r\n${source}\r\n` +
    `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${mimeType}\r\n\r\n`,
    'utf-8'
  );
  const part2 = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf-8');
  const rawBody = Buffer.concat([part1, buffer, part2]);

  const res = await pbFetch('POST', '/api/collections/media_uploads/records', null, {
    token,
    rawBody,
    contentType: `multipart/form-data; boundary=${boundary}`
  });
  if (res.status >= 400) {
    throw new Error(`PocketBase upload failed: ${res.status} ${res.text}`);
  }
  const rec = JSON.parse(res.text);
  return `${pbUrl}/api/files/${rec.collectionId}/${rec.id}/${rec.file}`;
}
