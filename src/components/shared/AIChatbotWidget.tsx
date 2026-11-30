import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import type { ROVReport } from '../../context/AppContext';
import { queryGroq } from '../../lib/groq';
import { Bot, Send, X, Share2, Check, RefreshCw } from 'lucide-react';
import { buildStrictMcpSystemPrompt } from '../../services/mcpContextTools';
import { generateOfficialRovReportPdf } from '../../services/pdfReportGenerator';
import { dispatchRealTimeWhatsAppAlert } from '../../services/whatsappAlertService';

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: Date;
}

function renderFormattedInline(line: string): React.ReactNode[] {
  const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((tok, idx) => {
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return (
        <strong key={idx} className="font-bold text-slate-900">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <span key={idx} className="font-mono text-[10.5px] bg-slate-200/70 text-slate-800 px-1 py-0.5 rounded">
          {tok.slice(1, -1)}
        </span>
      );
    }
    return <React.Fragment key={idx}>{tok}</React.Fragment>;
  });
}

function renderFormattedChatText(text: string): React.ReactNode {
  const lines = String(text || '').split('\n');
  return lines.map((line, i) => (
    <React.Fragment key={i}>
      {renderFormattedInline(line)}
      {i < lines.length - 1 && <br />}
    </React.Fragment>
  ));
}

