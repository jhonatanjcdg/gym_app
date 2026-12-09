import React, { useState, useEffect } from 'react';
import { AlertTriangle, HardDrive, History, Layers, Settings, Wifi, WifiOff } from 'lucide-react';
import { Modal } from '../common/Modal';
import { useGym } from '../../context/GymContext';
import { formatDateTime } from '../../utils/formatters';
import { parseJsonBackup } from '../../utils/excel';
import { LocalBackupFileInfo } from '../../types';
import { LocalBackupFlowTab } from './LocalBackupFlowTab';
import { BackupSnapshotsTab } from './BackupSnapshotsTab';
import { BackupSettingsTab } from './BackupSettingsTab';

interface CloudSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({ isOpen, onClose }) => {
  const {
    isOnline,
    isSyncingCloud,
    cloudSyncStatus,
    lastSyncedAt,
    lastLocalBackupAt,
    localBackupDir,
    localBackups,
    pendingChangesCount,
    cloudSnapshots,
    cloudConfig,
    exportToExcel,
    exportToJson,
    restoreFromBackup,
    syncToCloud,
    updateCloudConfig,
    createLocalBackupNow,
    refreshLocalBackups,
    restoreLocalBackupFile,
    openLocalBackupFolder,
    showToast,
  } = useGym();

  const [activeTab, setActiveTab] = useState<'flow' | 'snapshots' | 'settings'>('flow');
  const [provider, setProvider] = useState(cloudConfig.provider);
  const [endpointUrl, setEndpointUrl] = useState(cloudConfig.endpointUrl || '');
  const [apiKey, setApiKey] = useState(cloudConfig.apiKey || '');
  const [autoSync, setAutoSync] = useState(cloudConfig.autoSync);
  const [syncIntervalMinutes, setSyncIntervalMinutes] = useState<number>(
    cloudConfig.syncIntervalMinutes || 3
  );
  const [isRestoring, setIsRestoring] = useState(false);
  const [isSavingLocal, setIsSavingLocal] = useState(false);
  const [backupToRestore, setBackupToRestore] = useState<LocalBackupFileInfo | null>(null);

  useEffect(() => {
    if (isOpen) {
      refreshLocalBackups();
      setProvider(cloudConfig.provider);
      setEndpointUrl(cloudConfig.endpointUrl || '');
      setApiKey(cloudConfig.apiKey || '');
      setAutoSync(cloudConfig.autoSync);
      setSyncIntervalMinutes(cloudConfig.syncIntervalMinutes || 3);
    }
  }, [isOpen]);

  const isExternalCloud = cloudConfig.provider === 'supabase' || cloudConfig.provider === 'webhook';

  const handleUploadJsonFile = async (file: File) => {
    try {
      setIsRestoring(true);
      const parsedData = await parseJsonBackup(file);
      restoreFromBackup(parsedData);
      setIsRestoring(false);
    } catch (err: unknown) {
      setIsRestoring(false);
      const message = err instanceof Error ? err.message : 'Archivo de respaldo no reconocido.';
      showToast('error', 'Error al Restaurar', message);
    }
  };

  const handleManualLocalBackup = async () => {
    setIsSavingLocal(true);
    await createLocalBackupNow(false);
    setIsSavingLocal(false);
  };

