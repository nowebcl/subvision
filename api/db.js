/**
 * SUBVISION - Motor de Base de Datos Persistente Real (/api/db)
 *
 * Sincroniza informes ROV, centros de cultivo y bitácora de actividades con
 * PocketBase (https://pocket.servirov.cl) y mantiene un respaldo espejo en disco (`data/subvision_db.json`).
 */
import fs from 'fs';
import path from 'path';
import {
  pbListAll,
  pbUpsertRecord,
  pbCreateRecord,
  pbDeleteRecord,
  pbAuthUser,
  pbCreateUser,
  pbDeleteUserByEmail,
  pbUpdateUserPasswordByEmail,
  mapPbUserToApp,
  mapPbCenterToApp,
  mapAppCenterToPb,
  mapPbReportToApp,
  mapAppReportToPb
} from './pbClient.js';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'subvision_db.json');

function readLocalDb() {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const initial = {
        reports: [],
        centers: [],
        activities: [],
        updatedAt: new Date().toISOString()
      };
      fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
      return initial;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
      centers: Array.isArray(parsed.centers) ? parsed.centers : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      updatedAt: parsed.updatedAt || new Date().toISOString()
    };
  } catch (err) {
    console.error('[SUBVISION DB] Error leyendo respaldo local:', err);
    return { reports: [], centers: [], activities: [], updatedAt: new Date().toISOString() };
  }
}

function writeLocalDb(db) {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    db.updatedAt = new Date().toISOString();
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
    return true;
  } catch {
    return false;
  }
}

