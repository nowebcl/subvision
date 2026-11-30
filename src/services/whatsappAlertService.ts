/**
 * SUBVISION - Servicio Desacoplado de Alertas WhatsApp en Tiempo Real
 *
 * Soporta integración vía Webhook REST (/api/whatsapp-alert) compatible con:
 * 1. Evolution API (Self-Hosted)
 * 2. Meta WhatsApp Cloud API (Oficial)
 * 3. Webhook REST Genérico
 *
 * Incluye:
 * - Plantilla estructurada con datos reales del hallazgo (centro, jaula/estructura, criticidad, descripción, fecha/hora y enlace al visor).
 * - Cola asíncrona con reintentos (exponential backoff) y persistencia en localStorage.
 * - Registro de estado de envío ('pending' | 'retrying' | 'sent' | 'simulated' | 'failed') sin bloquear jamás la UI.
 */

export type WhatsAppProviderType = 'evolution' | 'meta_cloud' | 'webhook';

export type AlertDispatchStatus = 'pending' | 'retrying' | 'sent' | 'simulated' | 'failed';

export interface CriticalFindingPayload {
  reportId: string;
  centerId: string;
  centerName: string;
  cageOrModule: string;
  section?: string;
  severity: 'CRÍTICO' | 'EMERGENCIA' | 'ALTA' | 'PREVENTIVA';
  classification: string;
  description: string;
  pilotName: string;
  depth?: string;
  timestamp: string;
  recipientPhone: string;
  visorUrl?: string;
}

export interface WhatsAppDispatchRecord {
  id: string;
  payload: CriticalFindingPayload;
  formattedMessage: string;
  recipientPhone: string;
  provider: WhatsAppProviderType;
  status: AlertDispatchStatus;
  attempts: number;
  maxAttempts: number;
  lastError?: string;
  externalMessageId?: string;
  createdAt: string;
  updatedAt: string;
}

const QUEUE_STORAGE_KEY = 'subvision_whatsapp_dispatch_log';
const MAX_RETRY_ATTEMPTS = 3;
const DEDUP_WINDOW_MS = 45_000;

type QueueListener = (records: WhatsAppDispatchRecord[]) => void;
const listeners: Set<QueueListener> = new Set();

function loadRecords(): WhatsAppDispatchRecord[] {
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRecords(records: WhatsAppDispatchRecord[]): void {
  try {
    const trimmed = records.slice(0, 100);
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(trimmed));
    listeners.forEach(listener => listener(trimmed));
  } catch (err) {
    console.warn('[WhatsAppAlertService] No se pudo persistir el registro en localStorage:', err);
  }
}

export function subscribeToWhatsAppQueue(listener: QueueListener): () => void {
  listeners.add(listener);
  listener(loadRecords());
  return () => {
    listeners.delete(listener);
  };
}

export function getWhatsAppDispatchHistory(): WhatsAppDispatchRecord[] {
  return loadRecords();
}

/**
 * Normaliza un número telefónico extrayendo dígitos en formato E.164 (ej: "+56 9 9629 9010 (Andrés Mansilla)" -> "56996299010")
 */
export function normalizePhoneNumber(rawRecipient: string): string {
  const digits = (rawRecipient || '').replace(/\D+/g, '');
  if (digits.length === 9 && digits.startsWith('9')) {
    return `56${digits}`;
  }
  return digits || '56996299010';
}

/**
 * Determina si un hallazgo o informe ROV contiene un evento crítico que requiere disparo inmediato de WhatsApp
 * (fisuras, roturas de red, desgarros, cruce de líneas de fondeo, anomalías en muerto, sobretensión o emergencia).
 */
export function isCriticalEvent(input: {
  nombre?: string;
  redes?: string;
  clasificacion?: string;
  observacion?: string;
  puerto?: string;
  findings?: Array<{ clasificacion?: string; observacion?: string }>;
}): boolean {
  const combined = [
    input.nombre || '',
    input.redes || '',
    input.clasificacion || '',
    input.observacion || '',
    ...(input.findings || []).map(f => `${f.clasificacion || ''} ${f.observacion || ''}`)
  ]
    .join(' ')
    .toLowerCase();

  const criticalKeywords = [
    'fisura',
    'rotura',
    'desgarro',
    'emergencia',
    'crítica',
    'critica',
    'crítico',
    'critico',
    'cruce de línea',
    'cruce de linea',
    'sobretensión',
    'sobretension',
    'falla severa',
    'corte',
    'escape',
    'muerto desplazado'
  ];

  return criticalKeywords.some(kw => combined.includes(kw));
}

/**
 * Construye la plantilla oficial estructurada con datos reales del hallazgo para lectura rápida en terreno.
 */
