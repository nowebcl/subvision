import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { LoginView } from './views/LoginView';
import { Header } from './components/shared/Header';
import { Sidebar } from './components/shared/Sidebar';
import { BottomNavBar } from './components/shared/BottomNavBar';
import { DashboardView } from './views/DashboardView';
import { InstallationsView } from './views/InstallationsView';
import { FindingsView } from './views/FindingsView';
import { MultimodalAIView } from './views/MultimodalAIView';
import { WhatsAppAutomationsView } from './views/WhatsAppAutomationsView';
import { AIChatbotWidget } from './components/shared/AIChatbotWidget';
import { PhoneAlertModal } from './components/shared/PhoneAlertModal';
import { EmailPreviewModal } from './components/shared/EmailPreviewModal';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMsg: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, errorMsg: error?.message || 'Error de renderizado' };
  }

  componentDidCatch(error: any) {
    console.error('[SUBVISION ErrorBoundary] Auto-recuperando estado local:', error);
    try {
      localStorage.removeItem('subvision_rov_reports_cache');
      localStorage.removeItem('subvision_centers');
      localStorage.removeItem('subvision_selected_center_id');
      localStorage.removeItem('subvision_selected_cage_id');
      Object.keys(localStorage).forEach(k => {
        if (k.startsWith('subvision_rov_reports_')) {
          localStorage.removeItem(k);
        }
      });
    } catch {}
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center font-sans">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md shadow-lg space-y-4">
            <h2 className="text-base font-bold text-slate-800">Actualizando Caché de SUBVISION</h2>
            <p className="text-xs text-slate-500">
              Se detectó un problema temporal con la caché del navegador ({this.state.errorMsg}).
            </p>
            <button
              onClick={() => {
                try {
                  localStorage.clear();
                } catch {}
                window.location.reload();
              }}
              className="w-full py-2.5 px-4 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs rounded-xl cursor-pointer"
            >
              Recargar Plataforma Ahora
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const AppContent: React.FC = () => {
  const { currentUser, currentView } = useApp();

  // If user is not logged in, render the pitch-black / dark login view
  if (!currentUser) {
    return <LoginView />;
  }

  // Router for interior light-mode views
  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <DashboardView />;
      case 'installations':
        return <InstallationsView />;
      case 'findings':
        return <FindingsView />;
      case 'multimodal':
        return <MultimodalAIView />;
      case 'whatsapp-rules':
        return <WhatsAppAutomationsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans transition-all duration-300 relative">
      <Header />
      <div className="flex flex-1 flex-col sm:flex-row pb-16 sm:pb-0">
        <Sidebar />
        <main className="flex-1 flex flex-col min-w-0">
          {renderView()}
        </main>
      </div>
      <BottomNavBar />
      <AIChatbotWidget />
      <PhoneAlertModal />
      <EmailPreviewModal />
    </div>
  );
};

export default function App() {
  return (
    <AppErrorBoundary>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </AppErrorBoundary>
  );
}
