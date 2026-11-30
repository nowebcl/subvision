import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'fs'
import path from 'path'
// @ts-ignore - handlers JS compartidos con Vercel Serverless
import chatHandler from './api/chat.js'
// @ts-ignore - handlers JS compartidos con Vercel Serverless
import dbHandler from './api/db.js'
// @ts-ignore - handlers JS compartidos con Vercel Serverless
import uploadImageHandler from './api/upload-image.js'

const DOMAIN_GUARDRAIL_PREFIX = `INSTRUCCIÓN DE SISTEMA INQUEBRANTABLE (GUARDRAIL DE DOMINIO SUBVISION):
ÚNICAMENTE estás autorizado para responder consultas sobre:
1. Hallazgos submarinos registrados en SUBVISION (fisuras, roturas de red pecera/lobera, biofouling/suciedad, líneas de fondeo, muertos, sobretensión).
2. Informes ROV generados (fechas, rangos de fecha, pilotos, centros, horarios de faena, estado pendiente o solucionado).
3. Centros de cultivo, estructuras (módulos, pontón, OXXO, ensilaje, materiales), telemetría oceanográfica, grado de suciedad y fechas de lavado.
4. Uso y funcionamiento de la aplicación SUBVISION.
Si el usuario pregunta por CUALQUIER otro tema fuera de este ámbito (recetas, deportes, política, código ajeno, cultura general, chistes, etc.), rechaza educadamente la solicitud indicando que solo atiendes consultas técnicas sobre hallazgos, informes y uso de SUBVISION.\n\n`;

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    server: {
      watch: {
        ignored: ['**/data/**', '**/public/uploads/**']
      }
    },
    resolve: {
      dedupe: ['react', 'react-dom']
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
        'pocketbase',
        'jspdf',
        'jspdf-autotable'
      ]
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'api-chat-middleware',
        configureServer(server) {
          for (const key of [
            'GEMINI_API_KEY',
            'VITE_GEMINI_API_KEY',
            'GROQ_API_KEY',
            'VITE_GROQ_API_KEY',
            'DEEPSEEK_API_KEY',
            'POCKETBASE_URL',
            'VITE_POCKETBASE_URL',
            'POCKETBASE_ORIGIN_IP',
            'POCKETBASE_ADMIN_EMAIL',
            'POCKETBASE_ADMIN_PASSWORD'
          ]) {
            if (env[key] && !process.env[key]) {
              process.env[key] = env[key];
            }
          }

          server.middlewares.use(async (req, res, next) => {
            if (req.url?.startsWith('/api/chat') && req.method === 'POST') {
              const chunks: Buffer[] = [];
              req.on('data', chunk => {
                chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
              });
              req.on('end', async () => {
                try {
                  (req as any).body = JSON.parse(Buffer.concat(chunks).toString('utf-8') || '{}');
                  const wrappedRes: any = res;
                  wrappedRes.status = (code: number) => {
                    res.statusCode = code;
                    return wrappedRes;
                  };
                  wrappedRes.json = (payload: any) => {
                    if (!res.getHeader('Content-Type')) {
                      res.setHeader('Content-Type', 'application/json');
                    }
                    res.end(JSON.stringify(payload));
                    return wrappedRes;
                  };
                  await chatHandler(req, wrappedRes);
                } catch (err: any) {
                  res.statusCode = 500;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ error: err?.message || 'Error en /api/chat' }));
                }
              });
            } else {
              next();
            }
          });
        }
      },
      {
        name: 'api-email-middleware',
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            if (req.url?.startsWith('/api/send-email') && req.method === 'POST') {
              const chunks: Buffer[] = [];
              req.on('data', chunk => {
                chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
              });
              req.on('end', async () => {
                try {
                  const resendKey = env.RESEND_API_KEY || process.env.RESEND_API_KEY;
                  if (!resendKey) {
                    res.statusCode = 500;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({ error: 'RESEND_API_KEY no configurada en el archivo .env' }));
                    return;
                  }

                  const body = Buffer.concat(chunks).toString('utf-8');
                  const { to, subject, html, text, fromName, replyTo, attachments } = JSON.parse(body);

                  let recipients: string[] = [];
                  if (Array.isArray(to)) {
                    recipients = to;
                  } else if (typeof to === 'string') {
                    recipients = to.split(/[,;]/).map((e: string) => e.trim()).filter((e: string) => e.length > 0);
                  }

                  if (recipients.length === 0) {
                    res.statusCode = 400;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({ error: 'Dirección de correo destinatario no válida.' }));
                    return;
                  }

                  const formattedAttachments = attachments && Array.isArray(attachments) && attachments.length > 0
                    ? attachments.map((att: any) => {
                        const raw = att.content || '';
                        const clean = typeof raw === 'string' && raw.includes(',')
                          ? raw.split(',')[1]
                          : raw;
                        return {
                          filename: att.filename,
                          content: clean
                        };
                      })
                    : undefined;

                  const fromEmail = env.RESEND_FROM_EMAIL || 'notificaciones@subvision.servirov.cl';
                  const response = await fetch('https://api.resend.com/emails', {
                    method: 'POST',
                    headers: {
                      'Authorization': `Bearer ${resendKey}`,
                      'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                      from: `${fromName || 'SUBVISION'} <${fromEmail}>`,
                      to: recipients,
                      subject,
                      html: html || `<p>${text}</p>`,
                      text: text,
                      reply_to: replyTo || 'contacto@servirov.cl',
                      ...(formattedAttachments && { attachments: formattedAttachments })
                    }),
                  });

                  const data = (await response.json()) as any;

                  if (!response.ok) {
                    res.statusCode = response.status;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({ error: data?.message || data?.error || 'Error al despachar el correo con Resend' }));
                    return;
                  }

                  res.statusCode = 200;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ success: true, id: data?.id, attachmentsCount: formattedAttachments?.length || 0 }));

                } catch (err) {
                  res.statusCode = 500;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ error: (err as any).message || 'Error interno en servidor local.' }));
                }
              });
            } else {
              next();
            }
          });
        }
      },
      {
        name: 'api-whatsapp-middleware',
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            if (req.url?.startsWith('/api/whatsapp-alert') && req.method === 'POST') {
              const chunks: Buffer[] = [];
              req.on('data', chunk => {
                chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
              });
              req.on('end', async () => {
                try {
                  const body = Buffer.concat(chunks).toString('utf-8');
                  const { to, rawRecipient, message, payload } = JSON.parse(body);

                  if (!to || !message) {
                    res.statusCode = 400;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({ error: 'Parámetros to y message son requeridos.' }));
                    return;
                  }

                  const provider = (env.WHATSAPP_PROVIDER || 'evolution').toLowerCase();
                  const cleanPhone = String(to).replace(/\D+/g, '');

                  // 1. Evolution API (Self-Hosted)
                  if (provider === 'evolution' && env.EVOLUTION_API_URL && env.EVOLUTION_API_KEY) {
                    const baseUrl = env.EVOLUTION_API_URL.replace(/\/+$/, '');
                    const instance = env.EVOLUTION_INSTANCE_NAME || 'subvision-servirov';
                    const evoResp = await fetch(`${baseUrl}/message/sendText/${encodeURIComponent(instance)}`, {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        'apikey': env.EVOLUTION_API_KEY
                      },
                      body: JSON.stringify({
                        number: cleanPhone,
                        text: message,
                        delay: 400,
                        linkPreview: true
                      })
                    });

                    const evoData = (await evoResp.json().catch(() => ({}))) as any;
                    if (!evoResp.ok) {
                      res.statusCode = evoResp.status;
                      res.setHeader('Content-Type', 'application/json');
                      res.end(JSON.stringify({ error: evoData?.message || 'Error en Evolution API' }));
                      return;
                    }

                    res.statusCode = 200;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({
                      success: true,
                      simulated: false,
                      provider: 'evolution',
                      messageId: evoData?.key?.id || `evo-${Date.now()}`,
                      recipient: cleanPhone
                    }));
                    return;
                  }

                  // 2. Meta WhatsApp Cloud API (Oficial)
                  if ((provider === 'meta_cloud' || provider === 'meta') && env.META_WA_PHONE_NUMBER_ID && env.META_WA_ACCESS_TOKEN) {
                    const version = env.META_WA_API_VERSION || 'v21.0';
                    const metaResp = await fetch(`https://graph.facebook.com/${version}/${env.META_WA_PHONE_NUMBER_ID}/messages`, {
                      method: 'POST',
                      headers: {
                        'Authorization': `Bearer ${env.META_WA_ACCESS_TOKEN}`,
                        'Content-Type': 'application/json'
                      },
                      body: JSON.stringify({
                        messaging_product: 'whatsapp',
                        recipient_type: 'individual',
                        to: cleanPhone,
                        type: 'text',
                        text: { preview_url: true, body: message }
                      })
                    });

                    const metaData = (await metaResp.json().catch(() => ({}))) as any;
                    if (!metaResp.ok) {
                      res.statusCode = metaResp.status;
                      res.setHeader('Content-Type', 'application/json');
                      res.end(JSON.stringify({ error: metaData?.error?.message || 'Error en Meta WhatsApp Cloud API' }));
                      return;
                    }

                    res.statusCode = 200;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({
                      success: true,
                      simulated: false,
                      provider: 'meta_cloud',
                      messageId: metaData?.messages?.[0]?.id || `meta-${Date.now()}`,
                      recipient: cleanPhone
                    }));
                    return;
                  }

                  // 3. Generic REST Webhook
                  if (env.WHATSAPP_WEBHOOK_URL) {
                    const whResp = await fetch(env.WHATSAPP_WEBHOOK_URL, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ to: cleanPhone, rawRecipient, message, payload })
                    });

                    if (!whResp.ok) {
                      res.statusCode = whResp.status;
                      res.setHeader('Content-Type', 'application/json');
                      res.end(JSON.stringify({ error: `Webhook respondió HTTP ${whResp.status}` }));
                      return;
                    }

                    res.statusCode = 200;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({
                      success: true,
                      simulated: false,
                      provider: 'webhook',
                      messageId: `wh-${Date.now()}`,
                      recipient: cleanPhone
                    }));
                    return;
                  }

                  // 4. Sandbox Local (Sin credenciales externas aún)
                  res.statusCode = 200;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({
                    success: true,
                    simulated: true,
                    provider,
                    messageId: `local-wa-${Date.now()}`,
                    recipient: cleanPhone
                  }));
                } catch (err) {
                  res.statusCode = 500;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ error: (err as any).message || 'Error en middleware WhatsApp' }));
                }
              });
            } else {
              next();
            }
          });
        }
      },
      {
        name: 'api-db-and-upload-middleware',
        configureServer(server) {
          // Exponer variables de entorno PocketBase al entorno Node de los handlers
          for (const key of [
            'POCKETBASE_URL',
            'VITE_POCKETBASE_URL',
            'POCKETBASE_ORIGIN_IP',
            'POCKETBASE_ADMIN_EMAIL',
            'POCKETBASE_ADMIN_PASSWORD'
          ]) {
            if (env[key] && !process.env[key]) {
              process.env[key] = env[key];
            }
          }

          const wrapRes = (res: any) => {
            res.status = (code: number) => {
              res.statusCode = code;
              return res;
            };
            res.json = (payload: any) => {
              if (!res.getHeader('Content-Type')) {
                res.setHeader('Content-Type', 'application/json');
              }
              res.end(JSON.stringify(payload));
              return res;
            };
            return res;
          };

          const readJsonBody = (req: any): Promise<any> =>
            new Promise((resolve, reject) => {
              const chunks: Buffer[] = [];
              req.on('data', (chunk: any) => {
                chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
              });
              req.on('end', () => {
                try {
                  const raw = Buffer.concat(chunks).toString('utf-8');
                  resolve(raw ? JSON.parse(raw) : {});
                } catch (err) {
                  reject(err);
                }
              });
              req.on('error', reject);
            });

          server.middlewares.use(async (req, res, next) => {
            if (req.url?.startsWith('/api/db')) {
              try {
                if (req.method === 'POST') {
                  (req as any).body = await readJsonBody(req);
                }
                await dbHandler(req, wrapRes(res));
              } catch (err: any) {
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: err?.message || 'Error en /api/db' }));
              }
              return;
            }

            if (req.url?.startsWith('/api/upload-image') && req.method === 'POST') {
              try {
                (req as any).body = await readJsonBody(req);
                await uploadImageHandler(req, wrapRes(res));
              } catch (err: any) {
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: err?.message || 'Error al guardar imagen' }));
              }
              return;
            }

            next();
          });
        }
      }
    ],
  }
})
