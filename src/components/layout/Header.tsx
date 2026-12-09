import React, { useState, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  ShieldCheck,
  Zap,
  Menu,
  Clock,
  Sparkles,
  HardDrive,
  RefreshCw,
  Sun,
  Moon,
  FileText,
  Lock,
  Building2,
  WifiOff,
} from 'lucide-react';
import { useGym } from '../../context/GymContext';

interface HeaderProps {
  onOpenMobileMenu: () => void;
  onOpenQuickCheckIn: () => void;
  onOpenDailyPass: () => void;
  onOpenCloudSync: () => void;
  onOpenExportPdf: () => void;
  onOpenSecuritySettings: () => void;
  onOpenGymProfile: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenMobileMenu,
  onOpenQuickCheckIn,
  onOpenDailyPass,
  onOpenCloudSync,
  onOpenExportPdf,
  onOpenSecuritySettings,
  onOpenGymProfile,
}) => {
  const {
    soundEnabled,
    setSoundEnabled,
    isOnline,
    cloudSyncStatus,
    isSyncingCloud,
    lastLocalBackupAt,
    theme,
    toggleTheme,
    authConfig,
  } = useGym();
  const [timeStr, setTimeStr] = useState<string>('');
  const [dateStr, setDateStr] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString('es-CO', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
      setDateStr(
        now.toLocaleDateString('es-CO', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="sticky top-0 z-30 h-16 bg-dark-950/80 backdrop-blur-xl border-b border-slate-800/80 px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile Toggle & Brand indicator */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
          aria-label="Abrir menú"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400 bg-dark-900/90 border border-slate-800 px-3 py-1.5 rounded-full">
          <Clock className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span className="font-mono text-slate-200">{timeStr}</span>
          <span className="text-slate-600">|</span>
          <span className="text-slate-400 capitalize">{dateStr}</span>
        </div>
      </div>

      {/* Center / Action Shortcuts */}
      <div className="flex items-center gap-2">
        <button
          onClick={onOpenQuickCheckIn}
          className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 text-xs font-semibold transition-all hover:scale-105 active:scale-95"
          title="Ir a Control de Asistencia"
        >
          <Zap className="w-4 h-4 text-emerald-400" />
          <span>Control de Asistencia</span>
          <kbd className="hidden xl:inline px-1.5 py-0.5 text-[10px] bg-emerald-500/20 rounded text-emerald-300 font-mono">
            F2
          </kbd>
        </button>

        <button
          onClick={onOpenDailyPass}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-dark-950 text-xs font-bold shadow-neon-green hover:brightness-110 active:scale-95 transition-all"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">+ Pase / Clase</span>
          <span className="sm:hidden">+ Pase</span>
        </button>
      </div>

      {/* Right: Gym Profile, PDF, Security, Theme Switcher, Cloud & Audio Controls */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Gym Business Profile Settings */}
        <button
          onClick={onOpenGymProfile}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-dark-900 border border-slate-800 text-slate-300 hover:text-white hover:border-cyan-500/40 text-xs font-semibold transition-all shadow-sm"
          title="Configurar datos del gimnasio y ticket térmico"
        >
          <Building2 className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden xl:inline">Mi Gimnasio y Precios</span>
        </button>

        {/* Export PDF Button */}
        <button
          onClick={onOpenExportPdf}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-dark-900 border border-slate-800 text-slate-300 hover:text-white hover:border-emerald-500/40 text-xs font-semibold transition-all shadow-sm"
          title="Exportar reportes en PDF"
        >
          <FileText className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden lg:inline">Reportes PDF</span>
        </button>

        {/* Security / Login Settings */}
        <button
          onClick={onOpenSecuritySettings}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
            authConfig.enabled
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : 'bg-dark-900 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
          title="Ajustes de Seguridad y Clave de Acceso"
        >
          {authConfig.enabled ? (
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Lock className="w-3.5 h-3.5 text-slate-500" />
          )}
          <span className="hidden xl:inline">Seguridad</span>
        </button>

        {/* Theme Switcher (Claro / Oscuro) */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl bg-dark-900 border border-slate-800 text-slate-300 hover:text-amber-400 hover:border-amber-500/40 transition-all"
          title={theme === 'dark' ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
          aria-label="Cambiar tema"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-cyan-500" />
          )}
        </button>

        {/* Local Backup & Offline Status Pill */}
        <button
          onClick={onOpenCloudSync}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
            !isOnline
              ? 'bg-dark-900 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10'
              : cloudSyncStatus === 'synced' || cloudSyncStatus === 'local_only'
              ? 'bg-dark-900 border-slate-800 text-slate-300 hover:border-emerald-500/50 hover:text-emerald-400'
              : 'bg-amber-500/10 border-amber-500/40 text-amber-300 hover:bg-amber-500/20'
          }`}
          title={
            lastLocalBackupAt
              ? `Respaldos locales automáticos activos • Última copia: ${new Date(lastLocalBackupAt).toLocaleTimeString('es-CO')}`
              : 'Respaldos locales automáticos y exportación a Excel'
          }
        >
          {isSyncingCloud ? (
            <RefreshCw className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
          ) : !isOnline ? (
            <WifiOff className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
          )}
          <span className="hidden md:inline">
            {isSyncingCloud ? 'Guardando...' : !isOnline ? 'Offline • Local OK' : 'Respaldos OK'}
          </span>
        </button>

        {/* Audio Mute/Unmute */}
        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className={`p-2 rounded-xl border transition-colors ${
            soundEnabled
              ? 'bg-dark-900 border-slate-800 text-slate-300 hover:text-emerald-400 hover:border-emerald-500/40'
              : 'bg-dark-900 border-rose-500/30 text-rose-400'
          }`}
          title={soundEnabled ? 'Silenciar alertas sonoras' : 'Activar alertas sonoras'}
          aria-label="Alternar sonido"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
