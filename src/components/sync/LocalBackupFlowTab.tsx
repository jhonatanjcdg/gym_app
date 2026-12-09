import React, { useRef } from 'react';
import {
  CloudUpload,
  Download,
  FileSpreadsheet,
  FolderOpen,
  RefreshCw,
  Save,
  Upload,
} from 'lucide-react';
import { formatDateTime } from '../../utils/formatters';

interface LocalBackupFlowTabProps {
  syncIntervalMinutes: number;
  isSavingLocal: boolean;
  onManualLocalBackup: () => void;
  localBackupDir: string | null;
  localBackupsCount: number;
  onOpenFolder: () => void;
  onExportExcel: () => void;
  onExportJson: () => void;
  isRestoring: boolean;
  onUploadJsonFile: (file: File) => void;
  isExternalCloud: boolean;
  isOnline: boolean;
  lastSyncedAt: string | null;
  pendingChangesCount: number;
  isSyncingCloud: boolean;
  onSyncNow: () => void;
}

export const LocalBackupFlowTab: React.FC<LocalBackupFlowTabProps> = ({
  syncIntervalMinutes,
  isSavingLocal,
  onManualLocalBackup,
  localBackupDir,
  localBackupsCount,
  onOpenFolder,
  onExportExcel,
  onExportJson,
  isRestoring,
  onUploadJsonFile,
  isExternalCloud,
  isOnline,
  lastSyncedAt,
  pendingChangesCount,
  isSyncingCloud,
  onSyncNow,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onUploadJsonFile(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-4">
      {/* Action 1: Automatic Local Disk Backup */}
      <div className="p-5 rounded-2xl bg-dark-950 border border-emerald-500/30 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Save className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">
                1. Copia de Seguridad Local Automática (Sin Internet)
              </h4>
              <p className="text-xs text-slate-400">
                Se guarda en tu PC al instante en cada cambio, cada{' '}
                <strong>{syncIntervalMinutes} minutos</strong> y al cerrar la app.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isSavingLocal}
              onClick={onManualLocalBackup}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-dark-950 font-black text-xs shadow-neon-green flex items-center gap-1.5 transition-all active:scale-95"
            >
              <Save className={`w-4 h-4 ${isSavingLocal ? 'animate-pulse' : ''}`} />
              <span>{isSavingLocal ? 'Guardando...' : 'Respaldar Ahora'}</span>
            </button>

            {localBackupDir && (
              <button
                type="button"
                onClick={onOpenFolder}
                className="px-3 py-2.5 rounded-xl bg-dark-900 border border-slate-700 text-slate-200 hover:text-white text-xs font-bold flex items-center gap-1.5"
                title="Abrir carpeta de respaldos en Windows"
              >
                <FolderOpen className="w-4 h-4 text-cyan-400" />
                <span>Abrir Carpeta</span>
              </button>
            )}
          </div>
        </div>

        {localBackupDir && (
          <div className="p-2.5 rounded-xl bg-dark-900 border border-slate-800 text-[11px] font-mono text-slate-400 flex items-center justify-between gap-2">
            <span className="truncate">📁 {localBackupDir}</span>
            <span className="text-emerald-400 font-bold shrink-0">{localBackupsCount} archivo(s)</span>
          </div>
        )}
      </div>

      {/* Action 2: Export Excel */}
      <div className="p-5 rounded-2xl bg-dark-950 border border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">2. Descargar Reporte Completo en Excel (.xlsx)</h4>
              <p className="text-xs text-slate-400">
                Libro con 5 hojas (Clientes, Caja, Asistencias, Tienda y Equipos) — funciona 100% offline
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onExportExcel}
            className="px-4 py-2.5 rounded-xl bg-dark-900 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/15 font-bold text-xs flex items-center gap-2 transition-all active:scale-95 shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Descargar Excel</span>
          </button>
        </div>
      </div>

      {/* Action 3: Restore / Export JSON */}
      <div className="p-5 rounded-2xl bg-dark-950 border border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">
                3. Copiar a Memoria USB o Restaurar Base de Datos
              </h4>
              <p className="text-xs text-slate-400">
                Descarga el respaldo completo (incluye precios, clientes, pagos y rutinas) o carga uno guardado
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onExportJson}
              className="px-3 py-2 rounded-xl bg-dark-900 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Guardar JSON</span>
            </button>

            <input
              type="file"
              ref={fileInputRef}
              accept=".json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={isRestoring}
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-2 rounded-xl bg-purple-500/20 border border-purple-500/40 text-purple-300 hover:bg-purple-500/30 text-xs font-bold flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isRestoring ? 'Restaurando...' : 'Cargar Respaldo'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Optional Cloud Sync Bar */}
      {isExternalCloud && (
        <div className="p-4 rounded-2xl bg-dark-950 border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CloudUpload className="w-5 h-5 text-cyan-400 shrink-0" />
            <div>
              <h4 className="text-xs font-bold text-white">Sincronización en la Nube (Opcional)</h4>
              <p className="text-[11px] text-slate-400">
                {!isOnline
                  ? 'Sin internet ahora — tus datos están seguros en disco y se subirán al reconectar.'
                  : lastSyncedAt
                  ? `Última subida: ${formatDateTime(lastSyncedAt)}`
                  : `${pendingChangesCount} cambio(s) por subir`}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSyncingCloud}
            onClick={onSyncNow}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-400 text-dark-950 font-black text-xs flex items-center gap-1.5 shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCloud ? 'animate-spin' : ''}`} />
            <span>{isSyncingCloud ? 'Sincronizando...' : 'Sincronizar Ahora'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
