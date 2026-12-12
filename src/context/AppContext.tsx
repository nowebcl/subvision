import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  type AquacultureCenter, 
  type FoulingGrade,
  type CenterGridFormat,
  type CenterStructureItem,
  defaultCenterStructures,
  type SystemAlert, 
  type WhatsAppRule, 
  type WhatsAppNotification 
} from '../data/mockData';

export interface AppUser {
  email: string;
  password?: string;
  name: string;
  role: string;
  avatar: string;
  company: string;
  centerId?: string;
  centerName?: string;
}

const EMPTY_CENTER_PLACEHOLDER: AquacultureCenter = {
  id: '',
  name: 'Sin Centro Asignado',
  location: '-',
  region: '-',
  coordinates: '-',
  isFreshwater: false,
  gridFormat: '2x7 Chocolate',
  modulesList: [],
  cageDimensions: '30x30m',
  whatsappRecipient: '',
  jefeCentro: '',
  structures: [],
  waterParams: {
    temperature: 0,
    dissolvedOxygen: 0,
    ph: 0,
    salinity: 0,
    currentSpeed: 0
  },
  cages: [],
  mooringLines: [],
  historicalOxygen: [],
  historicalCurrent: []
};
import { pb, mapPbCenterToApp, mapAppCenterToPb, mapPbReportToApp, mapAppReportToPb } from '../lib/pocketbase';
import {
  dispatchRealTimeWhatsAppAlert,
  isCriticalEvent
} from '../services/whatsappAlertService';

export interface ROVFinding {
  id: string;
  jaula: string;
  seccion: string;
  clasificacion: string;
  observacion: string;
  fotoUrl: string;
  fotoDespuesUrl?: string;
  fotosAdicionales?: string[];
  fechaReparacion?: string;
  observacionDespues?: string;
  profundidad: string;
  incluidoEnInforme?: boolean;
}

export interface ROVReport {
  id: string;
  fecha: string;
  nombre: string;
  jefeCentro: string;
  piloto: string;
  empresa: string;
  puerto: 'Abierto' | 'Cerrado';
  redes: string;
  centroId?: string;
  userEmail?: string;
  findings?: ROVFinding[];
  horaIngreso?: string;
  horaSalida?: string;
  jornada?: 'AM' | 'PM' | 'Completa';
  faenaRealizada?: string;
  notaTurnoEquipo?: string;
  observacionesFaena?: string;
  estadoHallazgo?: 'pendiente' | 'solucionado';
  fechaSolucion?: string;
  solucionadoPor?: string;
}

const initialRovReports: ROVReport[] = [];

export interface AppContextType {
  currentUser: AppUser | null;
  currentView: string;
  selectedCenter: AquacultureCenter;
  centers: AquacultureCenter[];
  activeAlerts: SystemAlert[];
  waRules: WhatsAppRule[];
  waNotifications: WhatsAppNotification[];
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (open: boolean) => void;
  rovReports: ROVReport[];
  addRovReport: (report: Omit<ROVReport, 'id'>) => void;
  updateRovReport: (id: string, updates: Partial<ROVReport>) => Promise<void> | void;
  resolveRovReportFinding: (reportId: string, solved: boolean) => void;
  updateCageFoulingAndWash: (
    centerId: string,
    cageId: string,
    updates: { foulingLevel?: FoulingGrade; wasWashed?: boolean; lastCleaned?: string; foulingPhotoUrl?: string }
  ) => void;
  updateCenterStructureFouling: (
    centerId: string,
    structureId: string,
    updates: Partial<CenterStructureItem>
  ) => void;
  toggleMooringLineInspection: (centerId: string, lineId: string, anomalyNote?: string) => void;
  updateCenterTemplateConfig: (
    centerId: string,
    config: {
      gridFormat?: CenterGridFormat;
      isFreshwater?: boolean;
      whatsappRecipient?: string;
      cageDimensions?: string;
      modulesList?: string[];
    }
  ) => void;
  login: (email: string, password: string) => Promise<boolean> | boolean;
  logout: () => Promise<void> | void;
  setCurrentView: (view: string) => void;
  setSelectedCenterById: (id: string) => void;
  acknowledgeAlert: (id: string) => void;
  addWaRule: (rule: Omit<WhatsAppRule, 'id'>) => void;
  toggleWaRule: (id: string) => void;
  deleteWaRule: (id: string) => void;
  triggerWaNotification: (message: string, recipient: string, sender?: 'user' | 'bot') => void;
  simulateTelemetryUpdate: () => void;
  registerUserAndCenter: (data: {
    nombre: string;
    email: string;
    passwordId: string;
    role: string;
    centerName: string;
    centerLocation: string;
    centerRegion: string;
    gridFormat?: CenterGridFormat;
    isFreshwater?: boolean;
    whatsappRecipient?: string;
  }) => Promise<boolean>;
  deleteCenter: (id: string) => void;
  aiSettings: { apiKey: string; model: string; temperature: number };
  setAiSettings: React.Dispatch<React.SetStateAction<{ apiKey: string; model: string; temperature: number }>>;
  whatsAppSettings: { apiStatus: 'online' | 'offline'; defaultRecipient: string; autoSend: boolean };
  setWhatsAppSettings: React.Dispatch<React.SetStateAction<{ apiStatus: 'online' | 'offline'; defaultRecipient: string; autoSend: boolean }>>;
  usersList: AppUser[];
  deleteUser: (email: string) => void;
  deleteRovReport: (id: string) => Promise<void> | void;
  changeUserPassword: (email: string, newPasswordId: string) => void;
  activities: any[];
  logActivity: (action: string, target: string) => void;
  activeTab: 'telemetry' | 'rov' | 'structures' | 'admin' | 'cliente';
  setActiveTab: React.Dispatch<React.SetStateAction<'telemetry' | 'rov' | 'structures' | 'admin' | 'cliente'>>;
  selectedCageId: string;
  setSelectedCageId: (id: string) => void;
  isPhoneModalOpen: boolean;
  setIsPhoneModalOpen: (open: boolean) => void;
  phoneModalMessage: string;
  openPhoneModal: (message: string) => void;
  isEmailModalOpen: boolean;
  setIsEmailModalOpen: (open: boolean) => void;
  emailModalData: {
    id: string;
    nombre: string;
    fecha: string;
    jefeCentro: string;
    piloto: string;
    empresa: string;
    puerto: string;
    redes: string;
    recipientEmail: string;
    centroId?: string;
    horaIngreso?: string;
    horaSalida?: string;
    jornada?: string;
    faenaRealizada?: string;
    notaTurnoEquipo?: string;
    observacionesFaena?: string;
    estadoHallazgo?: string;
    findings?: ROVFinding[];
  } | null;
  openEmailModal: (report: any, email: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const SUBVISION_STORAGE_VERSION = 'pb-v3-safe-cache';
if (typeof window !== 'undefined') {
  try {
    if (localStorage.getItem('subvision_storage_version') !== SUBVISION_STORAGE_VERSION) {
      Object.keys(localStorage).forEach(k => {
        if (k.startsWith('subvision_') && k !== 'subvision_current_user') {
          localStorage.removeItem(k);
        }
      });
      localStorage.setItem('subvision_storage_version', SUBVISION_STORAGE_VERSION);
    }
  } catch {}
}

/**
 * Escritura segura en localStorage: nunca lanza QuotaExceededError ni bota la app.
 * Si se alcanza la cuota del navegador, libera claves pesadas de caché de reportes y reintenta.
 */
function safeLocalStorageSet(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, value);
  } catch {
    try {
      Object.keys(localStorage).forEach(k => {
        if (k === 'subvision_rov_reports_cache' || k.startsWith('subvision_rov_reports_')) {
          localStorage.removeItem(k);
        }
      });
      localStorage.setItem(key, value);
    } catch {
      // Si aún excede cuota, omitir caché local (los datos siguen persistidos en PocketBase)
    }
  }
}

