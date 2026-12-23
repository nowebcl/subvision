/**
 * SUBVISION - Proxy Serverless para Agente IA con Google Gemini API (gemini-2.5-flash)
 * + Respaldo gratuito Groq (Llama 3.3 70B) / DeepSeek + Contexto en vivo desde PocketBase
 * + Guardrails Estrictos de Dominio
 *
 * Ruta: /api/chat
 * Método: POST
 * Body: { messages: [...], model?: string, temperature?: number, mcpTools?: [...], centerId?: string }
 */
import { pbListAll, mapPbCenterToApp, mapPbReportToApp, mapPbUserToApp } from './pbClient.js';

const DOMAIN_GUARDRAIL_PREFIX = `INSTRUCCIÓN DE SISTEMA INQUEBRANTABLE (GUARDRAIL DE DOMINIO SUBVISION):
ÚNICAMENTE estás autorizado para responder consultas sobre:
1. Hallazgos submarinos registrados en SUBVISION (fisuras, roturas de red pecera/lobera, biofouling/suciedad, líneas de fondeo, muertos, sobretensión).
2. Informes ROV generados (fechas, rangos de fecha, pilotos, centros, horarios de faena, estado pendiente o solucionado).
3. Centros de cultivo, estructuras (módulos, pontón, OXXO, ensilaje, materiales), telemetría oceanográfica, grado de suciedad y fechas de lavado.
4. Uso y funcionamiento de la aplicación SUBVISION.

REGLA ANTI-ALUCINACIÓN ESTRICTA:
- Responde EXCLUSIVAMENTE con los datos reales presentes en el bloque "BASE DE DATOS EN VIVO (POCKETBASE)" que se adjunta abajo.
- NUNCA inventes informes, hallazgos, fechas, jaulas, pilotos, tensiones ni mediciones.
- Si para un centro hay 0 informes, 0 hallazgos o 0 estructuras registradas, indícalo claramente.
- Si el usuario pregunta por CUALQUIER tema fuera de SUBVISION (recetas, deportes, política, código ajeno, cultura general, chistes, etc.), rechaza educadamente indicando que solo atiendes consultas técnicas sobre hallazgos, informes, estructuras y uso de SUBVISION.\n\n`;