  const handleConfirmRestoreDiskBackup = async () => {
    if (!backupToRestore) return;
    setIsRestoring(true);
    await restoreLocalBackupFile(backupToRestore.filePath);
    setIsRestoring(false);
    setBackupToRestore(null);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateCloudConfig({
      ...cloudConfig,
      autoSync,
      provider,
      syncIntervalMinutes: Math.max(2, Number(syncIntervalMinutes) || 3),
      endpointUrl: endpointUrl.trim() || undefined,
      apiKey: apiKey.trim() || undefined,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Respaldos y Seguridad de Base de Datos"
      subtitle="Funciona 100% sin internet con copias automáticas en tu computador y exportación a Excel"
      maxWidth="3xl"
    >
      <div className="space-y-5">
        {/* Status Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-gradient-to-r from-dark-950 via-dark-900 to-dark-850 border border-slate-800">
          <div className="p-3.5 rounded-xl bg-dark-900 border border-emerald-500/30 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
              <HardDrive className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  Respaldo Local
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                  100% Offline
                </span>
              </div>
              <h4 className="text-xs font-black text-white truncate">Guardado en Disco Automático</h4>
              <p className="text-[11px] text-slate-400 truncate">
                {lastLocalBackupAt
                  ? `Última copia: ${formatDateTime(lastLocalBackupAt)}`
                  : 'Se guarda automáticamente en cada cambio'}
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-dark-900 border border-cyan-500/30 flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                isOnline
                  ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'
                  : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
              }`}
            >
              {isOnline ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                  Conexión
                </span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                    isOnline ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {isOnline ? 'Con Internet' : 'Sin Internet (Local OK)'}
                </span>
              </div>
              <h4 className="text-xs font-black text-white">
                {isExternalCloud
                  ? isOnline
                    ? cloudSyncStatus === 'synced'
                      ? 'Local + Nube al Día'
                      : 'Sincronizando con Nube'
                    : 'Guardado Local (Pendiente Nube)'
                  : 'Modo 100% Local Activado'}
              </h4>
              <p className="text-[11px] text-slate-400">
                {isExternalCloud
                  ? 'Al volver el internet sincroniza solo'
                  : `Copia automática cada ${cloudConfig.syncIntervalMinutes || 3} min`}
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2">
          {[
            { id: 'flow', label: 'Respaldo Local y Excel', icon: <Layers className="w-4 h-4" /> },
            {
              id: 'snapshots',
              label: `Historial en Disco (${localBackups.length || cloudSnapshots.length})`,
              icon: <History className="w-4 h-4" />,
            },
            { id: 'settings', label: 'Frecuencia y Nube Opcional', icon: <Settings className="w-4 h-4" /> },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === tab.id
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {activeTab === 'flow' && (
          <LocalBackupFlowTab
            syncIntervalMinutes={cloudConfig.syncIntervalMinutes || 3}
            isSavingLocal={isSavingLocal}
            onManualLocalBackup={handleManualLocalBackup}
            localBackupDir={localBackupDir}
            localBackupsCount={localBackups.length}
            onOpenFolder={openLocalBackupFolder}
            onExportExcel={exportToExcel}
            onExportJson={exportToJson}
            isRestoring={isRestoring}
            onUploadJsonFile={handleUploadJsonFile}
            isExternalCloud={isExternalCloud}
            isOnline={isOnline}
            lastSyncedAt={lastSyncedAt}
            pendingChangesCount={pendingChangesCount}
            isSyncingCloud={isSyncingCloud}
            onSyncNow={() => syncToCloud(false)}
          />
        )}

        {activeTab === 'snapshots' && (
          <BackupSnapshotsTab
            localBackups={localBackups}
            cloudSnapshots={cloudSnapshots}
            onRefresh={refreshLocalBackups}
            onSelectRestore={setBackupToRestore}
          />
        )}

        {activeTab === 'settings' && (
          <BackupSettingsTab
            provider={provider}
            onProviderChange={setProvider}
            syncIntervalMinutes={syncIntervalMinutes}
            onSyncIntervalChange={setSyncIntervalMinutes}
            endpointUrl={endpointUrl}
            onEndpointUrlChange={setEndpointUrl}
            apiKey={apiKey}
            onApiKeyChange={setApiKey}
            autoSync={autoSync}
            onAutoSyncChange={setAutoSync}
            onSubmit={handleSaveSettings}
          />
        )}

        {backupToRestore && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 space-y-3">
            <div className="flex items-start gap-2.5 text-xs">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-amber-300">
                  ¿Restaurar la base de datos desde "{backupToRestore.fileName}"?
                </p>
                <p className="text-slate-300 mt-0.5">
                  Esto cargará los clientes, pagos, asistencias y precios tal como estaban el{' '}
                  <strong>{formatDateTime(backupToRestore.modifiedAt)}</strong>.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBackupToRestore(null)}
                className="px-3 py-1.5 rounded-xl text-xs text-slate-400 hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isRestoring}
                onClick={handleConfirmRestoreDiskBackup}
                className="px-4 py-1.5 rounded-xl bg-amber-500 text-dark-950 font-extrabold text-xs"
              >
                {isRestoring ? 'Restaurando...' : 'Sí, Restaurar Este Respaldo'}
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