export function buildWhatsAppAlertTemplate(payload: CriticalFindingPayload): string {
  const origin = typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : 'https://subvision.servirov.cl';

  const referenceLink = payload.visorUrl || `${origin}/visor.html?center=${encodeURIComponent(payload.centerId)}&report=${encodeURIComponent(payload.reportId)}`;

  return [
    `🚨 *ALERTA CRÍTICA SUBVISION — SERVIROV* 🚨`,
    ``,
    `📍 *Centro:* ${payload.centerName}`,
    `⚓ *Jaula / Estructura:* ${payload.cageOrModule}${payload.section ? ` (${payload.section})` : ''}`,
    `⚠️ *Nivel de Criticidad:* ${payload.severity}`,
    `🔎 *Clasificación:* ${payload.classification}`,
    `📏 *Profundidad / Cota:* ${payload.depth || 'No especificada'}`,
    `📝 *Descripción:* ${payload.description}`,
    `👨‍✈️ *Piloto ROV:* ${payload.pilotName}`,
    `⏱️ *Fecha / Hora:* ${payload.timestamp}`,
    `🔗 *Visor 3D / Referencia:* ${referenceLink}`,
    ``,
    `_Responda "RECIBIDO" para registrar acuse técnico en central SERVIROV._`
  ].join('\n');
}

function updateRecord(id: string, patch: Partial<WhatsAppDispatchRecord>): WhatsAppDispatchRecord | null {
  const records = loadRecords();
  const idx = records.findIndex(r => r.id === id);
  if (idx === -1) return null;
  const updated: WhatsAppDispatchRecord = {
    ...records[idx],
    ...patch,
    updatedAt: new Date().toISOString()
  };
  records[idx] = updated;
  saveRecords(records);
  return updated;
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function executeDispatchWithRetry(recordId: string): Promise<WhatsAppDispatchRecord | null> {
  const records = loadRecords();
  const current = records.find(r => r.id === recordId);
  if (!current) return null;

  for (let attempt = 1; attempt <= current.maxAttempts; attempt++) {
    updateRecord(recordId, {
      status: attempt === 1 ? 'pending' : 'retrying',
      attempts: attempt
    });

    try {
      const response = await fetch('/api/whatsapp-alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: current.recipientPhone,
          rawRecipient: current.payload.recipientPhone,
          message: current.formattedMessage,
          payload: current.payload
        })
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok && data?.success) {
        return updateRecord(recordId, {
          status: data.simulated ? 'simulated' : 'sent',
          provider: data.provider || current.provider,
          externalMessageId: data.messageId || `wa-${Date.now()}`,
          lastError: undefined
        });
      }

      const errMsg = data?.error || `HTTP ${response.status}: ${response.statusText}`;
      updateRecord(recordId, { lastError: errMsg });

      if (attempt < current.maxAttempts) {
        await delay(1200 * Math.pow(2, attempt - 1));
      }
    } catch (networkErr: any) {
      const errMsg = networkErr?.message || 'Error de red al conectar con webhook WhatsApp';
      updateRecord(recordId, { lastError: errMsg });
      if (attempt < current.maxAttempts) {
        await delay(1200 * Math.pow(2, attempt - 1));
      }
    }
  }

  return updateRecord(recordId, {
    status: 'failed'
  });
}

/**
 * Encola y despacha de forma asíncrona una alerta crítica de WhatsApp sin bloquear la interfaz.
 */
export async function dispatchRealTimeWhatsAppAlert(
  payload: CriticalFindingPayload,
  options?: { onMirrorNotification?: (formattedMessage: string, recipient: string) => void }
): Promise<WhatsAppDispatchRecord> {
  const formattedMessage = buildWhatsAppAlertTemplate(payload);
  const normalizedPhone = normalizePhoneNumber(payload.recipientPhone);
  const existing = loadRecords();

  // Prevención de duplicados dentro de la ventana de deduplicación
  const recentDuplicate = existing.find(
    r =>
      r.recipientPhone === normalizedPhone &&
      r.payload.centerId === payload.centerId &&
      r.payload.cageOrModule === payload.cageOrModule &&
      r.payload.classification === payload.classification &&
      Date.now() - new Date(r.createdAt).getTime() < DEDUP_WINDOW_MS
  );

  if (recentDuplicate) {
    return recentDuplicate;
  }

  const newRecord: WhatsAppDispatchRecord = {
    id: `wa-alert-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    payload,
    formattedMessage,
    recipientPhone: normalizedPhone,
    provider: 'evolution',
    status: 'pending',
    attempts: 0,
    maxAttempts: MAX_RETRY_ATTEMPTS,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  saveRecords([newRecord, ...existing]);

  if (options?.onMirrorNotification) {
    options.onMirrorNotification(formattedMessage, payload.recipientPhone);
  }

  // Ejecutar cola en background sin bloquear la UI
  executeDispatchWithRetry(newRecord.id).catch(err => {
    console.error('[WhatsAppAlertService] Error no controlado en cola de despacho:', err);
  });

  return newRecord;
}

/**
 * Permite reintentar manualmente un envío fallido desde la interfaz.
 */
export async function retryWhatsAppAlert(recordId: string): Promise<WhatsAppDispatchRecord | null> {
  return executeDispatchWithRetry(recordId);
}
