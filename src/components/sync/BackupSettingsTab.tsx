import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { CloudConfig } from '../../services/cloudSync';

interface BackupSettingsTabProps {
  provider: CloudConfig['provider'];
  onProviderChange: (p: CloudConfig['provider']) => void;
  syncIntervalMinutes: number;
  onSyncIntervalChange: (mins: number) => void;
  endpointUrl: string;
  onEndpointUrlChange: (url: string) => void;
  apiKey: string;
  onApiKeyChange: (key: string) => void;
  autoSync: boolean;
  onAutoSyncChange: (val: boolean) => void;
  onSubmit: (e: React.FormEvent) => void;
}

const PROVIDER_OPTIONS: { id: CloudConfig['provider']; label: string; desc: string }[] = [
  { id: 'local_disk', label: 'Solo Local en Disco', desc: '100% sin internet (Recomendado)' },
  { id: 'supabase', label: 'Local + Supabase', desc: 'Copia local + nube cuando hay red' },
  { id: 'webhook', label: 'Local + Servidor Propio', desc: 'Copia local + API REST propia' },
];

export const BackupSettingsTab: React.FC<BackupSettingsTabProps> = ({
  provider,
  onProviderChange,
  syncIntervalMinutes,
  onSyncIntervalChange,
  endpointUrl,
  onEndpointUrlChange,
  apiKey,
  onApiKeyChange,
  autoSync,
  onAutoSyncChange,
  onSubmit,
}) => (
  <form onSubmit={onSubmit} className="space-y-4">
    <div>
      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
        Modo de Respaldo y Sincronización
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {PROVIDER_OPTIONS.map(p => (
          <button
            key={p.id}
            type="button"
            onClick={() => onProviderChange(p.id)}
            className={`p-3 rounded-xl border text-left transition-all ${
              provider === p.id
                ? 'border-emerald-500 bg-emerald-500/15 text-white'
                : 'border-slate-800 bg-dark-950 text-slate-400'
            }`}
          >
            <div className="text-xs font-bold text-emerald-400">{p.label}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">{p.desc}</div>
          </button>
        ))}
      </div>
    </div>

    <div>
      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
        Frecuencia de Copias Automáticas en Disco
      </label>
      <select
        value={syncIntervalMinutes}
        onChange={e => onSyncIntervalChange(Number(e.target.value))}
        className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
      >
        <option value={2}>Cada 2 minutos (Máxima seguridad)</option>
        <option value={3}>Cada 3 minutos (Recomendado)</option>
        <option value={5}>Cada 5 minutos</option>
        <option value={10}>Cada 10 minutos</option>
      </select>
      <p className="text-[11px] text-slate-400 mt-1">
        Además, la base de datos en vivo se actualiza en el disco menos de 1 segundo después de cada cambio y al cerrar el programa.
      </p>
    </div>

    {(provider === 'supabase' || provider === 'webhook') && (
      <div className="space-y-3 p-4 rounded-xl bg-dark-950 border border-slate-800">
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            URL del Servidor / Proyecto Supabase
          </label>
          <input
            type="url"
            placeholder="https://tu-proyecto.supabase.co"
            value={endpointUrl}
            onChange={e => onEndpointUrlChange(e.target.value)}
            className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Clave API / Token</label>
          <input
            type="password"
            placeholder="Clave pública o token..."
            value={apiKey}
            onChange={e => onApiKeyChange(e.target.value)}
            className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono"
          />
        </div>
      </div>
    )}

    <div className="p-4 rounded-xl bg-dark-950 border border-slate-800 flex items-center justify-between">
      <div>
        <h5 className="text-xs font-bold text-white">Respaldo y Sincronización Automática</h5>
        <p className="text-[11px] text-slate-400">
          Mantiene tus datos respaldados continuamente en segundo plano sin interrumpir tu trabajo.
        </p>
      </div>
      <input
        type="checkbox"
        checked={autoSync}
        onChange={e => onAutoSyncChange(e.target.checked)}
        className="w-5 h-5 rounded accent-emerald-500 cursor-pointer"
      />
    </div>

    <div className="pt-2 flex justify-end">
      <button
        type="submit"
        className="px-5 py-2.5 rounded-xl bg-emerald-500 text-dark-950 font-bold text-xs shadow-neon-green flex items-center gap-1.5"
      >
        <CheckCircle2 className="w-4 h-4" />
        <span>Guardar Configuración</span>
      </button>
    </div>
  </form>
);
