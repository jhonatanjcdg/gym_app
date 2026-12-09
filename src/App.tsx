import React, { useState, useMemo } from 'react';
import { GymProvider, useGym } from './context/GymContext';
import { useGlobalShortcuts } from './hooks/useGlobalShortcuts';
import { Header } from './components/layout/Header';
import { Sidebar, NavTab } from './components/layout/Sidebar';
import { ToastContainer } from './components/common/ToastContainer';
import { DashboardView } from './components/dashboard/DashboardView';
import { CheckInTerminal } from './components/checkin/CheckInTerminal';
import { MembersView } from './components/members/MembersView';
import { PosView } from './components/pos/PosView';
import { FinancesView } from './components/finances/FinancesView';
import { RoutinesView } from './components/routines/RoutinesView';
import { ClassesView } from './components/classes/ClassesView';
import { EquipmentView } from './components/equipment/EquipmentView';
import { DailyPassModal } from './components/daily-pass/DailyPassModal';
import { CloudSyncModal } from './components/sync/CloudSyncModal';
import { ExportPdfModal } from './components/export/ExportPdfModal';
import { SecuritySettingsModal } from './components/auth/SecuritySettingsModal';
import { LoginScreen } from './components/auth/LoginScreen';
import { GymProfileModal } from './components/settings/GymProfileModal';

const GymApp: React.FC = () => {
  const { authConfig, isAuthenticated } = useGym();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isDailyPassOpen, setIsDailyPassOpen] = useState(false);
  const [isCloudSyncOpen, setIsCloudSyncOpen] = useState(false);
  const [isExportPdfOpen, setIsExportPdfOpen] = useState(false);
  const [isSecuritySettingsOpen, setIsSecuritySettingsOpen] = useState(false);
  const [isGymProfileOpen, setIsGymProfileOpen] = useState(false);

  const shortcutHandlers = useMemo(
    () => ({
      onCheckIn: () => setActiveTab('checkin'),
      onMembers: () => setActiveTab('members'),
      onDailyPass: () => setIsDailyPassOpen(true),
      onPos: () => setActiveTab('pos'),
    }),
    []
  );
  useGlobalShortcuts(shortcutHandlers);

  if (authConfig.enabled && !isAuthenticated) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-dark-950 text-slate-100 flex flex-col antialiased">
      <ToastContainer />

      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
        onOpenDailyPass={() => setIsDailyPassOpen(true)}
      />

      <div className="lg:pl-64 flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        <Header
          onOpenMobileMenu={() => setIsMobileOpen(true)}
          onOpenQuickCheckIn={() => setActiveTab('checkin')}
          onOpenDailyPass={() => setIsDailyPassOpen(true)}
          onOpenCloudSync={() => setIsCloudSyncOpen(true)}
          onOpenExportPdf={() => setIsExportPdfOpen(true)}
          onOpenSecuritySettings={() => setIsSecuritySettingsOpen(true)}
          onOpenGymProfile={() => setIsGymProfileOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-in fade-in duration-300">
          {activeTab === 'dashboard' && (
            <DashboardView
              onNavigateToCheckin={() => setActiveTab('checkin')}
              onNavigateToMembers={() => setActiveTab('members')}
              onNavigateToPos={() => setActiveTab('pos')}
              onOpenDailyPass={() => setIsDailyPassOpen(true)}
            />
          )}

          {activeTab === 'checkin' && <CheckInTerminal />}
          {activeTab === 'members' && <MembersView />}
          {activeTab === 'pos' && <PosView />}
          {activeTab === 'finances' && <FinancesView />}
          {activeTab === 'routines' && <RoutinesView />}
          {activeTab === 'classes' && <ClassesView />}
          {activeTab === 'equipment' && <EquipmentView />}
        </main>
      </div>

      <DailyPassModal isOpen={isDailyPassOpen} onClose={() => setIsDailyPassOpen(false)} />
      <CloudSyncModal isOpen={isCloudSyncOpen} onClose={() => setIsCloudSyncOpen(false)} />
      <ExportPdfModal isOpen={isExportPdfOpen} onClose={() => setIsExportPdfOpen(false)} />
      <SecuritySettingsModal
        isOpen={isSecuritySettingsOpen}
        onClose={() => setIsSecuritySettingsOpen(false)}
      />
      <GymProfileModal isOpen={isGymProfileOpen} onClose={() => setIsGymProfileOpen(false)} />
    </div>
  );
};

export default function App() {
  return (
    <GymProvider>
      <GymApp />
    </GymProvider>
  );
}