async function buildLivePocketBaseContext(centerId, userEmail = '', userRole = '') {
  try {
    const [pbCenters, pbReports, pbUsers] = await Promise.all([
      pbListAll('aquaculture_centers', 'name').catch(() => []),
      pbListAll('rov_reports', '-fecha,-created').catch(() => []),
      pbListAll('users', 'name').catch(() => [])
    ]);

    const roleLower = String(userRole || '').toLowerCase();
    const emailLower = String(userEmail || '').toLowerCase();
    const isAdminUser = !emailLower || roleLower === 'admin' || emailLower === 'admin@subvision.cl' || emailLower === 'admin@servirov.cl';
    const isClientUser = roleLower === 'cliente' || emailLower === 'cliente@servirov.cl';

    const centers = pbCenters.map(mapPbCenterToApp);
    const scopedCenters = centerId
      ? centers.filter(c => c.id === centerId)
      : centers;
    const reports = pbReports
      .map(mapPbReportToApp)
      .filter(r => {
        if (centerId && r.centroId && r.centroId !== centerId) return false;
        if (isAdminUser || isClientUser) return true;
        // Piloto ROV: solo informes propios
        return String(r.userEmail || '').toLowerCase() === emailLower;
      });
    const users = pbUsers
      .map(mapPbUserToApp)
      .filter(u => !centerId || !u.centerId || u.centerId === centerId);

    const summary = {
      fuente: 'PocketBase en vivo (https://pocket.servirov.cl)',
      centros: scopedCenters.map(c => ({
        id: c.id,
        nombre: c.name,
        ubicacion: c.location || 'Sin registrar',
        aguaDulce: c.isFreshwater,
        formato: c.gridFormat || 'Sin registrar',
        modulos: Array.isArray(c.modulesList) ? c.modulesList : [],
        totalJaulas: (c.cages || []).length || ((Array.isArray(c.modulesList) && c.modulesList.length > 1) ? c.modulesList.length * 14 : 14),
        totalEstructuras: (c.structures || []).length,
        totalLineasFondeo: (c.mooringLines || []).length,
        estructuras: (c.structures || []).map(s => ({
          nombre: s.name,
          categoria: s.category,
          suciedad: s.foulingLevel,
          lavada: s.wasWashed,
          fechaLavado: s.lastWashedDate || 'Sin registro'
        }))
      })),
      operativosDelCentro: users.map(u => ({
        nombre: u.name,
        rol: u.role,
        correo: u.email
      })),
      totalInformesROV: reports.length,
      informesROV: reports.slice(0, 30).map(r => {
        const fList = Array.isArray(r.findings) ? r.findings : [];
        return {
          fecha: r.fecha,
          nombre: r.nombre,
          piloto: r.piloto,
          jefeCentro: r.jefeCentro,
          puerto: r.puerto,
          estado: r.estadoHallazgo || 'pendiente',
          totalRegistros: fList.length,
          resumenRegistros: fList.slice(0, 25).map(f =>
            `J${String(f.jaula || '').replace(/^jaula\s*/i, '')} ${f.seccion || ''} ${f.profundidad || ''}: ${f.clasificacion || 'Sin Hallazgos'}${f.fotoDespuesUrl ? ' [REPARADO]' : ''} - ${(f.observacion || '').slice(0, 90)}`
          )
        };
      })
    };

    return `\n\n=== BASE DE DATOS EN VIVO (POCKETBASE) ===\n${JSON.stringify(summary)}\n=== FIN DATOS POCKETBASE ===\n`;
  } catch (err) {
    console.warn('[SUBVISION Chat] No se pudo consultar PocketBase en vivo:', err.message);
    return '';
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido. Usa POST.' });
  }

  const { messages, model = 'gemini-2.5-flash', temperature = 0.2, mcpTools, centerId = '', userEmail = '', userRole = '' } = req.body || {};

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'El campo messages es requerido y debe ser un array.' });
  }

  if (messages.length > 25) {
    return res.status(400).json({ error: 'Demasiados mensajes en la conversación.' });
  }

  const totalChars = messages.reduce((acc, m) => acc + (m.content?.length || 0), 0);
  if (totalChars > 96000) {
    return res.status(400).json({ error: 'Contenido de contexto demasiado extenso.' });
  }

  const livePbContext = await Promise.race([
    buildLivePocketBaseContext(centerId, userEmail, userRole),
    new Promise(resolve => setTimeout(() => resolve(''), 3500))
  ]);
  const systemMessage = messages.find(m => m.role === 'system')?.content || '';
  const enforcedSystemPrompt = livePbContext
    ? `${DOMAIN_GUARDRAIL_PREFIX}${livePbContext}`
    : `${DOMAIN_GUARDRAIL_PREFIX}\n${systemMessage}`;
  const conversationMessages = messages.filter(m => m.role !== 'system');

  const geminiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY || process.env.VITE_GROQ_API_KEY;
  const deepseekKey = process.env.DEEPSEEK_API_KEY;

  // 1. PRIORIDAD 1: GROQ API (ultra-rápido < 1.5s, capa gratuita)
  if (groqKey) {
    const groqModels = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'];
    for (const groqModel of groqModels) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 7000);
        const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${groqKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: groqModel,
            messages: [
              { role: 'system', content: enforcedSystemPrompt },
              ...conversationMessages
            ],
            temperature: Number(temperature ?? 0.2),
            max_tokens: 900
          }),
          signal: controller.signal
        }).finally(() => clearTimeout(timer));

        const groqData = await groqResponse.json().catch(() => ({}));
        if (groqResponse.ok) {
          const content = groqData?.choices?.[0]?.message?.content?.trim() || '';
          if (content) {
            return res.status(200).json({
              content,
              provider: 'groq-free',
              model: groqModel,
              mcpToolsRegistered: Array.isArray(mcpTools) ? mcpTools.length : 4,
              liveDb: 'pocketbase'
            });
          }
        } else {
          console.warn(`[SUBVISION] Groq (${groqModel} / ${groqResponse.status}):`, groqData?.error?.message);
        }
      } catch (groqErr) {
        console.warn(`[SUBVISION] Error/timeout en Groq (${groqModel}):`, groqErr.message);
      }
    }
  }

  // 2. PRIORIDAD 2 / RESPALDO: GOOGLE GEMINI API (modelos flash-lite activos y rápidos)
  if (geminiKey) {
    const geminiModels = ['gemini-3.1-flash-lite', 'gemini-2.5-flash-lite'];
    const geminiContents = conversationMessages.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.content || '') }]
    }));
    const geminiBody = {
      systemInstruction: {
        parts: [{ text: enforcedSystemPrompt }]
      },
      contents: geminiContents,
      generationConfig: {
        temperature: Number(temperature ?? 0.2),
        maxOutputTokens: 900
      }
    };

    for (const targetGeminiModel of geminiModels) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetGeminiModel)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(geminiBody),
          signal: controller.signal
        }).finally(() => clearTimeout(timer));

        const data = await response.json().catch(() => ({}));
        if (response.ok) {
          const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('\n').trim() || '';
          if (text) {
            return res.status(200).json({
              content: text,
              provider: 'google-gemini',
              model: targetGeminiModel,
              mcpToolsRegistered: Array.isArray(mcpTools) ? mcpTools.length : 4,
              liveDb: 'pocketbase'
            });
          }
        } else {
          console.warn(`[SUBVISION] Gemini (${targetGeminiModel} / ${response.status}):`, data?.error?.message);
        }
      } catch (geminiErr) {
        console.warn(`[SUBVISION] Timeout/fallo Gemini (${targetGeminiModel}):`, geminiErr.message);
      }
    }
  }

  // 3. PRIORIDAD 3 / FALLBACK: DEEPSEEK API
  if (deepseekKey) {
    try {
      const safeModel = model === 'deepseek-reasoner' ? 'deepseek-reasoner' : 'deepseek-chat';
      const response = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${deepseekKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: safeModel,
          messages: [
            { role: 'system', content: enforcedSystemPrompt },
            ...conversationMessages
          ],
          ...(safeModel !== 'deepseek-reasoner' && { temperature: Number(temperature ?? 0.2) })
        })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const errorMsg = data?.error?.message || response.statusText;
        return res.status(response.status).json({ error: `Error en API IA: ${errorMsg}` });
      }

      const content = data?.choices?.[0]?.message?.content?.trim() ?? '';
      return res.status(200).json({
        content,
        provider: 'deepseek',
        model: safeModel,
        liveDb: 'pocketbase'
      });
    } catch (err) {
      console.error('[SUBVISION] Error en proxy IA:', err);
      return res.status(500).json({ error: 'Error interno del servidor proxy de IA.' });
    }
  }

  return res.status(500).json({
    error: 'No hay claves de IA configuradas en el servidor (configure GEMINI_API_KEY o VITE_GROQ_API_KEY en .env).'
  });
}
