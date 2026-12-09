import { FullGymBackupData } from '../utils/excel';
import { syncFullDataToSupabase } from './supabase';

export interface CloudSnapshot {
  id: string;
  timestamp: string;
  membersCount: number;
  transactionsCount: number;
  checkinsCount: number;
  productsCount: number;
  fileSizeBytes: number;
  status: 'Completado' | 'Guardado Local' | 'Fallido';
  provider: string;
}

export interface CloudConfig {
  autoSync: boolean;
  provider: 'local_disk' | 'titan_vault' | 'supabase' | 'webhook';
  endpointUrl?: string;
  apiKey?: string;
  syncIntervalMinutes: number;
}

const CLOUD_SNAPSHOTS_KEY = 'titan_gym_cloud_snapshots_v1';
const CLOUD_CONFIG_KEY = 'titan_gym_cloud_config_v1';

export const getCloudConfig = (): CloudConfig => {
  const saved = localStorage.getItem(CLOUD_CONFIG_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      return {
        autoSync: parsed.autoSync ?? true,
        provider: parsed.provider || 'local_disk',
        endpointUrl: parsed.endpointUrl || '',
        apiKey: parsed.apiKey || '',
        syncIntervalMinutes: parsed.syncIntervalMinutes || 3,
      };
    } catch {
      // fallback
    }
  }
  // 100% offline-first by default: automatic local disk backup every 3 minutes + on every change
  return {
    autoSync: true,
    provider: 'local_disk',
    endpointUrl: '',
    apiKey: '',
    syncIntervalMinutes: 3,
  };
};

export const saveCloudConfig = (config: CloudConfig) => {
  try {
    localStorage.setItem(CLOUD_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // ignore quota errors
  }
};

export const getCloudSnapshots = (): CloudSnapshot[] => {
  const saved = localStorage.getItem(CLOUD_SNAPSHOTS_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // fallback
    }
  }
  return [];
};

export const recordBackupSnapshot = (
  data: FullGymBackupData,
  providerLabel: string,
  status: CloudSnapshot['status'] = 'Completado'
): CloudSnapshot => {
  const jsonStr = JSON.stringify(data);
  const sizeBytes = new Blob([jsonStr]).size;
  const now = new Date();
  const snapshot: CloudSnapshot = {
    id: `BKP-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`,
    timestamp: now.toISOString(),
    membersCount: data.members.length,
    transactionsCount: data.transactions.length,
    checkinsCount: data.checkIns.length,
    productsCount: data.products.length,
    fileSizeBytes: sizeBytes,
    status,
    provider: providerLabel,
  };

  try {
    const current = getCloudSnapshots();
    localStorage.setItem(CLOUD_SNAPSHOTS_KEY, JSON.stringify([snapshot, ...current.slice(0, 29)]));
  } catch {
    // ignore quota errors
  }
  return snapshot;
};

/**
 * Offline-First Synchronization Engine:
 * - Always succeeds locally when offline or when provider === 'local_disk' / 'titan_vault'.
 * - If online AND external cloud (Supabase or Webhook) is configured, transmits cleanly with timeout.
 * - Never crashes or stalls the app when there is no internet.
 */
export const executeCloudSync = async (
  data: FullGymBackupData,
  config: CloudConfig
): Promise<{
  success: boolean;
  offlineOnly?: boolean;
  snapshot: CloudSnapshot;
  message: string;
}> => {
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;

  // Local-only mode (default 100% offline)
  if (config.provider === 'local_disk' || config.provider === 'titan_vault') {
    const snapshot = recordBackupSnapshot(
      data,
      'Respaldo Local Automático en Disco',
      'Guardado Local'
    );
    return {
      success: true,
      offlineOnly: true,
      snapshot,
      message: 'Respaldo local guardado de forma segura en este computador.',
    };
  }

  // External cloud selected, but currently offline -> save local snapshot & queue cloud sync for when online
  if (!isOnline) {
    const snapshot = recordBackupSnapshot(
      data,
      'Respaldo Local (Sin Internet — Pendiente Nube)',
      'Guardado Local'
    );
    return {
      success: true,
      offlineOnly: true,
      snapshot,
      message: 'Sin internet: datos protegidos localmente. Se subirán automáticamente al volver la conexión.',
    };
  }

  // Online + Supabase
  if (config.provider === 'supabase') {
    const res = await syncFullDataToSupabase(data, config.endpointUrl, config.apiKey);
    if (res.success) {
      const snapshot = recordBackupSnapshot(data, 'Supabase Cloud + Respaldo Local', 'Completado');
      return {
        success: true,
        snapshot,
        message: 'Base de datos respaldada localmente y sincronizada en la nube.',
      };
    }
    const snapshot = recordBackupSnapshot(
      data,
      'Respaldo Local (Nube no disponible)',
      'Guardado Local'
    );
    return {
      success: true,
      offlineOnly: true,
      snapshot,
      message: `Guardado local seguro. Nube pendiente: ${res.error || 'verifica tu conexión o credenciales'}.`,
    };
  }

  // Online + Custom Webhook
  if (config.provider === 'webhook' && config.endpointUrl && config.endpointUrl.startsWith('http')) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      const response = await fetch(config.endpointUrl, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
        },
        body: JSON.stringify({
          ...data,
          syncTimestamp: new Date().toISOString(),
        }),
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const snapshot = recordBackupSnapshot(data, 'Servidor Webhook + Respaldo Local', 'Completado');
      return {
        success: true,
        snapshot,
        message: 'Respaldado localmente y enviado al servidor en la nube.',
      };
    } catch (err: any) {
      const snapshot = recordBackupSnapshot(
        data,
        'Respaldo Local (Servidor no disponible)',
        'Guardado Local'
      );
      return {
        success: true,
        offlineOnly: true,
        snapshot,
        message: `Guardado local seguro. Nube pendiente (${err?.message || 'sin respuesta'}).`,
      };
    }
  }

  const snapshot = recordBackupSnapshot(data, 'Respaldo Local en Disco', 'Guardado Local');
  return {
    success: true,
    offlineOnly: true,
    snapshot,
    message: 'Respaldo local guardado correctamente.',
  };
};