/**
 * Evita guardar imágenes pesadas en base64 dentro del caché localStorage (límite 5MB del navegador).
 * En memoria (React state) y en PocketBase se conservan intactas.
 */
function sanitizeReportsForCache(reports: ROVReport[]): ROVReport[] {
  return (reports || []).map(r => ({
    ...r,
    findings: Array.isArray(r.findings)
      ? r.findings.map(f => ({
          ...f,
          fotoUrl:
            typeof f.fotoUrl === 'string' && f.fotoUrl.startsWith('data:image/') && f.fotoUrl.length > 20000
              ? ''
              : f.fotoUrl
        }))
      : r.findings
  }));
}

function hydrateCentersWithDefaults(rawCenters: AquacultureCenter[]): AquacultureCenter[] {
  const safeInput = Array.isArray(rawCenters) ? rawCenters.filter(Boolean) : [];

  return safeInput.map(c => {
    const isFresh = Boolean(c.isFreshwater);
    const rawCages = Array.isArray(c.cages) ? c.cages : [];
    const rawMoorings = Array.isArray(c.mooringLines) ? c.mooringLines : [];
    const rawOxygen = Array.isArray(c.historicalOxygen) ? c.historicalOxygen : [];
    const rawCurrent = Array.isArray(c.historicalCurrent) ? c.historicalCurrent : [];

    return {
      ...c,
      waterParams: {
        temperature: Number(c.waterParams?.temperature ?? 0),
        dissolvedOxygen: Number(c.waterParams?.dissolvedOxygen ?? 0),
        ph: Number(c.waterParams?.ph ?? 0),
        salinity: Number(c.waterParams?.salinity ?? 0),
        currentSpeed: Number(c.waterParams?.currentSpeed ?? 0)
      },
      isFreshwater: isFresh,
      gridFormat: c.gridFormat || '2x7 Chocolate',
      modulesList: Array.isArray(c.modulesList) ? c.modulesList : [],
      cageDimensions: c.cageDimensions || '',
      whatsappRecipient: c.whatsappRecipient || '',
      structures: Array.isArray(c.structures) ? c.structures : [],
      mooringLines: rawMoorings,
      historicalOxygen: rawOxygen,
      historicalCurrent: rawCurrent,
      cages: rawCages.map(cage => {
        const rawNets = Array.isArray(cage.nets) ? cage.nets : [];
        const filteredNets = isFresh ? rawNets.filter(n => n.tipo !== 'Lobera') : rawNets;
        return {
          ...cage,
          name: cage.name || '',
          species: cage.species || '-',
          count: Number(cage.count ?? 0),
          avgWeightKg: Number(cage.avgWeightKg ?? 0),
          biomassTons: Number(cage.biomassTons ?? 0),
          netIntegrity: Number(cage.netIntegrity ?? 0),
          mooringTensionKn: Number(cage.mooringTensionKn ?? 0),
          lastCleaned: cage.lastCleaned || '',
          status: cage.status || 'optimal',
          foulingLevel: cage.foulingLevel || 'Limpio',
          wasWashed: Boolean(cage.wasWashed),
          foulingPhotoUrl: cage.foulingPhotoUrl || '',
          netsCount: filteredNets.length,
          nets: filteredNets
        };
      })
    };
  });
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => {
    const saved = localStorage.getItem('subvision_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    if (currentUser) {
      safeLocalStorageSet('subvision_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('subvision_current_user');
    }
  }, [currentUser]);

  const [currentView, setCurrentView] = useState<string>(() => {
    const saved = localStorage.getItem('subvision_current_view');
    return saved || 'dashboard';
  });

  useEffect(() => {
    safeLocalStorageSet('subvision_current_view', currentView);
  }, [currentView]);

  const [activeTab, setActiveTab] = useState<'telemetry' | 'rov' | 'structures' | 'admin' | 'cliente'>('rov');

  const [selectedCageId, setSelectedCageId] = useState<string>(() => {
    return localStorage.getItem('subvision_selected_cage_id') || 'h-101';
  });

  useEffect(() => {
    if (selectedCageId) {
      safeLocalStorageSet('subvision_selected_cage_id', selectedCageId);
    }
  }, [selectedCageId]);

  const [centers, setCenters] = useState<AquacultureCenter[]>(() => {
    const saved = localStorage.getItem('subvision_centers');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return hydrateCentersWithDefaults(parsed);
        }
      } catch {}
    }
    return [];
  });

  // Filter centers list strictly based on logged in user role and assigned center
  const filteredCenters = React.useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin' || currentUser.email === 'admin@servirov.cl') {
      return centers;
    }
    if (currentUser.centerId) {
      return centers.filter(c => c.id === currentUser.centerId);
    }
    if (currentUser.centerName) {
      return centers.filter(c => c.name.toLowerCase() === currentUser.centerName!.toLowerCase());
    }
    return centers;
  }, [centers, currentUser]);

  const [selectedCenter, setSelectedCenter] = useState<AquacultureCenter>(() => {
    const savedId = localStorage.getItem('subvision_selected_center_id');
    if (savedId) {
      const found = centers.find((c: any) => c.id === savedId);
      if (found) return found;
    }
    return centers[0] || EMPTY_CENTER_PLACEHOLDER;
  });

  useEffect(() => {
    if (filteredCenters.length > 0) {
      const isSelectedAllowed = filteredCenters.some(c => c.id === selectedCenter?.id);
      if (!isSelectedAllowed) {
        setSelectedCenter(filteredCenters[0]);
      }
    } else if (selectedCenter?.id !== '') {
      setSelectedCenter(EMPTY_CENTER_PLACEHOLDER);
    }
  }, [filteredCenters, selectedCenter?.id]);

  useEffect(() => {
    const updated = centers.find(c => c.id === selectedCenter?.id);
    if (updated && JSON.stringify(updated) !== JSON.stringify(selectedCenter)) {
      setSelectedCenter(updated);
    }
  }, [centers, selectedCenter]);

  const [activeAlerts, setActiveAlerts] = useState<SystemAlert[]>(() => {
    const saved = localStorage.getItem('subvision_active_alerts');
    return saved ? JSON.parse(saved) : [];
  });

  const [waRules, setWaRules] = useState<WhatsAppRule[]>(() => {
    const saved = localStorage.getItem('subvision_wa_rules');
    return saved ? JSON.parse(saved) : [];
  });

  const [waNotifications, setWaNotifications] = useState<WhatsAppNotification[]>([]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  const [aiSettings, setAiSettings] = useState(() => {
    const saved = localStorage.getItem('subvision_ai_settings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          apiKey: '',
          model: parsed.model || 'gemini-2.5-flash',
          temperature: parsed.temperature ?? 0.2
        };
      } catch {}
    }
    return {
      apiKey: '',
      model: 'gemini-2.5-flash',
      temperature: 0.2
    };
  });
  useEffect(() => {
    safeLocalStorageSet('subvision_ai_settings', JSON.stringify(aiSettings));
  }, [aiSettings]);

  const [whatsAppSettings, setWhatsAppSettings] = useState(() => {
    const saved = localStorage.getItem('subvision_whatsapp_settings');
    return saved ? JSON.parse(saved) : {
      apiStatus: 'online' as const,
      defaultRecipient: '+56 9 9629 9010 (Andrés Mansilla)',
      autoSend: true
    };
  });
  useEffect(() => {
    safeLocalStorageSet('subvision_whatsapp_settings', JSON.stringify(whatsAppSettings));
  }, [whatsAppSettings]);

  const [activities, setActivities] = useState<any[]>(() => {
    const saved = localStorage.getItem('subvision_operator_activities');
    return saved ? JSON.parse(saved) : [];
  });
  useEffect(() => {
    safeLocalStorageSet('subvision_operator_activities', JSON.stringify(activities.slice(0, 100)));
  }, [activities]);

  const persistToServerDb = async (payload: Record<string, any>): Promise<boolean> => {
    try {
      const resp = await fetch('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      return resp.ok;
    } catch (err) {
      console.warn('[SUBVISION DB] No se pudo sincronizar con /api/db:', err);
      return false;
    }
  };

  const logActivity = async (action: string, target: string, emailOverride?: string) => {
    const email = emailOverride || currentUser?.email || 'sistema@servirov.cl';
    const newActivity = {
      user_email: email,
      action,
      target,
      timestamp: new Date().toLocaleString()
    };

    setActivities(prev => [newActivity, ...prev]);
    const syncedViaApi = await fetch('/api/db', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'log_activity', activity: newActivity })
    }).then(r => r.ok).catch(() => false);

    if (!syncedViaApi) {
      try {
        await pb.collection('operator_activities').create({
          user_email: email,
          action,
          target,
          timestamp: newActivity.timestamp
        });
      } catch (err: any) {
        console.warn('Could not save activity to PocketBase:', err?.message || err);
      }
    }
  };

  const _saveCenterToPocketBase = async (center: AquacultureCenter) => {
    try {
      const payload = mapAppCenterToPb(center);
      try {
        await pb.collection('aquaculture_centers').update(center.id, payload);
      } catch {
        await pb.collection('aquaculture_centers').create({ id: center.id, ...payload });
      }
    } catch (e) {
      console.warn(`Error saving center ${center.id} to PocketBase:`, e);
    }
  };

  const loadCenters = async () => {
    // 1. Consultar Base de Datos Real del Servidor (/api/db -> PocketBase)
    try {
      const srvResp = await fetch('/api/db');
      if (srvResp.ok) {
        const srvDb = await srvResp.json();
        if (Array.isArray(srvDb.users)) {
          setUsersList(srvDb.users);
          safeLocalStorageSet('subvision_users_list', JSON.stringify(srvDb.users));
        }
        if (Array.isArray(srvDb.centers)) {
          const hydrated = hydrateCentersWithDefaults(srvDb.centers);
          setCenters(hydrated);
          safeLocalStorageSet('subvision_centers', JSON.stringify(hydrated));
          return;
        }
      }
    } catch {}

    // 2. Consultar PocketBase directamente si está activo
    try {
      const pbCenters = await pb.collection('aquaculture_centers').getFullList({ sort: 'name' });
      const mappedCenters: AquacultureCenter[] = (pbCenters || []).map(mapPbCenterToApp);
      const hydrated = hydrateCentersWithDefaults(mappedCenters);
      setCenters(hydrated);
      safeLocalStorageSet('subvision_centers', JSON.stringify(hydrated));
      return;
    } catch (e) {
      console.warn('Could not load centers from PocketBase, using local storage:', e);
    }

    const saved = localStorage.getItem('subvision_centers');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const hydrated = hydrateCentersWithDefaults(parsed);
        setCenters(hydrated);
      } catch {
        setCenters([]);
      }
    } else {
      setCenters([]);
    }
  };

  const _saveReportToPocketBase = async (report: ROVReport) => {
    try {
      const payload = mapAppReportToPb(report);
      try {
        await pb.collection('rov_reports').update(report.id, payload);
      } catch {
        await pb.collection('rov_reports').create({ id: report.id, ...payload });
      }
    } catch (err) {
      console.warn('Failed to upsert report to PocketBase:', err);
    }
  };

  const mergeReportsWithDefaults = (list: any[]): ROVReport[] => {
    const safeList = Array.isArray(list) ? list.filter(Boolean) : [];
    return safeList.map((r: any, idx: number) => ({
      ...r,
      id: r.id || `r-recovered-${idx}`,
      fecha: String(r.fecha || new Date().toISOString().substring(0, 10)),
      nombre: String(r.nombre || 'INFORME DIARIO ROV'),
      jefeCentro: String(r.jefeCentro || r.jefe_centro || ''),
      piloto: String(r.piloto || ''),
      empresa: String(r.empresa || 'SERVIROV'),
      puerto: r.puerto === 'Cerrado' ? 'Cerrado' : 'Abierto',
      redes: String(r.redes || 'RED PECERA'),
      findings: Array.isArray(r.findings) ? r.findings : [],
      estadoHallazgo: r.estadoHallazgo || 'pendiente'
    }));
  };

  const loadUserReports = async (email: string) => {
    // 1. Consultar Base de Datos Real del Servidor (/api/db -> PocketBase)
    try {
      const srvResp = await fetch('/api/db');
      if (srvResp.ok) {
        const srvDb = await srvResp.json();
        if (Array.isArray(srvDb.reports)) {
          const merged = mergeReportsWithDefaults(srvDb.reports);
          setRovReports(merged);
          const safeJson = JSON.stringify(sanitizeReportsForCache(merged));
          safeLocalStorageSet(`subvision_rov_reports_${email}`, safeJson);
          safeLocalStorageSet('subvision_rov_reports_cache', safeJson);
          return;
        }
      }
    } catch {}

    // 2. Consultar PocketBase directamente si está activo
    try {
      const dbReports = await pb.collection('rov_reports').getFullList({ sort: '-fecha,-created' });
      const mappedReports: ROVReport[] = (dbReports || []).map(mapPbReportToApp);
      const merged = mergeReportsWithDefaults(mappedReports);
      setRovReports(merged);
      const safeJson = JSON.stringify(sanitizeReportsForCache(merged));
      safeLocalStorageSet(`subvision_rov_reports_${email}`, safeJson);
      safeLocalStorageSet('subvision_rov_reports_cache', safeJson);
      return;
    } catch (dbErr) {
      console.warn('Failed to fetch reports from PocketBase, falling back to local storage:', dbErr);
    }

    const saved = localStorage.getItem(`subvision_rov_reports_${email}`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const merged = mergeReportsWithDefaults(parsed);
        setRovReports(merged);
      } catch {
        setRovReports([]);
      }
    } else {
      setRovReports([]);
    }
  };

  const [rovReports, setRovReports] = useState<ROVReport[]>(() => {
    const savedUser = localStorage.getItem('subvision_current_user');
    if (!savedUser) return [];
    try {
      const user = JSON.parse(savedUser);
      const saved = localStorage.getItem(`subvision_rov_reports_${user.email}`);
      if (saved) {
        return mergeReportsWithDefaults(JSON.parse(saved));
      }
      return [];
    } catch {
      return [];
    }
  });

  // Sincronización en tiempo real con el Visor 3D (/visor.html) y Base de Datos (/api/db)
  useEffect(() => {
    const syncFromStorage = async () => {
      if (!currentUser) return;
      try {
        let candidateList: any[] | null = null;
        try {
          const srvResp = await fetch('/api/db');
          if (srvResp.ok) {
            const srvDb = await srvResp.json();
            if (Array.isArray(srvDb.reports) && srvDb.reports.length > 0) {
              candidateList = srvDb.reports;
            }
          }
        } catch {}

        if (!candidateList) {
          const raw = localStorage.getItem(`subvision_rov_reports_${currentUser.email}`) || localStorage.getItem('subvision_rov_reports_cache');
          if (raw) candidateList = JSON.parse(raw);
        }

        if (Array.isArray(candidateList) && candidateList.length > 0) {
          const merged = mergeReportsWithDefaults(candidateList);
          setRovReports(prev => {
            if (JSON.stringify(prev) !== JSON.stringify(merged)) {
              const newest = merged[0];
              if (newest && !prev.some(p => p.id === newest.id) && isCriticalEvent(newest)) {
                const centerObj = centers.find(c => c.id === newest.centroId) || selectedCenter;
                const recipientPhone = centerObj.whatsappRecipient || whatsAppSettings.defaultRecipient;
                if (whatsAppSettings.apiStatus === 'online' && whatsAppSettings.autoSend) {
                  dispatchRealTimeWhatsAppAlert(
                    {
                      reportId: newest.id,
                      centerId: centerObj.id,
                      centerName: centerObj.name,
                      cageOrModule: newest.findings?.[0]?.jaula ? `Jaula ${newest.findings[0].jaula}` : 'Estructura Submarina',
                      section: newest.findings?.[0]?.seccion || 'Red / Fondeo',
                      severity: 'CRÍTICO',
                      classification: newest.findings?.[0]?.clasificacion || newest.nombre,
                      description: newest.findings?.[0]?.observacion || newest.redes,
                      pilotName: newest.piloto,
                      depth: newest.findings?.[0]?.profundidad || '15 metros',
                      timestamp: `${newest.fecha} ${new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}`,
                      recipientPhone
                    },
                    {
                      onMirrorNotification: (msg, rec) => triggerWaNotification(msg, rec, 'bot')
                    }
                  );
                }
              }
              return merged;
            }
            return prev;
          });
        }
      } catch {}
    };

    window.addEventListener('storage', syncFromStorage);
    window.addEventListener('focus', syncFromStorage);
    return () => {
      window.removeEventListener('storage', syncFromStorage);
      window.removeEventListener('focus', syncFromStorage);
    };
  }, [currentUser, centers, selectedCenter, whatsAppSettings]);

  const loadActivities = async () => {
    try {
      const srvResp = await fetch('/api/db');
      if (srvResp.ok) {
        const srvDb = await srvResp.json();
        if (Array.isArray(srvDb.activities)) {
          setActivities(srvDb.activities);
          return;
        }
      }
    } catch {}

    try {
      const data = await pb.collection('operator_activities').getFullList({ sort: '-created' });
      if (data && data.length > 0) {
        const mapped = data.map((act: any) => ({
          user_email: act.user_email,
          action: act.action,
          target: act.target,
          timestamp: act.timestamp || (act.created ? new Date(act.created).toLocaleString() : new Date().toLocaleString())
        }));
        setActivities(mapped);
      }
    } catch (e) {
      console.warn('Could not load activities from PocketBase:', e);
    }
  };

  useEffect(() => {
    loadCenters();
    const savedUser = localStorage.getItem('subvision_current_user');
    if (savedUser) {
      try {
        const user = JSON.parse(savedUser);
        loadUserReports(user.email);
        loadActivities();
      } catch (e) {
        console.error("Error parsing current user on mount:", e);
      }
    } else {
      loadActivities();
    }
  }, []);

  const [usersList, setUsersList] = useState<AppUser[]>(() => {
    const saved = localStorage.getItem('subvision_users_list');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {
        console.error("Error parsing usersList from localStorage:", e);
      }
    }
    return [];
  });

  useEffect(() => {
    safeLocalStorageSet('subvision_centers', JSON.stringify(centers));
  }, [centers]);

  useEffect(() => {
    if (selectedCenter?.id) {
      safeLocalStorageSet('subvision_selected_center_id', selectedCenter.id);
    }
  }, [selectedCenter]);

  useEffect(() => {
    safeLocalStorageSet('subvision_active_alerts', JSON.stringify(activeAlerts));
  }, [activeAlerts]);

  useEffect(() => {
    safeLocalStorageSet('subvision_wa_rules', JSON.stringify(waRules));
  }, [waRules]);

  useEffect(() => {
    if (currentUser) {
      const safeJson = JSON.stringify(sanitizeReportsForCache(rovReports));
      safeLocalStorageSet(`subvision_rov_reports_${currentUser.email}`, safeJson);
      safeLocalStorageSet('subvision_rov_reports_cache', safeJson);
    }
  }, [rovReports, currentUser]);

  useEffect(() => {
    safeLocalStorageSet('subvision_users_list', JSON.stringify(usersList));
  }, [usersList]);

  const triggerWaNotification = (message: string, recipient: string, sender: 'user' | 'bot' = 'bot') => {
    const newNotification: WhatsAppNotification = {
      id: `notification-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      timestamp: new Date().toLocaleTimeString(),
      recipient,
      message,
      status: 'sent',
      sender
    };
    setWaNotifications(prev => [newNotification, ...prev]);

    setTimeout(() => {
      setWaNotifications(prev => prev.map(n => 
        n.id === newNotification.id ? { ...n, status: 'delivered' } : n
      ));
    }, 1500);

    setTimeout(() => {
      setWaNotifications(prev => prev.map(n => 
        n.id === newNotification.id ? { ...n, status: 'read' } : n
      ));
    }, 3000);
  };

  const addRovReport = async (report: Omit<ROVReport, 'id'>) => {
    const targetCenterId = report.centroId || selectedCenter.id;
    const centerObj = centers.find(c => c.id === targetCenterId) || selectedCenter;

    const newReport: ROVReport = {
      ...report,
      id: `r-${Date.now()}`,
      centroId: targetCenterId,
      userEmail: currentUser?.email,
      estadoHallazgo: report.estadoHallazgo || 'pendiente'
    };
    
    setRovReports(prev => [newReport, ...prev]);
    const persisted = await persistToServerDb({ action: 'upsert_report', report: newReport });
    if (!persisted) {
      await _saveReportToPocketBase(newReport);
    }

    if (currentUser) {
      const saved = localStorage.getItem(`subvision_rov_reports_${currentUser.email}`);
      const list = saved ? JSON.parse(saved) : [];
      safeLocalStorageSet(`subvision_rov_reports_${currentUser.email}`, JSON.stringify(sanitizeReportsForCache([newReport, ...list])));
    }

    // Disparo automático en tiempo real a WhatsApp si el informe contiene fisura, rotura, cruce de línea o emergencia
    if (isCriticalEvent(newReport) && whatsAppSettings.apiStatus === 'online' && whatsAppSettings.autoSend) {
      const cageMatch = `${newReport.nombre} ${newReport.redes}`.match(/\b(1|2|3|4)\d{2}\b/);
      const cageLabel = newReport.findings?.[0]?.jaula
        ? `Jaula ${newReport.findings[0].jaula}`
        : cageMatch
          ? `Jaula ${cageMatch[0]}`
          : 'Módulo / Fondeo';

      const recipientPhone = centerObj.whatsappRecipient || whatsAppSettings.defaultRecipient;

      dispatchRealTimeWhatsAppAlert(
        {
          reportId: newReport.id,
          centerId: centerObj.id,
          centerName: centerObj.name,
          cageOrModule: cageLabel,
          section: newReport.findings?.[0]?.seccion || (centerObj.isFreshwater ? 'Red Pecera (Agua Dulce)' : 'Red / Fondeo'),
          severity: newReport.puerto === 'Cerrado' ? 'EMERGENCIA' : 'CRÍTICO',
          classification: newReport.findings?.[0]?.clasificacion || newReport.nombre,
          description: newReport.observacionesFaena || newReport.redes,
          pilotName: newReport.piloto,
          depth: newReport.findings?.[0]?.profundidad || '15 metros',
          timestamp: `${newReport.fecha} (${newReport.horaIngreso || '08:00'} - ${newReport.horaSalida || '18:00'})`,
          recipientPhone
        },
        {
          onMirrorNotification: (msg, rec) => triggerWaNotification(msg, rec, 'bot')
        }
      );
    }

    await logActivity("Creación de Informe", report.nombre);
  };

  /**
   * Sistema de Recordatorio del 3er Día: Permite al piloto marcar "¿Este hallazgo fue solucionado? Sí / No"
   */
  const resolveRovReportFinding = (reportId: string, solved: boolean) => {
    const todayStr = new Date().toISOString().substring(0, 10);
    setRovReports(prev =>
      prev.map(r => {
        if (r.id !== reportId) return r;
        const updatedReport: ROVReport = {
          ...r,
          estadoHallazgo: solved ? 'solucionado' : 'pendiente',
          fechaSolucion: solved ? todayStr : undefined,
          solucionadoPor: solved ? (currentUser?.name || 'Piloto ROV') : undefined,
          puerto: solved ? 'Abierto' : r.puerto
        };
        persistToServerDb({ action: 'upsert_report', report: updatedReport });
        return updatedReport;
      })
    );
    logActivity(
      solved ? 'Levantamiento / Cierre de Hallazgo' : 'Mantenimiento de Hallazgo Pendiente',
      `Informe ID: ${reportId}`
    );
  };

  /**
   * Control Semanal de Grado de Suciedad (Biofouling) y Registro de Fecha de Lavado por Jaula/Módulo
   */
  const updateCageFoulingAndWash = (
    centerId: string,
    cageId: string,
    updates: { foulingLevel?: FoulingGrade; wasWashed?: boolean; lastCleaned?: string; foulingPhotoUrl?: string }
  ) => {
    setCenters(prev =>
      prev.map(c => {
        if (c.id !== centerId) return c;
        const updatedCenter: AquacultureCenter = {
          ...c,
          cages: c.cages.map(cg => {
            if (cg.id !== cageId) return cg;
            const nextFouling = updates.foulingLevel ?? cg.foulingLevel ?? 'Limpio';
            const nextWashed = updates.wasWashed ?? cg.wasWashed ?? false;
            const nextCleaned = updates.lastCleaned ?? (updates.wasWashed ? new Date().toISOString().substring(0, 10) : cg.lastCleaned);
            return {
              ...cg,
              foulingLevel: nextFouling,
              wasWashed: nextWashed,
              lastCleaned: nextCleaned,
              foulingPhotoUrl: updates.foulingPhotoUrl || cg.foulingPhotoUrl,
              reportSummary: cg.reportSummary
                ? {
                    ...cg.reportSummary,
                    nivelBiofouling: `${nextFouling} (${nextWashed ? `Lavada el ${nextCleaned}` : 'Pendiente lavado'})`
                  }
                : undefined
            };
          })
        };
        persistToServerDb({ action: 'upsert_center', center: updatedCenter });
        return updatedCenter;
      })
    );
    logActivity('Actualización Grado de Suciedad / Lavado', `Centro: ${centerId} • Módulo: ${cageId}`);
  };

  /**
   * Control de Grado de Suciedad y Lavado en las 5 Estructuras del Centro (Módulos, Pontón, OXXO, Ensilaje, Materiales)
   */
  const updateCenterStructureFouling = (
    centerId: string,
    structureId: string,
    updates: Partial<CenterStructureItem>
  ) => {
    setCenters(prev =>
      prev.map(c => {
        if (c.id !== centerId) return c;
        const currentStructs = c.structures || defaultCenterStructures(c.id);
        const updatedCenter: AquacultureCenter = {
          ...c,
          structures: currentStructs.map(s => (s.id === structureId ? { ...s, ...updates } : s))
        };
        persistToServerDb({ action: 'upsert_center', center: updatedCenter });
        return updatedCenter;
      })
    );
    logActivity('Inspección Estructura de Centro', `Estructura: ${structureId}`);
  };

  /**
   * Marcado de Líneas de Fondeo Inspeccionadas en el Día (requerimiento de Fondeo Audio 1 [03:18 - 04:35])
   */
  const toggleMooringLineInspection = (centerId: string, lineId: string, anomalyNote?: string) => {
    const todayStr = new Date().toISOString().substring(0, 10);
    setCenters(prev =>
      prev.map(c => {
        if (c.id !== centerId) return c;
        const updatedCenter: AquacultureCenter = {
          ...c,
          mooringLines: c.mooringLines.map(line => {
            if (line.id !== lineId) return line;
            const nextInspected = anomalyNote !== undefined ? true : !line.inspectedToday;
            return {
              ...line,
              inspectedToday: nextInspected,
              lastInspectedDate: nextInspected ? todayStr : line.lastInspectedDate,
              anomalyNote: anomalyNote !== undefined ? anomalyNote : line.anomalyNote
            };
          })
        };
        persistToServerDb({ action: 'upsert_center', center: updatedCenter });
        return updatedCenter;
      })
    );
    logActivity('Inspección Línea de Fondeo', `Línea: ${lineId} (${centerId})`);
  };

  /**
   * Configurador de Plantilla Estructural del Centro (Formato 2x7/2x8/2x10 Chocolate vs 1x8 Tren, Agua Dulce vs Marítimo, WhatsApp Jefe Centro)
   */
  const updateCenterTemplateConfig = (
    centerId: string,
    config: {
      gridFormat?: CenterGridFormat;
      isFreshwater?: boolean;
      whatsappRecipient?: string;
      cageDimensions?: string;
      modulesList?: string[];
    }
  ) => {
    setCenters(prev =>
      prev.map(c => {
        if (c.id !== centerId) return c;
        const nextFresh = config.isFreshwater ?? c.isFreshwater ?? false;
        const nextDim = config.cageDimensions || c.cageDimensions || (nextFresh ? '15x15m' : '30x30m');
        const updatedCenter: AquacultureCenter = {
          ...c,
          gridFormat: config.gridFormat || c.gridFormat,
          isFreshwater: nextFresh,
          whatsappRecipient: config.whatsappRecipient ?? c.whatsappRecipient,
          cageDimensions: nextDim,
          modulesList: config.modulesList || c.modulesList,
          cages: c.cages.map(cg => {
            const currentNets = cg.nets || [];
            const updatedNets = nextFresh
              ? currentNets.filter(n => n.tipo !== 'Lobera')
              : currentNets.some(n => n.tipo === 'Lobera')
                ? currentNets
                : [
                    ...currentNets,
                    { nombre: 'Red Lobera HDPE 80mm', tipo: 'Lobera' as const, ojoMallaMm: 80, profundidadMts: 24, estado: 'Óptimo' as const }
                  ];
            return {
              ...cg,
              dimensions: nextDim,
              nets: updatedNets,
              netsCount: updatedNets.length
            };
          })
        };
        persistToServerDb({ action: 'upsert_center', center: updatedCenter });
        return updatedCenter;
      })
    );
    logActivity('Actualización Plantilla Estructural Centro', `Centro: ${centerId}`);
  };

  useEffect(() => {
    const liveCenter = centers.find(c => c.id === selectedCenter.id);
    if (liveCenter) {
      setSelectedCenter(liveCenter);
    }
  }, [centers, selectedCenter.id]);

  // Trigger WhatsApp alerts when telemetry rules are breached
  useEffect(() => {
    if (!currentUser) return;
    
    waRules.forEach(rule => {
      if (!rule.active || rule.centerId !== selectedCenter.id) return;
      
      let breached = false;
      let val = 0;
      let alertMsg = '';
      
      if (rule.parameter === 'integrity') {
        const lowestIntegrityCage = [...selectedCenter.cages].sort((a, b) => a.netIntegrity - b.netIntegrity)[0];
        if (!lowestIntegrityCage) return;
        val = lowestIntegrityCage.netIntegrity;
        if (rule.condition === 'less_than' && val < rule.threshold) {
          breached = true;
          alertMsg = `⚠️ ALERTA SUBVISION - INTEGRIDAD DE MALLA CRÍTICA en ${lowestIntegrityCage.name} (${selectedCenter.name}): ${val}% (Límite: ${rule.threshold}%)`;
        }
      } else if (rule.parameter === 'mooring') {
        const highestTensionLine = [...selectedCenter.mooringLines].sort((a, b) => b.tensionKn - a.tensionKn)[0];
        if (!highestTensionLine) return;
        val = highestTensionLine.tensionKn;
        if (rule.condition === 'greater_than' && val > rule.threshold) {
          breached = true;
          alertMsg = `⚠️ ALERTA SUBVISION - SOBRETENSIÓN FONDEO en ${highestTensionLine.code} (${selectedCenter.name}): ${val} kN (Límite: ${rule.threshold} kN)`;
        }
      } else if (rule.parameter === 'oxygen') {
        val = selectedCenter.waterParams.dissolvedOxygen;
        if (rule.condition === 'less_than' && val < rule.threshold) {
          breached = true;
          alertMsg = `⚠️ ALERTA SUBVISION - OXÍGENO DISUELTO BAJO en ${selectedCenter.name}: ${val} mg/L (Umbral: ${rule.threshold} mg/L)`;
        }
      } else if (rule.parameter === 'current') {
        val = selectedCenter.waterParams.currentSpeed;
        if (rule.condition === 'greater_than' && val > rule.threshold) {
          breached = true;
          alertMsg = `⚠️ ALERTA SUBVISION - CORRIENTES ALTAS en ${selectedCenter.name}: ${val} nudos (Umbral: ${rule.threshold} nudos)`;
        }
      }

      if (breached) {
        const alreadySent = waNotifications.some(n => n.message === alertMsg);
        if (!alreadySent && whatsAppSettings.apiStatus === 'online' && whatsAppSettings.autoSend) {
          triggerWaNotification(alertMsg, rule.recipient);
        }
      }
    });
  }, [selectedCenter, waRules, currentUser, whatsAppSettings]);

  const login = async (email: string, password: string): Promise<boolean> => {
    const applyLoggedInUser = async (userObj: AppUser) => {
      setUsersList(prev => (prev.some(u => u.email === userObj.email) ? prev : [...prev, userObj]));
      setCurrentUser(userObj);
      await loadCenters();
      await loadUserReports(userObj.email);
      await loadActivities();
      await logActivity("Inicio de Sesión", `Ingreso a la plataforma (${userObj.role})`, userObj.email);
      if (userObj.role === 'Cliente') setActiveTab('cliente');
      else if (userObj.role === 'admin') setActiveTab('admin');
      else setActiveTab('rov');
      setCurrentView('dashboard');
    };

    try {
      const authData = await pb.collection('users').authWithPassword(email, password);
      if (authData?.record) {
        const rec: any = authData.record;
        const isUserAdmin = rec.role === 'admin';
        const isUserCliente = rec.role === 'Cliente';
        const userObj: AppUser = {
          email: rec.email || email,
          name: rec.nombre || rec.name || email,
          role: isUserAdmin ? 'admin' : isUserCliente ? 'Cliente' : (rec.cargo || rec.role || 'Piloto ROV'),
          avatar: rec.avatar_initials || (rec.nombre || rec.name || email).substring(0, 2).toUpperCase(),
          company: rec.company || (isUserCliente ? 'Cliente' : 'SERVIROV'),
          centerId: rec.center_id || '',
          centerName: rec.center_name || ''
        };
        await applyLoggedInUser(userObj);
        return true;
      }
    } catch (e) {
      console.warn("PocketBase direct login fallback to /api/db:", e);
    }

    try {
      const apiResp = await fetch('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'auth_user', email, password })
      });
      if (apiResp.ok) {
        const apiData = await apiResp.json();
        if (apiData?.user) {
          await applyLoggedInUser(apiData.user);
          return true;
        }
      }
    } catch {}

    const found = usersList.find(u => u.email === email && u.password === password);
    if (found) {
      await applyLoggedInUser(found);
      return true;
    }
    return false;
  };

  const registerUserAndCenter = async (data: {
    nombre: string;
    email: string;
    passwordId: string;
    role: string;
    centerName: string;
    centerLocation: string;
    centerRegion: string;
    gridFormat?: CenterGridFormat;
    isFreshwater?: boolean;
    whatsappRecipient?: string;
  }): Promise<boolean> => {
    const centerId = `centro-${data.centerName.toLowerCase().replace(/\s+/g, '-')}`;
    const avatarInitials = data.nombre.substring(0, 2).toUpperCase();
    const company = data.role === 'Cliente' ? 'Cliente' : 'SERVIROV';

    let createdInPb = false;
    try {
      await pb.collection('users').create({
        email: data.email,
        emailVisibility: true,
        verified: true,
        password: data.passwordId,
        passwordConfirm: data.passwordId,
        name: data.nombre,
        nombre: data.nombre,
        cargo: data.role,
        role: data.role,
        company,
        avatar_initials: avatarInitials,
        center_id: centerId,
        center_name: data.centerName,
        center_location: data.centerLocation,
        center_region: data.centerRegion
      });
      await pb.collection('users').authWithPassword(data.email, data.passwordId);
      createdInPb = true;
    } catch (e: any) {
      console.warn("PocketBase direct signup fallback to /api/db:", e);
    }

    if (!createdInPb) {
      await persistToServerDb({
        action: 'register_user',
        user: {
          email: data.email,
          password: data.passwordId,
          name: data.nombre,
          nombre: data.nombre,
          cargo: data.role,
          role: data.role,
          company,
          avatar_initials: avatarInitials,
          center_id: centerId,
          center_name: data.centerName,
          center_location: data.centerLocation,
          center_region: data.centerRegion
        }
      });
    }

    const newUser: AppUser = {
      name: data.nombre,
      email: data.email,
      password: data.passwordId,
      role: data.role,
      avatar: avatarInitials,
      company,
      centerId,
      centerName: data.centerName
    };

    setUsersList(prev => [...prev, newUser]);
    const isFresh = Boolean(data.isFreshwater);
    const chosenFormat = data.gridFormat || '2x7 Chocolate';
    const dim = isFresh ? '15x15m' : '30x30m';

    const buildCageNets = () =>
      isFresh
        ? [{ nombre: `Malla Pecera Agua Dulce ${dim} (Sin Lobera)`, tipo: 'Pecera' as const, ojoMallaMm: 16, profundidadMts: 15, estado: 'Óptimo' as const }]
        : [
            { nombre: 'Malla Pecera Nylon 25mm', tipo: 'Pecera' as const, ojoMallaMm: 25, profundidadMts: 20, estado: 'Óptimo' as const },
            { nombre: 'Red Lobera HDPE 80mm', tipo: 'Lobera' as const, ojoMallaMm: 80, profundidadMts: 25, estado: 'Óptimo' as const }
          ];

    const newCenter: AquacultureCenter = {
      id: centerId,
      name: data.centerName,
      location: data.centerLocation,
      region: data.centerRegion,
      coordinates: '41°48\'12" S, 73°30\'45" W',
      isFreshwater: isFresh,
      gridFormat: chosenFormat,
      modulesList: ['Módulo 100', 'Módulo 200'],
      cageDimensions: dim,
      whatsappRecipient: data.whatsappRecipient || `+56 9 9629 9010 (${data.nombre})`,
      jefeCentro: data.nombre,
      structures: defaultCenterStructures(centerId),
      waterParams: {
        temperature: 11.2,
        dissolvedOxygen: 8.5,
        ph: 7.9,
        salinity: isFresh ? 0.2 : 31.8,
        currentSpeed: isFresh ? 0.5 : 1.1
      },
      cages: [
        {
          id: `${centerId}-101`,
          name: 'Módulo 101',
          moduleGroup: 'Módulo 100',
          dimensions: dim,
          species: 'Salmón del Atlántico',
          count: 45000,
          avgWeightKg: 3.5,
          biomassTons: 157.5,
          netIntegrity: 98.5,
          mooringTensionKn: 45.2,
          lastCleaned: new Date().toISOString().substring(0, 10),
          status: 'optimal',
          foulingLevel: 'Limpio',
          wasWashed: true,
          nets: buildCageNets(),
          netsCount: isFresh ? 1 : 2
        },
        {
          id: `${centerId}-102`,
          name: 'Módulo 102',
          moduleGroup: 'Módulo 100',
          dimensions: dim,
          species: 'Salmón del Atlántico',
          count: 46200,
          avgWeightKg: 3.4,
          biomassTons: 157.08,
          netIntegrity: 96.0,
          mooringTensionKn: 48.1,
          lastCleaned: new Date().toISOString().substring(0, 10),
          status: 'optimal',
          foulingLevel: 'Leve',
          wasWashed: true,
          nets: buildCageNets(),
          netsCount: isFresh ? 1 : 2
        },
        {
          id: `${centerId}-201`,
          name: 'Módulo 201',
          moduleGroup: 'Módulo 200',
          dimensions: dim,
          species: 'Salmón del Atlántico',
          count: 48000,
          avgWeightKg: 3.6,
          biomassTons: 172.8,
          netIntegrity: 88.2,
          mooringTensionKn: 95.5,
          lastCleaned: '2026-06-20',
          status: 'warning',
          foulingLevel: 'Moderado',
          wasWashed: false,
          nets: buildCageNets(),
          netsCount: isFresh ? 1 : 2
        }
      ],
      mooringLines: [
        { id: `${centerId}-m1`, code: 'Línea A1', tensionKn: 85.4, limitKn: 180.0, angle: 45, status: 'optimal', inspectedToday: true, lastInspectedDate: new Date().toISOString().substring(0, 10) },
        { id: `${centerId}-m2`, code: 'Línea A2', tensionKn: 92.1, limitKn: 180.0, angle: 135, status: 'optimal', inspectedToday: true, lastInspectedDate: new Date().toISOString().substring(0, 10) },
        { id: `${centerId}-m3`, code: 'Línea B1', tensionKn: 145.5, limitKn: 180.0, angle: 225, status: 'warning', inspectedToday: false },
        { id: `${centerId}-m4`, code: 'Línea B2', tensionKn: 78.3, limitKn: 180.0, angle: 315, status: 'optimal', inspectedToday: false }
      ],
      historicalOxygen: [
        { time: '08:00', value: 8.4 },
        { time: '10:00', value: 8.2 },
        { time: '12:00', value: 8.5 },
        { time: '14:00', value: 8.0 },
        { time: '16:00', value: 8.1 },
        { time: '18:00', value: 8.3 },
        { time: '20:00', value: 8.5 }
      ],
      historicalCurrent: [
        { time: '08:00', value: 0.9 },
        { time: '10:00', value: 1.1 },
        { time: '12:00', value: 1.4 },
        { time: '14:00', value: 1.6 },
        { time: '16:00', value: 1.3 },
        { time: '18:00', value: 1.0 },
        { time: '20:00', value: 0.8 }
      ]
    };

    setCenters(prev => [...prev, newCenter]);
    setCurrentUser(newUser);
    setSelectedCenter(newCenter);
    persistToServerDb({ action: 'upsert_center', center: newCenter });
    
    const newCenterReports: ROVReport[] = [
      {
        id: `r-${centerId}-1`,
        fecha: new Date().toISOString().substring(0, 10),
        nombre: `INSPECCIÓN ESTRUCTURAL INICIAL (${chosenFormat})`,
        jefeCentro: data.nombre,
        piloto: 'Nelson Barriga (Piloto ROV)',
        empresa: 'SERVIROV',
        puerto: 'Abierto',
        redes: isFresh ? 'RED PECERA (Agua Dulce - Sin Lobera: Estado inicial óptimo)' : 'RED PECERA; RED LOBERA (Estado inicial verificado óptimo)',
        centroId: centerId,
        userEmail: newUser.email,
        horaIngreso: '08:00',
        horaSalida: '17:30',
        jornada: 'Completa',
        estadoHallazgo: 'solucionado'
      }
    ];
    persistToServerDb({ action: 'upsert_report', report: newCenterReports[0] });
    const mergedWithNew = [...newCenterReports, ...rovReports];
    setRovReports(mergedWithNew);
    safeLocalStorageSet(`subvision_rov_reports_${newUser.email}`, JSON.stringify(sanitizeReportsForCache(mergedWithNew)));

    setCurrentView('dashboard');
    return true;
  };

  const logout = async () => {
    if (currentUser) {
      await logActivity("Cierre de Sesión", "Salida de la plataforma", currentUser.email);
    }
    try {
      pb.authStore.clear();
    } catch (e) {
      console.error("PocketBase signout error:", e);
    }
    setCurrentUser(null);
    setRovReports([]);
    setCurrentView('dashboard');
    setWaNotifications([]);
  };

  const setSelectedCenterById = (id: string) => {
    const found = centers.find(c => c.id === id);
    if (found) {
      setSelectedCenter(found);
    }
  };

  const acknowledgeAlert = (id: string) => {
    setActiveAlerts(prev => prev.map(alert => 
      alert.id === id ? { ...alert, acknowledged: true } : alert
    ));
  };

  const addWaRule = (rule: Omit<WhatsAppRule, 'id'>) => {
    const newRule: WhatsAppRule = {
      ...rule,
      id: `rule-${Date.now()}`
    };
    setWaRules(prev => [...prev, newRule]);
  };

  const toggleWaRule = (id: string) => {
    setWaRules(prev => prev.map(rule => 
      rule.id === id ? { ...rule, active: !rule.active } : rule
    ));
  };

  const deleteWaRule = (id: string) => {
    setWaRules(prev => prev.filter(rule => rule.id !== id));
  };

  const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);
  const [phoneModalMessage, setPhoneModalMessage] = useState('');
  
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [emailModalData, setEmailModalData] = useState<AppContextType['emailModalData']>(null);

  const openPhoneModal = (message: string) => {
    setPhoneModalMessage(message);
    setIsPhoneModalOpen(true);
  };

  const openEmailModal = (report: any, email: string) => {
    setEmailModalData({
      ...report,
      recipientEmail: email
    });
    setIsEmailModalOpen(true);
  };

  const simulateTelemetryUpdate = () => {
    setCenters(prevCenters => 
      prevCenters.map(center => {
        if (center.id === selectedCenter.id) {
          return {
            ...center,
            waterParams: {
              ...center.waterParams,
              dissolvedOxygen: 5.1,
              currentSpeed: 2.8
            },
            cages: center.cages.map(cage => {
              if (cage.id.endsWith('103')) {
                return {
                  ...cage,
                  netIntegrity: 62.4,
                  mooringTensionKn: 135.2,
                  status: 'critical'
                };
              }
              return cage;
            })
          };
        }
        return center;
      })
    );
  };

  const deleteCenter = (id: string) => {
    setCenters(prev => prev.filter(c => c.id !== id));
    persistToServerDb({ action: 'delete_center', id });
    logActivity("Eliminación de Centro", `ID del Centro: ${id}`);
  };

  const deleteUser = (email: string) => {
    setUsersList(prev => prev.filter(u => u.email !== email));
    persistToServerDb({ action: 'delete_user', email });
    logActivity("Eliminación de Operador", `Correo: ${email}`);
  };

  const deleteRovReport = async (id: string) => {
    setRovReports(prev => prev.filter(r => r.id !== id));
    const persisted = await persistToServerDb({ action: 'delete_report', id });
    await logActivity("Eliminación de Informe", `ID del Informe: ${id}`);

    if (!persisted) {
      try {
        await pb.collection('rov_reports').delete(id);
      } catch (err) {
        console.warn("Failed to delete report from PocketBase:", err);
      }
    }
  };

  const updateRovReport = async (id: string, updates: Partial<ROVReport>) => {
    let updatedReport: ROVReport | null = null;
    setRovReports(prev =>
      prev.map(r => {
        if (r.id !== id) return r;
        updatedReport = { ...r, ...updates, id: r.id };
        return updatedReport;
      })
    );
    if (!updatedReport) {
      const existing = rovReports.find(r => r.id === id);
      if (existing) {
        updatedReport = { ...existing, ...updates, id: existing.id };
      }
    }
    if (!updatedReport) return;

    const persisted = await persistToServerDb({ action: 'upsert_report', report: updatedReport });
    if (!persisted) {
      await _saveReportToPocketBase(updatedReport);
    }

    if (currentUser) {
      const saved = localStorage.getItem(`subvision_rov_reports_${currentUser.email}`);
      if (saved) {
        try {
          const list = JSON.parse(saved);
          const next = Array.isArray(list)
            ? list.map((r: any) => (r.id === id ? updatedReport : r))
            : [];
          safeLocalStorageSet(`subvision_rov_reports_${currentUser.email}`, JSON.stringify(sanitizeReportsForCache(next)));
        } catch {}
      }
    }

    await logActivity("Edición de Informe ROV", `${updatedReport.nombre} (${updatedReport.fecha})`);
  };

  const changeUserPassword = (email: string, newPasswordId: string) => {
    setUsersList(prev => prev.map(u => u.email === email ? { ...u, password: newPasswordId } : u));
    persistToServerDb({ action: 'change_user_password', email, newPassword: newPasswordId });
    logActivity("Restablecer Contraseña", `Usuario: ${email}`);
  };

  // Aislamiento estricto de informes según rol:
  // - Admin: ve todos los centros y todos los pilotos
  // - Cliente (Centro): ve todos los informes de su centro asignado (solo lectura)
  // - Piloto ROV: ve únicamente sus propios informes (separación individual entre pilotos del mismo centro)
  const visibleRovReports = React.useMemo(() => {
    if (!currentUser) return [];
    const roleLower = String(currentUser.role || '').toLowerCase();
    const emailLower = String(currentUser.email || '').toLowerCase();
    const isAdminUser = roleLower === 'admin' || emailLower === 'admin@subvision.cl' || emailLower === 'admin@servirov.cl';
    if (isAdminUser) return rovReports;

    const isClientUser = roleLower === 'cliente' || emailLower === 'cliente@servirov.cl';
    if (isClientUser) {
      return currentUser.centerId
        ? rovReports.filter(r => r.centroId === currentUser.centerId)
        : rovReports;
    }

    // Piloto ROV: solo sus propios reportes dentro de su centro
    return rovReports.filter(r => {
      const sameCenter = !currentUser.centerId || r.centroId === currentUser.centerId;
      const reportOwnerEmail = String(r.userEmail || '').toLowerCase();
      return sameCenter && reportOwnerEmail === emailLower;
    });
  }, [rovReports, currentUser]);

  return (
    <AppContext.Provider value={{
      currentUser,
      currentView,
      selectedCenter,
      centers: filteredCenters,
      activeAlerts,
      waRules,
      waNotifications,
      isMobileMenuOpen,
      setIsMobileMenuOpen,
      rovReports: visibleRovReports,
      addRovReport,
      updateRovReport,
      resolveRovReportFinding,
      updateCageFoulingAndWash,
      updateCenterStructureFouling,
      toggleMooringLineInspection,
      updateCenterTemplateConfig,
      login,
      logout,
      setCurrentView,
      setSelectedCenterById,
      acknowledgeAlert,
      addWaRule,
      toggleWaRule,
      deleteWaRule,
      triggerWaNotification,
      simulateTelemetryUpdate,
      registerUserAndCenter,
      deleteCenter,
      aiSettings,
      setAiSettings,
      whatsAppSettings,
      setWhatsAppSettings,
      usersList,
      deleteUser,
      deleteRovReport,
      changeUserPassword,
      activities,
      logActivity,
      activeTab,
      setActiveTab,
      selectedCageId,
      setSelectedCageId,
      isPhoneModalOpen,
      setIsPhoneModalOpen,
      phoneModalMessage,
      openPhoneModal,
      isEmailModalOpen,
      setIsEmailModalOpen,
      emailModalData,
      openEmailModal
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
