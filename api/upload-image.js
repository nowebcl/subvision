/**
 * SUBVISION - Endpoint de Subida y Almacenamiento de Fotografías Reales ROV (/api/upload-image)
 *
 * Recibe una imagen en Base64/DataURL desde el Visor 3D o desde Estructuras,
 * la sube a la colección `media_uploads` en PocketBase (con respaldo en disco local
 * `public/uploads/hallazgos/` si PocketBase no estuviera disponible).
 */
import fs from 'fs';
import path from 'path';
import { pbUploadMedia } from './pbClient.js';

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

  const { dataUrl, filename = 'rov_capture.jpg', source = 'subvision' } = req.body || {};
  if (!dataUrl || typeof dataUrl !== 'string') {
    return res.status(400).json({ error: 'Se requiere dataUrl de la imagen.' });
  }

  try {
    const matches = dataUrl.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (!matches) {
      return res.status(400).json({ error: 'Formato dataUrl de imagen no válido.' });
    }

    const mimeSubtype = matches[1].toLowerCase();
    const base64Data = matches[2];
    const ext = mimeSubtype.includes('png')
      ? 'png'
      : mimeSubtype.includes('webp')
        ? 'webp'
        : 'jpg';
    const mimeType = `image/${ext === 'jpg' ? 'jpeg' : ext}`;

    const cleanBaseName = path
      .basename(filename, path.extname(filename))
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .substring(0, 40) || 'rov_foto';

    const finalFilename = `rov_${Date.now()}_${cleanBaseName}.${ext}`;
    const buffer = Buffer.from(base64Data, 'base64');

    // 1. Subir a PocketBase (almacenamiento persistente en https://pocket.servirov.cl)
    try {
      const pbFileUrl = await pbUploadMedia(buffer, finalFilename, mimeType, source);
      return res.status(200).json({
        success: true,
        url: pbFileUrl,
        filename: finalFilename,
        storage: 'pocketbase'
      });
    } catch (pbErr) {
      console.warn('[SUBVISION Upload] PocketBase fallback a disco local:', pbErr.message);
    }

    // 2. Respaldo en disco local si PocketBase falla
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'hallazgos');
    fs.mkdirSync(uploadsDir, { recursive: true });
    const filePath = path.join(uploadsDir, finalFilename);
    fs.writeFileSync(filePath, buffer);

    return res.status(200).json({
      success: true,
      url: `/uploads/hallazgos/${finalFilename}`,
      filename: finalFilename,
      storage: 'local'
    });
  } catch (err) {
    console.warn('[SUBVISION Upload] Fallback a dataUrl directo:', err);
    return res.status(200).json({
      success: true,
      url: dataUrl,
      fallback: true
    });
  }
}
