import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import {
  ShieldAlert,
  CheckCircle2,
  Info,
  Eye,
  Smartphone,
  FileDown,
  Droplets,
  Camera,
  Anchor,
  Calendar,
  Layers
} from 'lucide-react';
import { type CageData, type FoulingGrade } from '../data/mockData';
import { downloadFoulingAndWashReportPdf } from '../services/pdfReportGenerator';
import { dispatchRealTimeWhatsAppAlert } from '../services/whatsappAlertService';

const FOULING_GRADES: FoulingGrade[] = ['Limpio', 'Leve', 'Moderado', 'Sucio'];

export const InstallationsView: React.FC = () => {
  const {
    selectedCenter,
    rovReports,
    openPhoneModal,
    selectedCageId,
    setSelectedCageId,
    currentUser,
    updateCageFoulingAndWash,
    updateCenterStructureFouling,
    toggleMooringLineInspection,
    triggerWaNotification,
    whatsAppSettings
  } = useApp();

  const isReadOnlyClient =
    currentUser?.role === 'Cliente' || currentUser?.email === 'cliente@servirov.cl';

  const selectedCage =
    selectedCenter.cages.find(c => c.id === selectedCageId) || selectedCenter.cages[0];
  const setSelectedCage = (cage: CageData) => setSelectedCageId(cage.id);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    if (
      selectedCenter.cages.length > 0 &&
      !selectedCenter.cages.some(c => c.id === selectedCageId)
    ) {
      setSelectedCageId(selectedCenter.cages[0].id);
    }
  }, [selectedCenter, selectedCageId, setSelectedCageId]);

  const detectCageId = (reportText: string) => {
    const text = reportText.toLowerCase();
    const match = text.match(/\b(1|2|3|4)\d{2}\b/);
    if (match) return match[0];
    if (text.includes('b2')) return '108';
    return null;
  };

  const getFoulingBadgeStyle = (grade?: FoulingGrade) => {
    switch (grade) {
      case 'Limpio':
        return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'Leve':
        return 'bg-cyan-100 text-cyan-700 border-cyan-200';
      case 'Moderado':
        return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'Sucio':
        return 'bg-red-100 text-red-700 border-red-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const handleCagePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedCage) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        let finalUrl = reader.result;
        try {
          const uploadResp = await fetch('/api/upload-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              dataUrl: reader.result,
              filename: file.name
            })
          });
          if (uploadResp.ok) {
            const upData = await uploadResp.json();
            if (upData?.url) finalUrl = upData.url;
          }
        } catch {}
        updateCageFoulingAndWash(selectedCenter.id, selectedCage.id, {
          foulingPhotoUrl: finalUrl
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const triggerCustomPhoneAlert = (title: string, location: string, action: string) => {
    const recipient = selectedCenter.whatsappRecipient || whatsAppSettings.defaultRecipient;
    const message = `🚨 ALERTA SUBVISION - SERVIROV 🚨\n⚠️ ESTADO: ${title}\n📍 MÓDULO/UBICACIÓN: ${location} (${selectedCenter.name})\n⏱️ HORA REGISTRO: ${new Date().toLocaleTimeString().substring(0, 5)}\n⚙️ ACCIÓN REQUERIDA: ${action}`;

    dispatchRealTimeWhatsAppAlert(
      {
        reportId: `struct-alert-${Date.now()}`,
        centerId: selectedCenter.id,
        centerName: selectedCenter.name,
        cageOrModule: location,
        severity: 'CRÍTICO',
        classification: title,
        description: action,
        pilotName: currentUser?.name || 'Piloto ROV',
        timestamp: new Date().toLocaleString('es-CL'),
        recipientPhone: recipient
      },
      {
        onMirrorNotification: (msg, rec) => triggerWaNotification(msg, rec, 'bot')
      }
    );

    openPhoneModal(message);
  };

  const handleExportFoulingPdf = async () => {
    setExportingPdf(true);
    try {
      const structs = (selectedCenter.structures || []).map(s => ({
        id: s.id,
        name: s.name,
        type: s.category,
        foulingLevel: s.foulingLevel,
        wasWashed: s.wasWashed,
        lastWashedDate: s.lastWashedDate,
        lastInspectedDate: s.lastInspectedDate,
        observerNotes: s.notes
      }));
      await downloadFoulingAndWashReportPdf(selectedCenter, structs);
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="flex-1 p-4 sm:p-6 space-y-6 bg-slate-50 overflow-y-auto animate-fade-in">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleCagePhotoUpload}
        className="hidden"
      />

      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">
              Estructuras, Fondeos y Control de Suciedad
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono bg-cyan-50 text-cyan-700 border border-cyan-200">
              {selectedCenter.gridFormat || '2x7 Chocolate'} • {selectedCenter.cageDimensions || '30x30m'}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                selectedCenter.isFreshwater
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-blue-50 text-blue-700 border border-blue-200'
              }`}
            >
              {selectedCenter.isFreshwater
                ? 'Agua Dulce (Solo Red Pecera - Sin Lobera)'
                : 'Marítimo (Red Pecera + Red Lobera + Fondeo)'}
            </span>
          </div>
          <p className="text-slate-500 text-xs mt-0.5">
            Monitoreo estructural de módulos, grado de suciedad semanal (biofouling), fechas de lavado y líneas de fondeo en{' '}
            <span className="font-semibold">{selectedCenter.name}</span>.
          </p>
        </div>

        <button
          onClick={handleExportFoulingPdf}
          disabled={exportingPdf}
          className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl shadow-xs transition-all flex items-center gap-2 text-xs font-bold cursor-pointer shrink-0"
          title="Descargar informe PDF de grado de suciedad y lavado de estructuras"
        >
          <FileDown className="w-4 h-4 text-cyan-600" />
          <span>{exportingPdf ? 'Generando PDF...' : 'Informe Suciedad y Lavado (PDF)'}</span>
        </button>
      </div>

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left Columns: Cages, 5 Center Structures & Mooring Lines */}
        <div className="xl:col-span-2 space-y-6">
          {/* 1. Cages Grid + Layout Color Matrix */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-premium">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 border-b border-slate-50 pb-3 flex justify-between items-center flex-wrap gap-2">
              <span>
                Módulos de Producción ({selectedCenter.cages.length} Jaulas •{' '}
                {(selectedCenter.modulesList || ['Módulo 100']).join(' / ')})
              </span>
              <span className="text-[11px] font-normal text-slate-400 font-mono">
                Formato {selectedCenter.gridFormat || '2x7 Chocolate'} ({selectedCenter.cageDimensions || '30x30m'})
              </span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {selectedCenter.cages.map(cage => {
                const cageNum = cage.id
                  .replace('h-', '')
                  .replace('a-', '')
                  .replace('q-', '')
                  .replace('pm-', '');
                const matchingReport = rovReports.find(
                  r =>
                    r.centroId === selectedCenter.id &&
                    detectCageId(r.nombre + ' ' + r.redes) === cageNum
                );
                const foulingGrade: FoulingGrade =
                  cage.foulingLevel ||
                  (cage.netIntegrity < 80
                    ? 'Sucio'
                    : cage.netIntegrity < 90
                      ? 'Moderado'
                      : 'Limpio');

                return (
                  <div
                    key={cage.id}
                    onClick={() => setSelectedCage(cage)}
                    className={`p-4 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between ${
                      selectedCage?.id === cage.id
                        ? 'border-cyan-500 bg-cyan-50/10 shadow-md ring-1 ring-cyan-500/20'
                        : 'border-slate-100 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-800 text-sm">
                            {cage.name.replace('Jaula', 'Módulo')}
                          </span>
                          <a
                            href={
                              matchingReport
                                ? `/visor.html?center=${selectedCenter.id}&report=${matchingReport.id}`
                                : `/visor.html?center=${selectedCenter.id}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 rounded-md text-slate-400 hover:text-cyan-600 hover:bg-cyan-50/50 transition-all flex items-center justify-center"
                            title="Ver en Visor 3D"
                            onClick={e => e.stopPropagation()}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </a>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[8px] font-bold uppercase ${
                            cage.status === 'optimal'
                              ? 'bg-emerald-100 text-emerald-700'
                              : cage.status === 'warning'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {cage.status}
                        </span>
                      </div>

                      {/* Visual Mallas & Fouling Grade Tags */}
                      <div className="flex items-center gap-1.5 mb-2.5 flex-wrap">
                        <span className="bg-cyan-100 text-cyan-800 text-[10px] font-extrabold px-2 py-0.5 rounded-md font-mono border border-cyan-200">
                          {selectedCenter.isFreshwater
                            ? '1 Malla (Solo Pecera)'
                            : `${cage.netsCount || (cage.nets ? cage.nets.length : 3)} Mallas`}
                        </span>
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-md border ${getFoulingBadgeStyle(
                            foulingGrade
                          )}`}
                        >
                          Suciedad: {foulingGrade}
                        </span>
                      </div>

                      {/* Lavado & Última Revisión Status */}
                      <div className="bg-white/80 border border-slate-100 rounded-lg p-2 mb-3 text-[10px] space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 font-medium">Estado Lavado:</span>
                          <span
                            className={`font-bold ${
                              cage.wasWashed ? 'text-emerald-600' : 'text-amber-600'
                            }`}
                          >
                            {cage.wasWashed ? '✓ Lavada' : 'Pendiente Lavado'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 font-medium">Fecha Lavado:</span>
                          <span className="font-mono font-semibold text-slate-700">
                            {cage.lastCleaned || 'Sin registro'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 font-medium">Últ. Revisión ROV:</span>
                          <span className="font-mono font-semibold text-cyan-700">
                            {matchingReport?.fecha || cage.reportSummary?.fecha || 'Sin registro'}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-xs text-slate-500 mb-3">
                        <div className="flex justify-between">
                          <span>Integridad:</span>
                          <span
                            className={`font-bold ${
                              cage.netIntegrity < 80
                                ? 'text-red-500'
                                : cage.netIntegrity < 90
                                  ? 'text-amber-500'
                                  : 'text-slate-700'
                            }`}
                          >
                            {cage.netIntegrity}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 h-1 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${
                              cage.netIntegrity < 80
                                ? 'bg-red-500'
                                : cage.netIntegrity < 90
                                  ? 'bg-amber-500'
                                  : 'bg-cyan-500'
                            }`}
                            style={{ width: `${cage.netIntegrity}%` }}
                          />
                        </div>
                        <div className="flex justify-between pt-1">
                          <span>Tensión Fondeo:</span>
                          <span className="font-semibold text-slate-700">
                            {cage.mooringTensionKn.toFixed(1)} kN
                          </span>
                        </div>
                      </div>
                    </div>

                    {cage.status !== 'optimal' && !isReadOnlyClient && (
                      <button
                        type="button"
                        disabled
                        onClick={e => e.stopPropagation()}
                        className="w-full py-1.5 px-2.5 font-bold text-[10px] rounded-lg flex items-center justify-center gap-1.5 border bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
                        title="Automatización de alertas WhatsApp en desarrollo"
                      >
                        <Smartphone className="w-3 h-3" />
                        <span>WhatsApp (Pronto)</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Las 5 Estructuras Principales del Centro (Módulos, Pontón, OXXO, Ensilaje, Materiales) — Audio 1 [19:33 - 23:07] */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-premium space-y-4">
            <div className="flex items-center justify-between border-b border-slate-50 pb-3 flex-wrap gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="w-4 h-4 text-cyan-600" />
                  <span>
                    5 Estructuras Operativas del Centro (Control Semanal de Suciedad y Lavado)
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Inspección semanal de fouling (Módulos, Pontón, OXXO, Ensilaje y Materiales) y registro de fecha de lavado.
                </p>
              </div>
              <span className="text-[10px] font-mono text-cyan-700 bg-cyan-50 px-2.5 py-1 rounded-lg border border-cyan-100 font-bold">
                {(selectedCenter.structures || []).length} Estructuras Activas
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(selectedCenter.structures || []).map(struct => (
                <div
                  key={struct.id}
                  className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded border border-cyan-100">
                        {struct.category}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getFoulingBadgeStyle(
                          struct.foulingLevel
                        )}`}
                      >
                        Suciedad: {struct.foulingLevel}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-800 text-xs">{struct.name}</h4>
                    <p className="text-[11px] text-slate-500 mt-1">{struct.notes || 'Sin observaciones registradas.'}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-200/60 space-y-2 text-[10px]">
                    <div className="flex items-center justify-between text-slate-500">
                      <span>
                        Últ. Revisión: <strong className="text-slate-700">{struct.lastInspectedDate || 'Sin registro'}</strong>
                      </span>
                      <span className={struct.wasWashed ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'}>
                        {struct.wasWashed ? `✓ Lavada (${struct.lastWashedDate || 'Sin fecha'})` : 'Pendiente lavado'}
                      </span>
                    </div>

                    {!isReadOnlyClient && (
                      <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                        <div className="flex items-center gap-1">
                          {FOULING_GRADES.map(grade => (
                            <button
                              key={grade}
                              type="button"
                              onClick={() =>
                                updateCenterStructureFouling(selectedCenter.id, struct.id, {
                                  foulingLevel: grade,
                                  lastInspectedDate: new Date().toISOString().substring(0, 10)
                                })
                              }
                              className={`px-2 py-1 rounded text-[9px] font-bold transition-all cursor-pointer border ${
                                struct.foulingLevel === grade
                                  ? 'bg-slate-800 text-white border-slate-800'
                                  : 'bg-white text-slate-600 border-slate-200 hover:border-cyan-400'
                              }`}
                            >
                              {grade}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            updateCenterStructureFouling(selectedCenter.id, struct.id, {
                              wasWashed: !struct.wasWashed,
                              lastWashedDate: new Date().toISOString().substring(0, 10),
                              foulingLevel: !struct.wasWashed ? 'Limpio' : struct.foulingLevel
                            })
                          }
                          className={`px-2.5 py-1 rounded-lg text-[9px] font-bold transition-all cursor-pointer border ${
                            struct.wasWashed
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-cyan-50 text-cyan-700 border-cyan-200 hover:bg-cyan-100'
                          }`}
                        >
                          {struct.wasWashed ? '✓ Marcada Lavada' : 'Marcar Lavada Hoy'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Control Diario de Líneas de Fondeo (Boya -> Cabo/Tensor/Talonera -> Muerto) — Audio 1 [02:05 - 04:40] */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-premium space-y-4">
            <div className="flex items-center justify-between border-b border-slate-50 pb-3 flex-wrap gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Anchor className="w-4 h-4 text-cyan-600" />
                  <span>Avance Diario de Inspección de Fondeos (Boyas, Tensores, Taloneras y Muertos)</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Las líneas marcadas en verde indican fondeos inspeccionados en la jornada actual.
                </p>
              </div>
              <span className="text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-lg">
                {selectedCenter.mooringLines.filter(l => l.inspectedToday).length} /{' '}
                {selectedCenter.mooringLines.length} Líneas Revisadas Hoy
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {selectedCenter.mooringLines.map(line => (
                <div
                  key={line.id}
                  className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                    line.inspectedToday
                      ? 'bg-emerald-50/40 border-emerald-200'
                      : 'bg-slate-50/60 border-slate-200/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          line.inspectedToday ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                      />
                      <span className="font-bold text-slate-800 text-xs">{line.code}</span>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        line.status === 'critical'
                          ? 'bg-red-100 text-red-700'
                          : line.status === 'warning'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {line.tensionKn} / {line.limitKn} kN
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-600">
                    {line.anomalyNote || 'Sin observaciones registradas.'}
                  </div>

                  <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/50 text-[10px]">
                    <span className="text-slate-400 font-mono">
                      Últ. revisión: {line.lastInspectedDate || 'Sin registro'}
                    </span>
                    {!isReadOnlyClient && (
                      <button
                        type="button"
                        onClick={() => toggleMooringLineInspection(selectedCenter.id, line.id)}
                        className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer border ${
                          line.inspectedToday
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-cyan-400'
                        }`}
                      >
                        {line.inspectedToday ? '✓ Inspeccionada Hoy' : 'Marcar Inspeccionada'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Cage Detail & Weekly Biofouling/Wash Control Sidebar */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-premium flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 border-b border-slate-50 pb-3 flex items-center gap-2">
              <Info className="w-4 h-4 text-cyan-600" />
              Detalle Técnico y Control de Suciedad
            </h3>

            {selectedCage ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xl font-bold text-slate-800">
                      {selectedCage.name.replace('Jaula', 'Módulo')}
                    </h4>
                    <span className="text-slate-400 text-xs font-mono">
                      {selectedCage.moduleGroup || 'Módulo 100'} • {selectedCage.dimensions || selectedCenter.cageDimensions || '30x30m'}
                    </span>
                  </div>
                  <span className="bg-cyan-50 border border-cyan-200 text-cyan-700 px-2.5 py-1 rounded-lg text-xs font-bold font-mono">
                    {selectedCenter.isFreshwater
                      ? '1 Malla (Pecera)'
                      : `${selectedCage.netsCount || selectedCage.nets?.length || 3} Mallas`}
                  </span>
                </div>

                {/* PANEL DE CONTROL SEMANAL DE GRADO DE SUCIEDAD Y FECHA DE LAVADO — Audio 1 [20:15 - 23:06] */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Droplets className="w-3.5 h-3.5 text-cyan-600" />
                      Grado de Suciedad (Fouling)
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getFoulingBadgeStyle(
                        selectedCage.foulingLevel
                      )}`}
                    >
                      {selectedCage.foulingLevel || 'Limpio'}
                    </span>
                  </div>

                  {/* Fotografía de Evidencia Semanal */}
                  <div className="relative rounded-lg overflow-hidden border border-slate-200 h-28 bg-slate-900 flex items-center justify-center">
                    {selectedCage.foulingPhotoUrl ? (
                      <img
                        src={selectedCage.foulingPhotoUrl}
                        alt="Evidencia Suciedad Malla"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[11px] text-slate-400 font-mono">Sin fotografía cargada</span>
                    )}
                    <div className="absolute bottom-0 inset-x-0 bg-slate-950/75 px-2.5 py-1 flex items-center justify-between text-[9px] text-white font-mono">
                      <span>Evidencia Revisión Semanal</span>
                      {!isReadOnlyClient && (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="text-cyan-300 hover:text-cyan-200 font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Camera className="w-3 h-3" />
                          <span>Subir Imagen</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {!isReadOnlyClient && (
                    <>
                      <div className="grid grid-cols-4 gap-1.5">
                        {FOULING_GRADES.map(grade => (
                          <button
                            key={grade}
                            type="button"
                            onClick={() =>
                              updateCageFoulingAndWash(selectedCenter.id, selectedCage.id, {
                                foulingLevel: grade
                              })
                            }
                            className={`py-1.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                              (selectedCage.foulingLevel || 'Limpio') === grade
                                ? 'bg-cyan-600 text-white border-cyan-600 shadow-xs'
                                : 'bg-white text-slate-600 border-slate-200 hover:border-cyan-400'
                            }`}
                          >
                            {grade}
                          </button>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-slate-200/70 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-slate-700">
                            ¿Malla Lavada?
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const nextWashed = !selectedCage.wasWashed;
                              updateCageFoulingAndWash(selectedCenter.id, selectedCage.id, {
                                wasWashed: nextWashed,
                                lastCleaned: nextWashed
                                  ? new Date().toISOString().substring(0, 10)
                                  : selectedCage.lastCleaned,
                                foulingLevel: nextWashed ? 'Limpio' : selectedCage.foulingLevel
                              });
                            }}
                            className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                              selectedCage.wasWashed
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-slate-700 border-slate-300 hover:border-emerald-500'
                            }`}
                          >
                            {selectedCage.wasWashed ? '✓ Lavada' : 'Marcar como Lavada'}
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-slate-500 flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            Fecha de Lavado:
                          </span>
                          <input
                            type="date"
                            value={selectedCage.lastCleaned}
                            onChange={e =>
                              updateCageFoulingAndWash(selectedCenter.id, selectedCage.id, {
                                lastCleaned: e.target.value,
                                wasWashed: true
                              })
                            }
                            className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-mono text-slate-700 focus:outline-none focus:border-cyan-500"
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100/50">
                    <span className="text-slate-400 text-[10px] font-semibold block uppercase">
                      Especie
                    </span>
                    <span className="text-xs font-bold text-slate-700">{selectedCage.species}</span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100/50">
                    <span className="text-slate-400 text-[10px] font-semibold block uppercase">
                      N° Peces
                    </span>
                    <span className="text-xs font-bold text-slate-700">
                      {selectedCage.count.toLocaleString()}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100/50">
                    <span className="text-slate-400 text-[10px] font-semibold block uppercase">
                      Peso Promedio
                    </span>
                    <span className="text-xs font-bold text-slate-700">
                      {selectedCage.avgWeightKg} kg
                    </span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100/50">
                    <span className="text-slate-400 text-[10px] font-semibold block uppercase">
                      Biomasa Total
                    </span>
                    <span className="text-xs font-bold text-slate-700">
                      {selectedCage.biomassTons} t
                    </span>
                  </div>
                </div>

                {/* Mallas Específicas del Módulo */}
                {selectedCage.nets && selectedCage.nets.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
                      <span>Estructura de Mallas ({selectedCage.nets.length})</span>
                    </div>
                    <div className="space-y-1.5">
                      {selectedCage.nets.map((net, i) => (
                        <div
                          key={i}
                          className="p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                        >
                          <div>
                            <div className="font-bold text-slate-700 text-[11px]">{net.nombre}</div>
                            <div className="text-[10px] text-slate-400">
                              Ojo: {net.ojoMallaMm}mm • Profundidad: {net.profundidadMts}m
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                              net.estado === 'Óptimo'
                                ? 'bg-emerald-100 text-emerald-700'
                                : net.estado === 'Biofouling'
                                  ? 'bg-amber-100 text-amber-700'
                                  : net.estado === 'Desgaste'
                                    ? 'bg-orange-100 text-orange-700'
                                    : 'bg-red-100 text-red-700 animate-pulse'
                            }`}
                          >
                            {net.estado}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Informe ROV Exclusivo del Módulo */}
                {selectedCage.reportSummary && (
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <div className="text-xs font-bold text-cyan-700 uppercase tracking-wider flex items-center justify-between">
                      <span>Informe ROV del Módulo</span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {selectedCage.reportSummary.fecha}
                      </span>
                    </div>
                    <div className="p-3 bg-cyan-50/40 rounded-xl border border-cyan-100 space-y-1.5 text-xs">
                      <div className="font-bold text-slate-800 text-[11px]">
                        {selectedCage.reportSummary.titulo}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Piloto:{' '}
                        <span className="font-semibold text-slate-700">
                          {selectedCage.reportSummary.piloto}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 bg-white p-2 rounded-md border border-cyan-100/50">
                        {selectedCage.reportSummary.hallazgoClave}
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-500 pt-1">
                        <span>
                          Biofouling: <strong>{selectedCage.reportSummary.nivelBiofouling}</strong>
                        </span>
                        <span>
                          Costuras: <strong>{selectedCage.reportSummary.estadoCosturas}</strong>
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="p-3.5 rounded-xl border bg-slate-50/50 space-y-2">
                  <div className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                    Evaluación de Riesgo Real
                  </div>
                  {selectedCage.status === 'optimal' ? (
                    <div className="text-xs text-emerald-700 bg-emerald-100/50 p-2.5 rounded-lg flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        Estructura intacta (Integridad {selectedCage.netIntegrity}%). Malla con
                        grado de suciedad {selectedCage.foulingLevel || 'Limpio'} y tracción de
                        fondeo en {selectedCage.mooringTensionKn.toFixed(1)} kN.
                      </span>
                    </div>
                  ) : selectedCage.status === 'warning' ? (
                    <div className="text-xs text-amber-700 bg-amber-100/50 p-2.5 rounded-lg flex items-start gap-2">
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        Integridad en {selectedCage.netIntegrity}%. Grado de suciedad{' '}
                        {selectedCage.foulingLevel || 'Moderado'} y tensión en{' '}
                        {selectedCage.mooringTensionKn.toFixed(1)} kN. Se aconseja programar lavado
                        preventivo.
                      </span>
                    </div>
                  ) : (
                    <div className="text-xs text-red-700 bg-red-100/50 p-2.5 rounded-lg flex items-start gap-2 border border-red-200/50">
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        ALERTA CRÍTICA: Integridad del {selectedCage.netIntegrity}% con indicios de
                        rotura o desgaste en paño. Tensión crítica de fondeo en{' '}
                        {selectedCage.mooringTensionKn.toFixed(1)} kN.
                      </span>
                    </div>
                  )}

                  {selectedCage.status !== 'optimal' && !isReadOnlyClient && (
                    <button
                      type="button"
                      disabled
                      className="w-full mt-3 py-2.5 px-3 font-bold text-[10px] uppercase rounded-xl flex items-center justify-center gap-1.5 bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                      title="Automatización de alertas WhatsApp en desarrollo"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Alertas WhatsApp (Pronto)</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-10 text-slate-400 text-xs font-mono">
                Seleccione un módulo para cargar telemetría detallada.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
