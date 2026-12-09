import React from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { LocalBackupFileInfo } from '../../types';
import { CloudSnapshot } from '../../services/cloudSync';
import { formatDateTime } from '../../utils/formatters';

interface BackupSnapshotsTabProps {
  localBackups: LocalBackupFileInfo[];
  cloudSnapshots: CloudSnapshot[];
  onRefresh: () => void;
  onSelectRestore: (file: LocalBackupFileInfo) => void;
}

export const BackupSnapshotsTab: React.FC<BackupSnapshotsTabProps> = ({
  localBackups,
  cloudSnapshots,
  onRefresh,
  onSelectRestore,
}) => (
  <div className="space-y-4">
    <div className="flex items-center justify-between gap-2">
      <p className="text-xs text-slate-400">
        Copias de seguridad guardadas automáticamente en tu disco (se conservan las últimas 40):
      </p>
      <button
        type="button"
        onClick={onRefresh}
        className="px-2.5 py-1 rounded-lg bg-dark-950 border border-slate-700 text-[11px] text-slate-300 hover:text-white flex items-center gap-1"
      >
        <RefreshCw className="w-3 h-3" />
        <span>Actualizar</span>
      </button>
    </div>

    {localBackups.length > 0 ? (
      <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
        {localBackups.map(file => (
          <div
            key={file.filePath}
            className="p-3 rounded-xl bg-dark-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-white font-mono truncate">{file.fileName}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  {file.category}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                {formatDateTime(file.modifiedAt)} • {(file.sizeBytes / 1024).toFixed(1)} KB
              </p>
            </div>

            <button
              type="button"
              onClick={() => onSelectRestore(file)}
              className="px-3 py-1.5 rounded-xl bg-dark-900 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/15 text-xs font-bold flex items-center gap-1.5 shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar</span>
            </button>
          </div>
        ))}
      </div>
    ) : cloudSnapshots.length > 0 ? (
      <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
        {cloudSnapshots.map(snap => (
          <div
            key={snap.id}
            className="p-3 rounded-xl bg-dark-950 border border-slate-800 flex items-center justify-between gap-3 text-xs"
          >
            <div>
              <span className="font-bold text-white font-mono">{snap.id}</span>
              <p className="text-[11px] text-slate-400 font-mono">
                {formatDateTime(snap.timestamp)} • {snap.provider}
              </p>
            </div>
            <span className="text-[11px] font-mono text-emerald-400 font-bold">
              {snap.membersCount} clientes • {(snap.fileSizeBytes / 1024).toFixed(1)} KB
            </span>
          </div>
        ))}
      </div>
    ) : (
      <div className="py-10 text-center text-xs text-slate-400 bg-dark-950 rounded-xl border border-slate-800">
        Haz clic en <strong>Respaldar Ahora</strong> para crear tu primera copia en el historial.
      </div>
    )}
  </div>
);
