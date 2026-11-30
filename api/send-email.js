/**
 * SUBVISION - Endpoint Serverless para Envío de Correos Oficiales con PDF Dinámico Adjunto
 * Soporta:
 * 1. Resend API (RESEND_API_KEY) — Dominio verificado: subvision.servirov.cl
 * 2. SMTP / Nodemailer (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS)
 */
import { Resend } from 'resend';
import nodemailer from 'nodemailer';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '15mb',
    },
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido. Usa POST.' });
  }

  const { to, subject, html, text, fromName, replyTo, attachments } = req.body || {};

  if (!to || !subject || (!html && !text)) {
    return res.status(400).json({ error: 'Faltan parámetros requeridos: to, subject, html o text.' });
  }

  // Normalizar destinatarios
  let recipients = [];
  if (Array.isArray(to)) {
    recipients = to;
  } else if (typeof to === 'string') {
    recipients = to.split(/[,;]/).map(e => e.trim()).filter(e => e.length > 0);
  }

  if (recipients.length === 0) {
    return res.status(400).json({ error: 'Dirección de correo destinatario no válida.' });
  }

  const formattedAttachments =
    attachments && Array.isArray(attachments) && attachments.length > 0
      ? attachments.map(att => {
          const rawContent = att.content || '';
          const cleanContent =
            typeof rawContent === 'string' && rawContent.includes(',')
              ? rawContent.split(',')[1]
              : rawContent;
          return {
            filename: att.filename || 'INFORME_ROV_SUBVISION.pdf',
            content: cleanContent
          };
        })
      : [];

  const resendApiKey = process.env.RESEND_API_KEY;
  const smtpHost = process.env.SMTP_HOST;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  try {
    // 1. INTENTAR CON RESEND API SI ESTÁ CONFIGURADA
    if (resendApiKey) {
      const resend = new Resend(resendApiKey);
      const fromEmail = process.env.RESEND_FROM_EMAIL || 'notificaciones@subvision.servirov.cl';
      const sender = `${fromName || 'SUBVISION'} <${fromEmail}>`;

      const emailPayload = {
        from: sender,
        to: recipients,
        subject,
        html: html || `<p>${text}</p>`,
        text,
        replyTo: replyTo || 'contacto@servirov.cl',
        ...(formattedAttachments.length > 0 && { attachments: formattedAttachments })
      };

      const { data, error } = await resend.emails.send(emailPayload);
      if (!error) {
        return res.status(200).json({
          success: true,
          provider: 'resend',
          id: data?.id,
          attachmentsCount: formattedAttachments.length
        });
      }
      console.warn('[SUBVISION] Resend reportó error, verificando respaldo SMTP:', error);
      if (!smtpHost) {
        return res.status(400).json({ error: error.message || String(error) });
      }
    }

    // 2. RESPALDO O CONFIGURACIÓN DIRECTA VÍA SMTP / NODEMAILER
    if (smtpHost && smtpUser && smtpPass) {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass
        }
      });

      const fromAddress = process.env.SMTP_FROM || `${fromName || 'SUBVISION'} <${smtpUser}>`;
      const info = await transporter.sendMail({
        from: fromAddress,
        to: recipients.join(', '),
        replyTo: replyTo || 'contacto@servirov.cl',
        subject,
        text,
        html: html || `<p>${text}</p>`,
        attachments: formattedAttachments.map(a => ({
          filename: a.filename,
          content: Buffer.from(a.content, 'base64'),
          contentType: a.filename.toLowerCase().endsWith('.pdf') ? 'application/pdf' : undefined
        }))
      });

      return res.status(200).json({
        success: true,
        provider: 'smtp-nodemailer',
        id: info.messageId,
        attachmentsCount: formattedAttachments.length
      });
    }

    return res.status(500).json({
      error: 'No se encontró configuración de correo en el servidor (configure RESEND_API_KEY o SMTP_HOST/USER/PASS en .env).'
    });
  } catch (err) {
    console.error('[SUBVISION] Excepción en envío de correo:', err);
    return res.status(500).json({ error: err.message || 'Error interno al procesar el correo' });
  }
}
