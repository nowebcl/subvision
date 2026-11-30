import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import type { ROVReport } from '../context/AppContext';
import {
  AlertTriangle,
  CheckCircle2,
  Search,
  Filter,
  Smartphone,
  MapPin,
  User,
  Calendar,
  Info,
  Anchor,
  Mail,
  FileDown,
  Clock,
  Check
} from 'lucide-react';
import { downloadFindingsDateRangePdf } from '../services/pdfReportGenerator';
import { dispatchRealTimeWhatsAppAlert } from '../services/whatsappAlertService';
import { getReportAgeInDays } from '../services/mcpContextTools';

export const FindingsView: React.FC = () => {
  const {
    rovReports,
    centers,
    selectedCenter: globalCenter,
    currentUser,
    openPhoneModal,
    openEmailModal,
    resolveRovReportFinding,
    triggerWaNotification,
    whatsAppSettings
  } = useApp();

  const isReadOnlyClient =
    currentUser?.role === 'Cliente' || currentUser?.email === 'cliente@servirov.cl';

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCenterFilter, setSelectedCenterFilter] = useState('all');
  const [selectedSeverity, setSelectedSeverity] = useState('all');
  const [resolutionFilter, setResolutionFilter] = useState<'active' | 'resolved' | 'all'>('active');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [dismissedReminderIds, setDismissedReminderIds] = useState<string[]>([]);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const getCenterObj = (centroId?: string) => {
    return centers.find(c => c.id === centroId) || globalCenter;
  };

  const getCenterName = (centroId?: string) => {
    const found = centers.find(c => c.id === centroId);
    if (found) return found.name;
    return globalCenter?.name || 'Centro sin asignar';
  };

  const getCageId = (report: ROVReport) => {
    if (report.findings && report.findings.length > 0 && report.findings[0].jaula) {
      return String(report.findings[0].jaula);
    }
    const text = `${report.nombre} ${report.redes}`.toLowerCase();
    const match = text.match(/\b(1|2|3|4)\d{2}\b/);
    if (match) return match[0];
    if (text.includes('b2')) return '108';
    return '101';
  };

  const isCritical = (report: ROVReport) => {
    const nameText = (report.nombre + ' ' + report.redes).toLowerCase();
    return (
      report.puerto === 'Cerrado' ||
      nameText.includes('rotura') ||
      nameText.includes('fisura') ||
      nameText.includes('falla') ||
      nameText.includes('desgarro') ||
      nameText.includes('crítica') ||
      nameText.includes('tensión') ||
      nameText.includes('cruce')
    );
  };

  const triggerWhatsAppAlert = (report: ROVReport) => {
    const cage = getCageId(report);
    const centerObj = getCenterObj(report.centroId);
    const center = centerObj.name;
    const recipient = centerObj.whatsappRecipient || whatsAppSettings.defaultRecipient;

    let classification = 'Inspección Submarina';
    const text = `${report.nombre} ${report.redes}`.toLowerCase();
    if (text.includes('rotura') || text.includes('desgarro') || text.includes('fisura')) {
      classification = 'ROTURA / FISURA CRÍTICA DE MALLA';
    } else if (text.includes('tensión') || text.includes('fondeo') || text.includes('anclaje') || text.includes('cruce')) {
      classification = 'ANOMALÍA / SOBRETENSIÓN CRÍTICA DE FONDEO';
    }

    dispatchRealTimeWhatsAppAlert(
      {
        reportId: report.id,
        centerId: centerObj.id,
        centerName: center,
        cageOrModule: `Jaula ${cage}`,
        section: report.findings?.[0]?.seccion || 'Red / Fondeo',
        severity: 'CRÍTICO',
        classification,
        description: report.observacionesFaena || report.redes,
        pilotName: report.piloto,
        depth: report.findings?.[0]?.profundidad || '18 metros',
        timestamp: `${report.fecha} (${report.horaIngreso || '08:00'} - ${report.horaSalida || '18:00'})`,
        recipientPhone: recipient
      },
      {
        onMirrorNotification: (msg, rec) => triggerWaNotification(msg, rec, 'bot')
      }
    );

    const msg = `🚨 *ALERTA DE SEGURIDAD SUBMARINA* 🚨\n\n*Tipo:* ${classification}\n*Módulo:* Jaula ${cage}\n*Ubicación:* ${center}\n*Destinatario:* ${recipient}\n*Gravedad:* CRÍTICO\n*Piloto:* ${report.piloto}\n*Detalle:* ${report.redes}\n\n_Por favor, responda con "RECIBIDO" para confirmar acuse técnico._`;
    openPhoneModal(msg);
  };

  const centerScopedReports = rovReports.filter(report => {
    if (centers.length === 0) return false;
    if (selectedCenterFilter !== 'all') return report.centroId === selectedCenterFilter;
    return !report.centroId || report.centroId === globalCenter.id || centers.some(c => c.id === report.centroId);
  });

  // Hallazgos que llevan >= 3 días abiertos sin levantarse (Recordatorio del 3er día pedido por el cliente)
  const overdueReminders = centerScopedReports.filter(report => {
    if (report.estadoHallazgo === 'solucionado') return false;
    if (dismissedReminderIds.includes(report.id)) return false;
    const ageDays = getReportAgeInDays(report.fecha);
    const hasObservation =
      isCritical(report) ||
      /biofouling|alga|desgaste|reparado|observaci|suciedad/i.test(`${report.nombre} ${report.redes}`);
    return ageDays >= 3 && hasObservation;
  });

  // Filter reports list including startDate and endDate
  const filteredReports = centerScopedReports.filter(report => {
    const cage = getCageId(report);
    const centerName = getCenterName(report.centroId);
    const matchesSearch =
      report.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.redes.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.piloto.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cage.includes(searchTerm) ||
      centerName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCenter =
      selectedCenterFilter === 'all' || report.centroId === selectedCenterFilter;

    const crit = isCritical(report);
    const matchesSeverity =
      selectedSeverity === 'all' ||
      (selectedSeverity === 'critical' && crit) ||
      (selectedSeverity === 'normal' && !crit);

    const isResolved = report.estadoHallazgo === 'solucionado';
    const matchesResolution =
      resolutionFilter === 'all' ||
      (resolutionFilter === 'active' && !isResolved) ||
      (resolutionFilter === 'resolved' && isResolved);

    const matchesStartDate = !startDate || report.fecha >= startDate;
    const matchesEndDate = !endDate || report.fecha <= endDate;

    return (
      matchesSearch &&
      matchesCenter &&
      matchesSeverity &&
      matchesResolution &&
      matchesStartDate &&
      matchesEndDate
    );
  });

  const activePendingReports = rovReports.filter(r => r.estadoHallazgo !== 'solucionado');
  const criticalCount = activePendingReports.filter(isCritical).length;
  const resolvedCount = rovReports.filter(r => r.estadoHallazgo === 'solucionado').length;

  const handleExportDateRangePdf = async () => {
    setIsExportingPdf(true);
    try {
      const centerLabel =
        selectedCenterFilter === 'all'
          ? 'Todos los Centros'
          : getCenterName(selectedCenterFilter);
      await downloadFindingsDateRangePdf(filteredReports, {
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        centerName: centerLabel
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="flex-1 p-4 sm:p-6 space-y-6 bg-slate-50 overflow-y-auto animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-red-500" />
            <span>Registro de Hallazgos en Instalaciones</span>
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Panel unificado de hallazgos submarinos detectados mediante ROV, filtro por rango de fechas y cierre automático al 3er día.
          </p>
        </div>

        <button
          onClick={handleExportDateRangePdf}
          disabled={isExportingPdf}
          className="px-4 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer shrink-0"
          title="Generar y descargar informe PDF de los hallazgos filtrados por fecha de inicio y término"
        >
          <FileDown className="w-4 h-4" />
          <span>
            {isExportingPdf
              ? 'Compilando PDF...'
              : `Exportar Informe de Hallazgos (${filteredReports.length})`}
          </span>
        </button>
      </div>

      {/* RECORDATORIO AUTOMÁTICO AL 3ER DÍA ("¿Este hallazgo fue solucionado? Sí o No") — Audio 1 [14:08 - 15:35], Audio 2 [18:14 - 18:36] */}
      {!isReadOnlyClient && overdueReminders.length > 0 && (
        <div className="bg-white border-l-4 border-amber-500 rounded-2xl p-4 shadow-xs border border-amber-100 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-amber-700 font-bold text-xs uppercase tracking-wider">
              <Clock className="w-4 h-4 text-amber-500" />
              <span>
                Recordatorio de Seguimiento Automático (≥ 3 Días Abiertos) — {overdueReminders.length}{' '}
                Hallazgo(s) por Confirmar
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">
              Evita acumulación de hallazgos antiguos
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {overdueReminders.slice(0, 4).map(rem => {
              const days = getReportAgeInDays(rem.fecha);
              return (
                <div
                  key={rem.id}
                  className="bg-amber-50/50 border border-amber-200/70 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded">
                        Hace {days} días ({rem.fecha})
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500">
                        {getCenterName(rem.centroId)} • Jaula {getCageId(rem)}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-800 mt-1">{rem.nombre}</p>
                    <p className="text-[11px] text-slate-600 line-clamp-1">{rem.redes}</p>
                    <p className="text-[10px] font-bold text-amber-800 mt-1">
                      ¿Este hallazgo ya fue solucionado en terreno?
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => resolveRovReportFinding(rem.id, true)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] rounded-lg shadow-xs transition-all cursor-pointer flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Sí, Solucionado</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDismissedReminderIds(prev => [...prev, rem.id])
                      }
                      className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 font-bold text-[10px] rounded-lg transition-all cursor-pointer"
                    >
                      No, Pendiente
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Hallazgos Activos / Total
            </p>
            <p className="text-2xl font-black text-slate-800 mt-1">
              {activePendingReports.length}{' '}
              <span className="text-xs font-normal text-slate-400">/ {rovReports.length}</span>
            </p>
          </div>
          <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-500">
            <Info className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-red-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-red-500 uppercase tracking-widest">
              Estado Crítico Pendiente
            </p>
            <p className="text-2xl font-black text-red-600 mt-1">{criticalCount}</p>
          </div>
          <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center text-red-500">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-emerald-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">
              Solucionados / Levantados
            </p>
            <p className="text-2xl font-black text-emerald-600 mt-1">{resolvedCount}</p>
          </div>
          <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-500">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters Bar (Includes Fecha Inicio & Fecha Término requested in Audio 1 [10:31 - 10:42]) */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por módulo, jaula, piloto, fondeo o descripción..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-xs outline-none focus:border-cyan-500 focus:bg-white transition-colors placeholder:text-slate-400 text-slate-700"
            />
          </div>

          {/* Center selector (Dynamic from centers context including Playa Maqui) */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={selectedCenterFilter}
              onChange={e => setSelectedCenterFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-xs outline-none focus:border-cyan-500 focus:bg-white transition-colors text-slate-700 font-medium"
            >
              <option value="all">Todos los Centros ({centers.length})</option>
              {centers.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Severity selector */}
          <div className="flex items-center gap-2">
            <select
              value={selectedSeverity}
              onChange={e => setSelectedSeverity(e.target.value)}
              className="px-3 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-xs outline-none focus:border-cyan-500 focus:bg-white transition-colors text-slate-700 font-medium"
            >
              <option value="all">Todas las Gravedades</option>
              <option value="critical">Crítico (Rojo)</option>
              <option value="normal">Normal (Verde)</option>
            </select>
          </div>

          {/* Resolution Filter (Activos vs Solucionados) */}
          <div className="flex items-center gap-2">
            <select
              value={resolutionFilter}
              onChange={e => setResolutionFilter(e.target.value as any)}
              className="px-3 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-xs outline-none focus:border-cyan-500 focus:bg-white transition-colors text-slate-700 font-medium"
            >
              <option value="active">Pendientes / Activos</option>
              <option value="resolved">Solucionados / Cerrados</option>
              <option value="all">Todos los Estados</option>
            </select>
          </div>
        </div>

        {/* Date Range Bar (Fecha de Inicio & Fecha de Término) */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-cyan-600" />
              Filtrar Rango de Fechas:
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 text-[11px]">Desde:</span>
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 text-[11px]">Hasta:</span>
              <input
                type="date"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-cyan-500"
              />
            </div>
            {(startDate || endDate || selectedCenterFilter !== 'all' || selectedSeverity !== 'all' || resolutionFilter !== 'active') && (
              <button
                type="button"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                  setSelectedCenterFilter('all');
                  setSelectedSeverity('all');
                  setResolutionFilter('active');
                  setSearchTerm('');
                }}
                className="text-[11px] font-bold text-cyan-600 hover:text-cyan-700 underline cursor-pointer"
              >
                Limpiar filtros
              </button>
            )}
          </div>

          <span className="text-[11px] text-slate-400 font-mono">
            Mostrando {filteredReports.length} hallazgo(s) en el período seleccionado
          </span>
        </div>
      </div>

      {/* Findings List Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredReports.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-400">
            <Info className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <span className="text-sm font-medium">
              No se encontraron hallazgos con los filtros o rango de fechas seleccionados.
            </span>
          </div>
        ) : (
          filteredReports.map(report => {
            const crit = isCritical(report);
            const cage = getCageId(report);
            const centerName = getCenterName(report.centroId);
            const isSolved = report.estadoHallazgo === 'solucionado';

            return (
              <div
                key={report.id}
                className={`bg-white rounded-2xl border p-5 flex flex-col justify-between hover:shadow-md transition-all duration-300 relative overflow-hidden group ${
                  isSolved
                    ? 'border-emerald-100 opacity-90'
                    : crit
                      ? 'border-red-100 shadow-[0_4px_12px_rgba(239,68,68,0.03)] ring-1 ring-red-500/5'
                      : 'border-slate-100 hover:border-slate-200'
                }`}
              >
                {/* Left accent colored line */}
                <span
                  className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                    isSolved
                      ? 'bg-emerald-500'
                      : crit
                        ? 'bg-red-500 shadow-[2px_0_8px_rgba(239,68,68,0.4)]'
                        : 'bg-cyan-500'
                  }`}
                />

                {/* Card Top Information */}
                <div>
                  <div className="flex items-center justify-between mb-3 pl-2 flex-wrap gap-2">
                    <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {centerName}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isSolved ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                          ✓ Solucionado ({report.fechaSolucion || report.fecha})
                        </span>
                      ) : (
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                            crit
                              ? 'bg-red-50 text-red-600 border border-red-100'
                              : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                          }`}
                        >
                          {crit ? 'Crítico - Emergencia' : 'En Monitoreo'}
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="font-bold text-slate-800 text-sm leading-tight pl-2 mb-2 group-hover:text-cyan-600 transition-colors">
                    {report.nombre}
                  </h3>

                  <p className="text-slate-500 text-xs pl-2 line-clamp-3 leading-relaxed mb-3">
                    {report.observacionesFaena || report.redes}
                  </p>
                </div>

                {/* Card Bottom Meta Details & Actions */}
                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pl-2 text-[10px] text-slate-400">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      {report.fecha}
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-slate-600">
                      <Anchor className="w-3 h-3 text-slate-400" />
                      Módulo {cage}
                    </span>
                    <span className="flex items-center gap-1">
                      <User className="w-3 h-3 text-slate-400" />
                      {report.piloto} ({report.empresa})
                    </span>
                  </div>

                  {/* Actions: Solve Toggle, WhatsApp Alert & Email Dispatch */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {!isReadOnlyClient && (
                      <button
                        type="button"
                        onClick={() => resolveRovReportFinding(report.id, !isSolved)}
                        className={`flex items-center justify-center gap-1 px-2.5 py-1.5 font-bold text-[10px] rounded-lg border transition-all cursor-pointer select-none ${
                          isSolved
                            ? 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        }`}
                        title={
                          isSolved
                            ? 'Reabrir hallazgo como pendiente'
                            : 'Marcar este hallazgo como solucionado / levantado'
                        }
                      >
                        <Check className="w-3 h-3" />
                        <span>{isSolved ? 'Reabrir' : 'Marcar Solucionado'}</span>
                      </button>
                    )}

                    {crit && !isReadOnlyClient && (
                      <button
                        type="button"
                        disabled
                        title="Automatización de alertas WhatsApp en desarrollo"
                        className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-400 border border-slate-200 font-bold text-[10px] rounded-lg cursor-not-allowed select-none"
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>WhatsApp (Pronto)</span>
                      </button>
                    )}
                    <button
                      onClick={() => openEmailModal(report, 'gerencia@servirov.cl')}
                      className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-[10px] rounded-lg shadow-xs hover:shadow-sm transition-all cursor-pointer select-none"
                      title="Enviar reporte de este hallazgo por correo oficial con PDF real"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Enviar Correo</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