async function readFromPocketBase() {
  const [pbReports, pbCenters, pbActivities, pbUsers] = await Promise.all([
    pbListAll('rov_reports', '-fecha,-created'),
    pbListAll('aquaculture_centers', 'name'),
    pbListAll('operator_activities', '-created'),
    pbListAll('users', 'name').catch(() => [])
  ]);
  const db = {
    reports: pbReports.map(mapPbReportToApp),
    centers: pbCenters.map(mapPbCenterToApp),
    activities: pbActivities.map(a => ({
      id: a.id,
      user_email: a.user_email,
      action: a.action,
      target: a.target,
      timestamp: a.timestamp || (a.created ? new Date(a.created).toLocaleString() : '')
    })),
    users: pbUsers.map(mapPbUserToApp),
    source: 'pocketbase',
    updatedAt: new Date().toISOString()
  };
  return db;
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'GET') {
    try {
      const db = await readFromPocketBase();
      return res.status(200).json(db);
    } catch (pbErr) {
      console.warn('[SUBVISION DB] PocketBase fallback a local JSON:', pbErr.message);
      const local = readLocalDb();
      return res.status(200).json({ ...local, source: 'local_fallback' });
    }
  }

  if (req.method === 'POST') {
    const { action, report, reports, center, centers, activity, id, email, password, newPassword, user } = req.body || {};
    const db = readLocalDb();

    switch (action) {
      case 'register_user': {
        if (!user || !user.email || !user.password) {
          return res.status(400).json({ error: 'Se requiere objeto user con email y password.' });
        }
        try {
          const created = await pbCreateUser({
            ...user,
            passwordConfirm: user.password,
            emailVisibility: true,
            verified: true
          });
          return res.status(200).json({ success: true, user: created });
        } catch (err) {
          return res.status(400).json({ error: err.message });
        }
      }
      case 'auth_user': {
        if (!email || !password) {
          return res.status(400).json({ error: 'Se requiere email y password.' });
        }
        try {
          const user = await pbAuthUser(email, password);
          if (!user) return res.status(401).json({ error: 'Credenciales inválidas.' });
          return res.status(200).json({ success: true, user });
        } catch (err) {
          return res.status(503).json({ error: err.message });
        }
      }

      case 'delete_user': {
        if (!email) return res.status(400).json({ error: 'Se requiere email.' });
        try {
          await pbDeleteUserByEmail(email);
        } catch (err) {
          console.warn('[SUBVISION DB] Error delete_user en PocketBase:', err.message);
        }
        return res.status(200).json({ success: true });
      }

      case 'change_user_password': {
        if (!email || !newPassword) return res.status(400).json({ error: 'Se requiere email y newPassword.' });
        try {
          await pbUpdateUserPasswordByEmail(email, newPassword);
        } catch (err) {
          console.warn('[SUBVISION DB] Error change_user_password en PocketBase:', err.message);
        }
        return res.status(200).json({ success: true });
      }
      case 'upsert_report': {
        if (!report || !report.id) {
          return res.status(400).json({ error: 'Se requiere objeto report con id.' });
        }
        const idx = db.reports.findIndex(r => r.id === report.id);
        const mergedReport = idx >= 0
          ? {
              ...db.reports[idx],
              ...report,
              findings: Array.isArray(report.findings)
                ? report.findings
                : (Array.isArray(db.reports[idx].findings) ? db.reports[idx].findings : [])
            }
          : report;

        if (idx >= 0) db.reports[idx] = mergedReport;
        else db.reports.unshift(mergedReport);
        writeLocalDb(db);

        try {
          await pbUpsertRecord('rov_reports', mergedReport.id, mapAppReportToPb(mergedReport));
        } catch (err) {
          console.warn('[SUBVISION DB] Error upsert_report en PocketBase:', err.message);
        }

        return res.status(200).json({ success: true, report: mergedReport, totalReports: db.reports.length });
      }

      case 'sync_reports': {
        if (Array.isArray(reports)) {
          const merged = [...db.reports];
          reports.forEach(inc => {
            if (!inc || !inc.id) return;
            const existingIdx = merged.findIndex(m => m.id === inc.id);
            if (existingIdx >= 0) {
              const srvFindings = merged[existingIdx].findings || [];
              const incFindings = inc.findings || [];
              const combinedFindings = [...srvFindings];
              incFindings.forEach(f => {
                if (f && f.id && !combinedFindings.some(cf => cf.id === f.id)) {
                  combinedFindings.push(f);
                }
              });
              merged[existingIdx] = {
                ...merged[existingIdx],
                ...inc,
                findings: combinedFindings.length > 0 ? combinedFindings : inc.findings
              };
            } else {
              merged.push(inc);
            }
          });
          db.reports = merged;
          writeLocalDb(db);

          for (const rep of merged) {
            try {
              await pbUpsertRecord('rov_reports', rep.id, mapAppReportToPb(rep));
            } catch (err) {
              console.warn(`[SUBVISION DB] Error sync report ${rep.id} en PocketBase:`, err.message);
            }
          }
        }
        return res.status(200).json({ success: true, reports: db.reports });
      }

      case 'delete_report': {
        if (!id) return res.status(400).json({ error: 'Se requiere id.' });
        db.reports = db.reports.filter(r => r.id !== id);
        writeLocalDb(db);
        try {
          await pbDeleteRecord('rov_reports', id);
        } catch (err) {
          console.warn('[SUBVISION DB] Error delete_report en PocketBase:', err.message);
        }
        return res.status(200).json({ success: true, totalReports: db.reports.length });
      }

      case 'upsert_center': {
        if (!center || !center.id) {
          return res.status(400).json({ error: 'Se requiere objeto center con id.' });
        }
        const cIdx = db.centers.findIndex(c => c.id === center.id);
        const mergedCenter = cIdx >= 0 ? { ...db.centers[cIdx], ...center } : center;
        if (cIdx >= 0) db.centers[cIdx] = mergedCenter;
        else db.centers.push(mergedCenter);
        writeLocalDb(db);

        try {
          await pbUpsertRecord('aquaculture_centers', mergedCenter.id, mapAppCenterToPb(mergedCenter));
        } catch (err) {
          console.warn('[SUBVISION DB] Error upsert_center en PocketBase:', err.message);
        }
        return res.status(200).json({ success: true, center: mergedCenter });
      }

      case 'sync_centers': {
        if (Array.isArray(centers) && centers.length > 0) {
          db.centers = centers;
          writeLocalDb(db);
          for (const ctr of centers) {
            if (!ctr || !ctr.id) continue;
            try {
              await pbUpsertRecord('aquaculture_centers', ctr.id, mapAppCenterToPb(ctr));
            } catch (err) {
              console.warn(`[SUBVISION DB] Error sync center ${ctr.id} en PocketBase:`, err.message);
            }
          }
        }
        return res.status(200).json({ success: true, centers: db.centers });
      }

      case 'delete_center': {
        if (!id) return res.status(400).json({ error: 'Se requiere id.' });
        db.centers = db.centers.filter(c => c.id !== id);
        writeLocalDb(db);
        try {
          await pbDeleteRecord('aquaculture_centers', id);
        } catch (err) {
          console.warn('[SUBVISION DB] Error delete_center en PocketBase:', err.message);
        }
        return res.status(200).json({ success: true, centers: db.centers });
      }

      case 'log_activity': {
        if (activity) {
          db.activities = [activity, ...db.activities].slice(0, 200);
          writeLocalDb(db);
          try {
            await pbCreateRecord('operator_activities', {
              user_email: activity.user_email || 'sistema@servirov.cl',
              action: activity.action || '',
              target: activity.target || '',
              timestamp: activity.timestamp || new Date().toLocaleString()
            });
          } catch (err) {
            console.warn('[SUBVISION DB] Error log_activity en PocketBase:', err.message);
          }
        }
        return res.status(200).json({ success: true });
      }

      default:
        return res.status(400).json({ error: `Acción no válida: ${action}` });
    }
  }

  return res.status(405).json({ error: 'Método no permitido.' });
}
