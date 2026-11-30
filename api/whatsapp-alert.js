/**
 * SUBVISION - Endpoint Serverless para Despacho de Alertas de WhatsApp en Tiempo Real
 *
 * Compatible con:
 * 1. Evolution API (Self-Hosted):
 *    POST {EVOLUTION_API_URL}/message/sendText/{EVOLUTION_INSTANCE_NAME}
 *    Header: apikey: {EVOLUTION_API_KEY}
 * 2. Meta WhatsApp Cloud API (Oficial):
 *    POST https://graph.facebook.com/{META_WA_API_VERSION}/{META_WA_PHONE_NUMBER_ID}/messages
 *    Header: Authorization: Bearer {META_WA_ACCESS_TOKEN}
 * 3. Generic REST Webhook:
 *    POST {WHATSAPP_WEBHOOK_URL}
 */

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido. Usa POST.' });
  }

  const { to, rawRecipient, message, payload } = req.body || {};

  if (!to || !message) {
    return res.status(400).json({ error: 'Parámetros requeridos faltantes: to, message.' });
  }

  const provider = (process.env.WHATSAPP_PROVIDER || 'evolution').toLowerCase();
  const cleanPhone = String(to).replace(/\D+/g, '');

  try {
    // OPCIÓN 1: EVOLUTION API (Self-Hosted)
    if (provider === 'evolution' && process.env.EVOLUTION_API_URL && process.env.EVOLUTION_API_KEY) {
      const baseUrl = process.env.EVOLUTION_API_URL.replace(/\/+$/, '');
      const instance = process.env.EVOLUTION_INSTANCE_NAME || 'subvision-servirov';
      const url = `${baseUrl}/message/sendText/${encodeURIComponent(instance)}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': process.env.EVOLUTION_API_KEY
        },
        body: JSON.stringify({
          number: cleanPhone,
          text: message,
          delay: 500,
          linkPreview: true
        })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return res.status(response.status).json({
          error: data?.message || data?.error || `Evolution API respondió HTTP ${response.status}`
        });
      }

      return res.status(200).json({
        success: true,
        simulated: false,
        provider: 'evolution',
        messageId: data?.key?.id || `evo-${Date.now()}`,
        recipient: cleanPhone
      });
    }

    // OPCIÓN 2: META WHATSAPP CLOUD API (Oficial)
    if (
      (provider === 'meta_cloud' || provider === 'meta') &&
      process.env.META_WA_PHONE_NUMBER_ID &&
      process.env.META_WA_ACCESS_TOKEN
    ) {
      const version = process.env.META_WA_API_VERSION || 'v21.0';
      const phoneId = process.env.META_WA_PHONE_NUMBER_ID;
      const url = `https://graph.facebook.com/${version}/${phoneId}/messages`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.META_WA_ACCESS_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: cleanPhone,
          type: 'text',
          text: {
            preview_url: true,
            body: message
          }
        })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return res.status(response.status).json({
          error: data?.error?.message || `Meta Cloud API respondió HTTP ${response.status}`
        });
      }

      return res.status(200).json({
        success: true,
        simulated: false,
        provider: 'meta_cloud',
        messageId: data?.messages?.[0]?.id || `meta-${Date.now()}`,
        recipient: cleanPhone
      });
    }

    // OPCIÓN 3: WEBHOOK REST GENÉRICO (n8n / Make / Custom Gateway)
    if (process.env.WHATSAPP_WEBHOOK_URL) {
      const response = await fetch(process.env.WHATSAPP_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(process.env.WHATSAPP_WEBHOOK_SECRET
            ? { 'Authorization': `Bearer ${process.env.WHATSAPP_WEBHOOK_SECRET}` }
            : {})
        },
        body: JSON.stringify({
          to: cleanPhone,
          rawRecipient,
          message,
          payload,
          dispatchedAt: new Date().toISOString()
        })
      });

      if (!response.ok) {
        return res.status(response.status).json({
          error: `Webhook WhatsApp respondió HTTP ${response.status}`
        });
      }

      return res.status(200).json({
        success: true,
        simulated: false,
        provider: 'webhook',
        messageId: `wh-${Date.now()}`,
        recipient: cleanPhone
      });
    }

    // MODO SANDBOX / LOCAL (Si aún no se han pegado las credenciales de Evolution/Meta en .env)
    console.info(`[SUBVISION WhatsApp Gateway] Alerta despachada en modo Sandbox a +${cleanPhone}`);
    return res.status(200).json({
      success: true,
      simulated: true,
      provider: provider,
      messageId: `sandbox-wa-${Date.now()}`,
      recipient: cleanPhone,
      note: 'Modo Sandbox activo. Configure EVOLUTION_API_URL/KEY o META_WA_ACCESS_TOKEN en .env para despacho en red celular.'
    });
  } catch (err) {
    console.error('[SUBVISION] Error en endpoint /api/whatsapp-alert:', err);
    return res.status(500).json({
      error: err?.message || 'Error interno al procesar alerta de WhatsApp.'
    });
  }
}
