/**
 * SUBVISION - Cliente de IA (Google Gemini 2.5 Flash + MCP Context Bridge)
 *
 * Todas las llamadas pasan por el proxy serverless /api/chat.
 * La clave API NUNCA sale del servidor — el frontend solo habla con /api/chat.
 * Incluye validación de Guardrails de Dominio y envío de herramientas MCP.
 */

import { SUBVISION_MCP_TOOLS, checkStrictDomainGuardrail } from '../services/mcpContextTools';

const getAiSettings = () => {
  try {
    const saved = localStorage.getItem('subvision_ai_settings');
    if (saved) return JSON.parse(saved);
  } catch {}
  return {
    model: 'gemini-2.5-flash',
    temperature: 0.2,
  };
};

export async function queryGroq(
  systemPrompt: string,
  userPrompt: string,
  model: string = 'gemini-2.5-flash',
  options?: { bypassDomainGuardrail?: boolean }
): Promise<string> {
  if (!options?.bypassDomainGuardrail) {
    const guardrail = checkStrictDomainGuardrail(userPrompt);
    if (!guardrail.allowed && guardrail.rejectionMessage) {
      return guardrail.rejectionMessage;
    }
  }

  const settings = getAiSettings();

  let targetModel = settings.model || model || 'gemini-2.5-flash';
  if (model === 'gemini-2.5-flash' || model === 'deepseek-chat' || model === 'deepseek-reasoner') {
    targetModel = model;
  } else if (model === 'deepseek-r1') {
    targetModel = 'deepseek-reasoner';
  }

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user',   content: userPrompt   },
  ];

  const activeCenterId = (() => {
    try {
      return localStorage.getItem('subvision_selected_center_id') || '';
    } catch {
      return '';
    }
  })();

  const activeUserCtx = (() => {
    try {
      const raw = localStorage.getItem('subvision_current_user');
      if (!raw) return { email: '', role: '' };
      const u = JSON.parse(raw);
      return { email: u.email || '', role: u.role || '' };
    } catch {
      return { email: '', role: '' };
    }
  })();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 18000);
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages,
      model: targetModel,
      centerId: activeCenterId,
      userEmail: activeUserCtx.email,
      userRole: activeUserCtx.role,
      temperature:
        targetModel === 'deepseek-reasoner'
          ? undefined
          : Number(settings.temperature ?? 0.2),
      mcpTools: SUBVISION_MCP_TOOLS,
    }),
    signal: controller.signal,
  }).finally(() => clearTimeout(timeoutId));

  if (!response.ok) {
    let errorMessage = response.statusText;
    try {
      const errorJson = await response.json();
      if (errorJson?.error) errorMessage = errorJson.error;
    } catch {}
    throw new Error(`Error en proxy IA (${response.status}): ${errorMessage}`);
  }

  const data = await response.json();
  if (!data?.content) {
    throw new Error('No se recibió contenido válido del proxy de IA.');
  }

  return data.content;
}