export const AIChatbotWidget: React.FC = () => {
  const {
    rovReports,
    selectedCenter,
    centers,
    activeAlerts,
    triggerWaNotification,
    whatsAppSettings
  } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // States for the custom email flow
  const [reportFlowStep, setReportFlowStep] = useState<number>(0); // 0 = idle, 1 = awaiting email, 2 = awaiting report choice
  const [targetEmail, setTargetEmail] = useState<string>('');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: 'welcome',
          sender: 'bot',
          text: `¡Hola! Soy el asistente de **SUBVISION**.

Puedes consultarme sobre:
• Hallazgos registrados por centro o rango de fechas.
• Informes ROV, estado de estructuras, suciedad y fechas de lavado.
• Hallazgos pendientes de cierre.
• Uso de la aplicación o escribir **enviar informe por correo** para despachar un PDF.`,
          timestamp: new Date()
        }
      ]);
    }
  }, [messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSelectReportForEmail = async (cage: any) => {
    setLoading(true);

    const moduleLabel = cage.name.replace('Jaula', 'Módulo');
    const userChoiceMsg: ChatMessage = {
      id: `msg-${Date.now()}-u-choice`,
      sender: 'user',
      text: `Selecciono el informe del ${moduleLabel}`,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userChoiceMsg]);

    const prepMsg: ChatMessage = {
      id: `msg-${Date.now()}-b-prep`,
      sender: 'bot',
      text: `Compilando en tiempo real el PDF oficial del **${moduleLabel}** (${selectedCenter.name}) con sus hallazgos, métricas y fotografías ROV...`,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, prepMsg]);

    try {
      const cageNum = String(cage.id).replace(/\D+/g, '') || '101';
      const matchingReport: ROVReport =
        rovReports.find(
          r =>
            r.centroId === selectedCenter.id &&
            (r.nombre.includes(cageNum) || r.redes.includes(cageNum))
        ) ||
        rovReports.find(r => r.centroId === selectedCenter.id) || {
          id: `r-auto-${Date.now()}`,
          fecha: new Date().toISOString().substring(0, 10),
          nombre: `INFORME TÉCNICO ROV — ${moduleLabel.toUpperCase()}`,
          jefeCentro: selectedCenter.jefeCentro || 'Jefe de Centro',
          piloto: cage.reportSummary?.piloto || 'Piloto ROV',
          empresa: 'SERVIROV',
          puerto: cage.status === 'critical' ? 'Cerrado' : 'Abierto',
          redes: cage.reportSummary?.hallazgoClave || `Inspección integral de ${moduleLabel}`,
          centroId: selectedCenter.id,
          horaIngreso: '08:00',
          horaSalida: '18:00',
          jornada: 'Completa'
        };

      const compiledPdf = await generateOfficialRovReportPdf(matchingReport, selectedCenter);

      const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: targetEmail,
          subject: `[INFORME OFICIAL ROV] ${selectedCenter.name} — ${matchingReport.nombre} (${matchingReport.fecha})`,
          text: `Adjuntamos el Informe Oficial ROV de ${selectedCenter.name} (${moduleLabel}) generado en tiempo real desde SUBVISION OS.`,
          html: `<p>Estimados,</p><p>Se adjunta el informe oficial en PDF <strong>${compiledPdf.filename}</strong> (${compiledPdf.sizeLabel}) compilado en tiempo real por el Agente IA de <strong>SUBVISION • SERVIROV</strong>.</p><p>Centro: <strong>${selectedCenter.name}</strong><br/>Módulo: <strong>${moduleLabel}</strong><br/>Piloto ROV: <strong>${matchingReport.piloto}</strong></p>`,
          fromName: 'SUBVISION - SERVIROV',
          attachments: [
            {
              filename: compiledPdf.filename,
              content: compiledPdf.base64
            }
          ]
        })
      });

      const resData = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(resData?.error || `HTTP ${response.status}`);
      }

      const successMsg: ChatMessage = {
        id: `msg-${Date.now()}-b-success`,
        sender: 'bot',
        text: `📧 **¡Correo y PDF real despachados con éxito!**\n\n• **Archivo compilado:** \`${compiledPdf.filename}\` (${compiledPdf.sizeLabel})\n• **Destinatario:** **${targetEmail}**\n• **ID de Envío:** \`${resData?.id || 'enviado'}\`\n\n¿Deseas consultar algún otro hallazgo o informe ROV?`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, successMsg]);
      setToastMessage('PDF compilado y correo enviado');
    } catch (err: any) {
      const errMsg: ChatMessage = {
        id: `msg-${Date.now()}-b-err-mail`,
        sender: 'bot',
        text: `⚠️ Se compiló el PDF del **${moduleLabel}**, pero el servidor de correo reportó un detalle: **${err.message}**.\n\nPuedes enviarlo o descargarlo directamente haciendo clic en el botón **Enviar Correo** de cualquier informe.`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setReportFlowStep(0);
      setTargetEmail('');
      setLoading(false);
      setTimeout(() => setToastMessage(null), 4000);
    }
  };

  const handleSend = async () => {
    if (!inputValue.trim() || loading) return;

    const userText = inputValue;
    setInputValue('');

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      sender: 'user',
      text: userText,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    if (reportFlowStep === 1) {
      const emailInput = userText.trim();
      if (!emailInput.includes('@')) {
        setLoading(false);
        setMessages(prev => [
          ...prev,
          {
            id: `msg-${Date.now()}-b-invalid-email`,
            sender: 'bot',
            text: `Por favor ingresa una dirección de correo válida (ejemplo: \`gerencia@servirov.cl\`) o escribe "cancelar" para volver a las consultas.`,
            timestamp: new Date()
          }
        ]);
        if (emailInput.toLowerCase() === 'cancelar') {
          setReportFlowStep(0);
        }
        return;
      }
      setTargetEmail(emailInput);
      setReportFlowStep(2);
      setLoading(false);

      setTimeout(() => {
        const botMsg: ChatMessage = {
          id: `msg-${Date.now()}-b-email-ok`,
          sender: 'bot',
          text: `¡De lujo! Anoté el correo destinatario: **${emailInput}**.\n\nSelecciona cuál de los módulos activos de **${selectedCenter.name}** deseas compilar en PDF en tiempo real y adjuntar:`,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMsg]);
      }, 300);
      return;
    }

    const lowerText = userText.toLowerCase();
    const wantsEmailDispatch =
      (lowerText.includes('enviar') || lowerText.includes('despachar') || lowerText.includes('mandar')) &&
      (lowerText.includes('correo') || lowerText.includes('mail') || lowerText.includes('pdf') || lowerText.includes('informe'));

    if (reportFlowStep === 0 && wantsEmailDispatch) {
      setReportFlowStep(1);
      setLoading(false);

      setTimeout(() => {
        const botMsg: ChatMessage = {
          id: `msg-${Date.now()}-b-ask-email`,
          sender: 'bot',
          text: `¡Por supuesto, colega! Compilaré el PDF oficial en tiempo real con los datos vivos del centro. ¿A qué dirección de correo electrónico quieres que lo envíe?`,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMsg]);
      }, 300);
      return;
    }

    try {
      const strictSystemPrompt = buildStrictMcpSystemPrompt({
        selectedCenter,
        centers,
        rovReports,
        activeAlerts
      });

      const reply = await queryGroq(strictSystemPrompt, userText, 'gemini-2.5-flash');

      const botMsg: ChatMessage = {
        id: `msg-${Date.now()}-b`,
        sender: 'bot',
        text: reply,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `msg-${Date.now()}-err`,
        sender: 'bot',
        text: `Disculpa, colega, ocurrió un detalle al consultar el motor IA (Gemini 2.5 Flash / MCP): ${err.message || 'No se pudo conectar con /api/chat'}.`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleShareToWhatsApp = (text: string) => {
    const recipient = selectedCenter.whatsappRecipient || whatsAppSettings.defaultRecipient;
    const cleanText =
      text
        .replace(/👋|✨|🟢|🔴|⚠️|🤖/g, '')
        .replace(/•/g, '-')
        .substring(0, 260) + '...';

    dispatchRealTimeWhatsAppAlert(
      {
        reportId: `ai-summary-${Date.now()}`,
        centerId: selectedCenter.id,
        centerName: selectedCenter.name,
        cageOrModule: 'Reporte Asistente IA',
        severity: 'ALTA',
        classification: 'Síntesis Técnica SubVision Copilot',
        description: cleanText,
        pilotName: 'SubVision AI (Gemini 2.5 Flash)',
        timestamp: new Date().toLocaleString('es-CL'),
        recipientPhone: recipient
      },
      {
        onMirrorNotification: (msg, rec) => triggerWaNotification(msg, rec, 'bot')
      }
    );

    setToastMessage('Despachado por servicio WhatsApp en tiempo real');
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <>
      <div className="fixed bottom-6 right-6 z-40 flex items-center h-13">
        {!isOpen && (
          <div
            onClick={() => setIsOpen(true)}
            className="mr-4 bg-white border border-cyan-500/30 text-cyan-800 text-[10.5px] font-bold px-3.5 py-2 rounded-xl shadow-[0_4px_20px_rgba(6,182,212,0.3)] whitespace-nowrap flex items-center gap-2 cursor-pointer animate-bounce hover:bg-slate-50 transition-all select-none border-l-4 border-l-cyan-500"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse shrink-0" />
            <span>¿Necesitas ayuda?</span>
          </div>
        )}

        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-13 h-13 bg-gradient-to-tr from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white rounded-full flex items-center justify-center shadow-[0_4px_20px_rgba(6,182,212,0.35)] hover:shadow-[0_6px_25px_rgba(6,182,212,0.55)] transition-all duration-300 scale-105 hover:scale-110 relative shrink-0"
          title="Copiloto AI (Gemini 2.5 Flash + MCP)"
        >
          {isOpen ? (
            <X className="w-5.5 h-5.5 text-white transition-transform duration-300 rotate-90" />
          ) : (
            <div className="relative flex items-center justify-center">
              <Bot className="w-5.5 h-5.5 text-white" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full shadow-[0_0_8px_#10b981]" />
            </div>
          )}
        </button>
      </div>

      <div
        className={`fixed bottom-24 right-6 w-[390px] h-[640px] max-h-[calc(100vh-130px)] bg-white/95 backdrop-blur-2xl border border-slate-200 rounded-[28px] overflow-hidden z-40 shadow-[0_20px_50px_rgba(15,23,42,0.15)] flex flex-col justify-between transition-all duration-300 ease-out transform ${
          isOpen
            ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
            : 'opacity-0 translate-y-8 scale-95 pointer-events-none'
        }`}
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 rounded-full blur-[100px] pointer-events-none" />

        {/* Clean Light-Theme Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-white/80 backdrop-blur-md z-10">
          <div className="flex items-center gap-3">
            <div className="w-8.5 h-8.5 rounded-xl bg-cyan-50 border border-cyan-100 flex items-center justify-center text-cyan-600 shadow-sm">
              <Bot className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-[11px] font-extrabold text-slate-800 uppercase tracking-wider">
                Asistente Servirov
              </h3>
              <span className="text-[8.5px] text-slate-400 block mt-0.5 font-medium">
                Consultas de operación
              </span>
            </div>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-50 transition-all"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Conversation Logs */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4.5 z-10 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
          {messages.map(msg => (
            <div
              key={msg.id}
              className={`flex flex-col max-w-[90%] ${
                msg.sender === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
              }`}
            >
              <div
                className={`p-3.5 rounded-2xl text-[11.5px] leading-relaxed shadow-sm relative group transition-all ${
                  msg.sender === 'user'
                    ? 'bg-cyan-50 border border-cyan-100 text-cyan-900 rounded-tr-none font-medium'
                    : 'bg-slate-50 border border-slate-100 text-slate-700 rounded-tl-none font-medium'
                }`}
              >
                <div>{renderFormattedChatText(msg.text)}</div>
              </div>
            </div>
          ))}

          {reportFlowStep === 2 && (
            <div className="flex flex-col max-w-[90%] mr-auto items-start animate-fade-in">
              <div className="p-4 bg-slate-50 border border-cyan-100 rounded-2xl rounded-tl-none shadow-sm space-y-3">
                <span className="text-[9px] font-bold text-cyan-700 uppercase tracking-widest block">
                  Seleccionar Módulo Activo:
                </span>
                <div className="flex flex-col gap-2">
                  {selectedCenter.cages.map(cage => (
                    <button
                      key={cage.id}
                      onClick={() => handleSelectReportForEmail(cage)}
                      className="px-3.5 py-2.5 bg-white hover:bg-cyan-50 border border-slate-200 hover:border-cyan-300 text-slate-700 hover:text-cyan-800 text-[11px] font-bold rounded-xl transition-all cursor-pointer text-left flex items-center justify-between shadow-xs min-w-[200px]"
                    >
                      <span>{cage.name.replace('Jaula', 'Módulo')}</span>
                      <span
                        className={`w-2 h-2 rounded-full ${
                          cage.status === 'optimal'
                            ? 'bg-emerald-400 shadow-[0_0_6px_#10b981]'
                            : cage.status === 'warning'
                              ? 'bg-amber-400 shadow-[0_0_6px_#f59e0b]'
                              : 'bg-red-500 shadow-[0_0_6px_#ef4444]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {loading && (
            <div className="flex items-center gap-2 text-cyan-600 font-mono text-[9.5px] px-2 py-1.5 bg-cyan-50 border border-cyan-100/50 rounded-lg w-max animate-pulse font-bold">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Buscando información...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {toastMessage && (
          <div className="mx-5 mb-3 bg-emerald-50 border border-emerald-200 text-emerald-800 py-2 px-4 rounded-xl flex items-center gap-2 text-[9.5px] font-mono shadow-sm animate-fade-in z-10 font-bold">
            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        <div className="p-4 border-t border-slate-100 bg-white z-10">
          <div className="flex gap-2.5">
            <input
              type="text"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') handleSend();
              }}
              placeholder={
                reportFlowStep === 1
                  ? 'Escribe el correo destinatario...'
                  : 'Pregunta sobre hallazgos, informes o uso de la app...'
              }
              className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl text-slate-700 placeholder-slate-400 focus:outline-none focus:border-cyan-500/50 text-[11px] transition-all"
              disabled={loading}
            />
            <button
              onClick={handleSend}
              disabled={loading || !inputValue.trim()}
              className="px-4.5 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-100 disabled:text-slate-400 text-white font-bold rounded-xl transition-all duration-200 flex items-center justify-center shrink-0 shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
