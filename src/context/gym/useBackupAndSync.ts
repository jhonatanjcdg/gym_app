import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Member,
  CheckInRecord,
  Product,
  Transaction,
  AnthropometryRecord,
  WorkoutRoutine,
  GroupClass,
  GymEquipment,
  GymProfileConfig,
  LocalBackupFileInfo,
} from '../../types';
import { getElectronAPI } from '../../types/electron';
import { STORAGE_KEYS } from '../../config/storageKeys';
import { safeStorageGet, safeStorageRemove, safeStorageSet } from '../../utils/storage';
import {
  SEED_MEMBERS,
  SEED_CHECKINS,
  SEED_PRODUCTS,
  SEED_TRANSACTIONS,
  SEED_ANTHROPOMETRY,
  SEED_ROUTINES,
  SEED_CLASSES,
  SEED_EQUIPMENT,
} from '../../data/seedData';
import {
  exportGymToExcel,
  exportGymToJson,
  FullGymBackupData,
} from '../../utils/excel';
import {
  CloudSnapshot,
  CloudConfig,
  getCloudConfig,
  saveCloudConfig,
  getCloudSnapshots,
  executeCloudSync,
  recordBackupSnapshot,
} from '../../services/cloudSync';
import { ShowToastFn } from './types';

interface UseBackupAndSyncDeps {
  members: Member[];
  setMembers: React.Dispatch<React.SetStateAction<Member[]>>;
  checkIns: CheckInRecord[];
  setCheckIns: React.Dispatch<React.SetStateAction<CheckInRecord[]>>;
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  transactions: Transaction[];
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  anthropometry: AnthropometryRecord[];
  setAnthropometry: React.Dispatch<React.SetStateAction<AnthropometryRecord[]>>;
  routines: WorkoutRoutine[];
  setRoutines: React.Dispatch<React.SetStateAction<WorkoutRoutine[]>>;
  classes: GroupClass[];
  setClasses: React.Dispatch<React.SetStateAction<GroupClass[]>>;
  equipment: GymEquipment[];
  setEquipment: React.Dispatch<React.SetStateAction<GymEquipment[]>>;
  gymProfile: GymProfileConfig;
  setGymProfile: React.Dispatch<React.SetStateAction<GymProfileConfig>>;
  showToast: ShowToastFn;
}

export function useBackupAndSync({
  members,
  setMembers,
  checkIns,
  setCheckIns,
  products,
  setProducts,
  transactions,
  setTransactions,
  anthropometry,
  setAnthropometry,
  routines,
  setRoutines,
  classes,
  setClasses,
  equipment,
  setEquipment,
  gymProfile,
  setGymProfile,
  showToast,
}: UseBackupAndSyncDeps) {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [cloudConfig, setCloudConfigState] = useState<CloudConfig>(() => getCloudConfig());
  const [cloudSnapshots, setCloudSnapshots] = useState<CloudSnapshot[]>(() => getCloudSnapshots());
  const [isSyncingCloud, setIsSyncingCloud] = useState<boolean>(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    'synced' | 'local_only' | 'pending' | 'syncing' | 'error'
  >('synced');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() => {
    const snaps = getCloudSnapshots();
    return snaps[0]?.timestamp || null;
  });
  const [lastLocalBackupAt, setLastLocalBackupAt] = useState<string | null>(() =>
    safeStorageGet(STORAGE_KEYS.lastLocalBackup)
  );
  const [localBackupDir, setLocalBackupDir] = useState<string | null>(null);
  const [localBackups, setLocalBackups] = useState<LocalBackupFileInfo[]>([]);
  const [pendingChangesCount, setPendingChangesCount] = useState<number>(0);
  const dirtySinceSnapshotRef = useRef<boolean>(false);

  // Track real-time browser online/offline state
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const recordLocalChange = useCallback(() => {
    dirtySinceSnapshotRef.current = true;
    setPendingChangesCount(prev => prev + 1);
    setCloudSyncStatus(prev => (prev === 'syncing' ? prev : 'pending'));
  }, []);

  // Keep ref to latest full DB snapshot so timers & window close handlers never read stale closures
  const latestPayloadRef = useRef<FullGymBackupData>({
    members,
    transactions,
    checkIns,
    products,
    equipment,
    anthropometry,
    routines,
    classes,
    gymProfile,
    exportDate: new Date().toISOString(),
    version: '1.1.0',
  });
  latestPayloadRef.current = {
    members,
    transactions,
    checkIns,
    products,
    equipment,
    anthropometry,
    routines,
    classes,
    gymProfile,
    exportDate: new Date().toISOString(),
    version: '1.1.0',
  };

  const refreshLocalBackups = useCallback(async () => {
    const api = getElectronAPI();
    if (!api) return;
    try {
      if (api.getBackupDir) {
        const dir = await api.getBackupDir();
        if (dir) setLocalBackupDir(dir);
      }
      if (api.listLocalBackups) {
        const res = await api.listLocalBackups();
        if (res?.success && Array.isArray(res.files)) {
          setLocalBackups(res.files);
          if (res.backupDir) setLocalBackupDir(res.backupDir);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const restoreFromBackup = useCallback(
    (backup: FullGymBackupData) => {
      if (Array.isArray(backup.members)) setMembers(backup.members);
      if (Array.isArray(backup.transactions)) setTransactions(backup.transactions);
      if (Array.isArray(backup.checkIns)) setCheckIns(backup.checkIns);
      if (Array.isArray(backup.products)) setProducts(backup.products);
      if (Array.isArray(backup.equipment)) setEquipment(backup.equipment);
      if (Array.isArray(backup.anthropometry)) setAnthropometry(backup.anthropometry);
      if (Array.isArray(backup.routines)) setRoutines(backup.routines);
      if (Array.isArray(backup.classes)) setClasses(backup.classes);
      if (backup.gymProfile && typeof backup.gymProfile === 'object') {
        setGymProfile(prev => {
          const merged = { ...prev, ...backup.gymProfile };
          safeStorageSet(STORAGE_KEYS.gymProfile, JSON.stringify(merged));
          return merged;
        });
      }

      setPendingChangesCount(0);
      setCloudSyncStatus('synced');
      showToast(
        'success',
        'Base de Datos Restaurada',
        'Todos los clientes, pagos, precios y registros se restauraron correctamente.'
      );
    },
    [
      setMembers,
      setTransactions,
      setCheckIns,
      setProducts,
      setEquipment,
      setAnthropometry,
      setRoutines,
      setClasses,
      setGymProfile,
      showToast,
    ]
  );

  const createLocalBackupNow = useCallback(
    async (silent: boolean = false): Promise<boolean> => {
      const payload = latestPayloadRef.current;
      const jsonStr = JSON.stringify(payload, null, 2);
      const api = getElectronAPI();

      if (api?.saveAutoBackup) {
        try {
          const res = await api.saveAutoBackup(jsonStr, {
            createSnapshot: true,
            label: silent ? 'auto' : 'manual',
          });
          if (res?.success) {
            const ts = res.savedAt || new Date().toISOString();
            setLastLocalBackupAt(ts);
            safeStorageSet(STORAGE_KEYS.lastLocalBackup, ts);
            if (res.backupDir) setLocalBackupDir(res.backupDir);
            dirtySinceSnapshotRef.current = false;
            recordBackupSnapshot(payload, 'Respaldo Local en Disco', 'Guardado Local');
            setCloudSnapshots(getCloudSnapshots());
            await refreshLocalBackups();
            if (cloudConfig.provider === 'local_disk' || cloudConfig.provider === 'titan_vault') {
              setPendingChangesCount(0);
              setCloudSyncStatus('synced');
              setLastSyncedAt(ts);
            }
            if (!silent) {
              showToast(
                'success',
                'Respaldo Local Creado 💾',
                `Copia guardada en ${res.backupDir || 'Respaldos_Gym'}.`
              );
            }
            return true;
          }
        } catch {
          // fallback below
        }
      }

      // Browser fallback
      const ts = new Date().toISOString();
      setLastLocalBackupAt(ts);
      safeStorageSet(STORAGE_KEYS.lastLocalBackup, ts);
      recordBackupSnapshot(payload, 'Respaldo Local del Navegador', 'Guardado Local');
      setCloudSnapshots(getCloudSnapshots());
      dirtySinceSnapshotRef.current = false;
      if (!silent) {
        exportGymToJson(payload);
        showToast('success', 'Respaldo Local Descargado', 'Se descargó la copia completa en formato JSON.');
      }
      return true;
    },
    [cloudConfig.provider, refreshLocalBackups, showToast]
  );

  const restoreLocalBackupFile = useCallback(
    async (filePath: string): Promise<boolean> => {
      const api = getElectronAPI();
      if (!api?.readLocalBackup) return false;
      try {
        const res = await api.readLocalBackup(filePath);
        if (res?.success && res.data) {
          restoreFromBackup(res.data);
          return true;
        }
        showToast('error', 'No se pudo leer el respaldo', res?.error || 'Archivo dañado o inválido.');
        return false;
      } catch {
        showToast('error', 'Error al Restaurar', 'No fue posible cargar ese respaldo local.');
        return false;
      }
    },
    [restoreFromBackup, showToast]
  );

  const openLocalBackupFolder = useCallback(async () => {
    const api = getElectronAPI();
    if (api?.openBackupFolder) {
      await api.openBackupFolder();
    } else {
      showToast('info', 'Carpeta de Respaldos', 'Usa el botón Descargar JSON o Excel para guardar en tu PC.');
    }
  }, [showToast]);

  const resetToSeedData = useCallback(() => {
    safeStorageRemove(STORAGE_KEYS.productionCleared);
    safeStorageRemove(STORAGE_KEYS.members);
    safeStorageRemove(STORAGE_KEYS.checkins);
    safeStorageRemove(STORAGE_KEYS.products);
    safeStorageRemove(STORAGE_KEYS.transactions);
    safeStorageRemove(STORAGE_KEYS.anthropometry);
    safeStorageRemove(STORAGE_KEYS.routines);
    safeStorageRemove(STORAGE_KEYS.classes);
    safeStorageRemove(STORAGE_KEYS.equipment);

    setMembers(SEED_MEMBERS);
    setCheckIns(SEED_CHECKINS);
    setProducts(SEED_PRODUCTS);
    setTransactions(SEED_TRANSACTIONS);
    setAnthropometry(SEED_ANTHROPOMETRY);
    setRoutines(SEED_ROUTINES);
    setClasses(SEED_CLASSES);
    setEquipment(SEED_EQUIPMENT);

    setPendingChangesCount(0);
    setCloudSyncStatus('synced');
    showToast('success', 'Datos de Ejemplo Cargados', 'Se han cargado los datos de demostración comercial.');
  }, [
    setMembers,
    setCheckIns,
    setProducts,
    setTransactions,
    setAnthropometry,
    setRoutines,
    setClasses,
    setEquipment,
    showToast,
  ]);

  const clearDatabaseForProduction = useCallback(() => {
    setMembers([]);
    setCheckIns([]);
    setTransactions([]);
    setAnthropometry([]);
    setRoutines([]);
    setClasses([]);
    setEquipment([]);
    setProducts([]);

    safeStorageSet(STORAGE_KEYS.productionCleared, 'true');
    safeStorageSet(STORAGE_KEYS.members, JSON.stringify([]));
    safeStorageSet(STORAGE_KEYS.checkins, JSON.stringify([]));
    safeStorageSet(STORAGE_KEYS.transactions, JSON.stringify([]));
    safeStorageSet(STORAGE_KEYS.anthropometry, JSON.stringify([]));
    safeStorageSet(STORAGE_KEYS.routines, JSON.stringify([]));
    safeStorageSet(STORAGE_KEYS.classes, JSON.stringify([]));
    safeStorageSet(STORAGE_KEYS.equipment, JSON.stringify([]));
    safeStorageSet(STORAGE_KEYS.products, JSON.stringify([]));

    const api = getElectronAPI();
    if (api?.saveAutoBackup) {
      const cleanPayload: FullGymBackupData = {
        members: [],
        transactions: [],
        checkIns: [],
        products: [],
        equipment: [],
        anthropometry: [],
        routines: [],
        classes: [],
        gymProfile,
        exportDate: new Date().toISOString(),
        version: '1.1.0',
      };
      api.saveAutoBackup(JSON.stringify(cleanPayload, null, 2), {
        createSnapshot: true,
        label: 'inicio_produccion',
      });
    }

    setPendingChangesCount(0);
    setCloudSyncStatus('synced');
    showToast('success', 'Modo Producción Activado', 'Base de datos limpia y lista para registrar clientes reales.');
  }, [
    gymProfile,
    setMembers,
    setCheckIns,
    setTransactions,
    setAnthropometry,
    setRoutines,
    setClasses,
    setEquipment,
    setProducts,
    showToast,
  ]);

  const exportToExcel = useCallback(() => {
    exportGymToExcel(latestPayloadRef.current);
    showToast(
      'success',
      'Excel Generado con Éxito',
      'Se descargó el libro completo de Excel con clientes, caja, asistencias e inventario.'
    );
  }, [showToast]);

  const exportToJson = useCallback(() => {
    exportGymToJson(latestPayloadRef.current);
    showToast('success', 'Copia de Seguridad JSON', 'Archivo de respaldo local descargado.');
  }, [showToast]);

  const syncToCloud = useCallback(
    async (silent: boolean = false): Promise<boolean> => {
      setIsSyncingCloud(true);
      setCloudSyncStatus('syncing');

      const payload = latestPayloadRef.current;

      // Step 1: Always guarantee fresh local disk backup first
      const api = getElectronAPI();
      if (api?.saveAutoBackup) {
        try {
          const diskRes = await api.saveAutoBackup(JSON.stringify(payload, null, 2), {
            createSnapshot: !silent,
            label: silent ? 'sync' : 'respaldo',
          });
          if (diskRes?.success) {
            const ts = diskRes.savedAt || new Date().toISOString();
            setLastLocalBackupAt(ts);
            safeStorageSet(STORAGE_KEYS.lastLocalBackup, ts);
            if (diskRes.backupDir) setLocalBackupDir(diskRes.backupDir);
            dirtySinceSnapshotRef.current = false;
          }
        } catch {
          // continue
        }
      }

      // Step 2: Execute local/cloud sync engine
      try {
        const result = await executeCloudSync(payload, cloudConfig);
        setIsSyncingCloud(false);
        setCloudSnapshots(getCloudSnapshots());
        await refreshLocalBackups();

        const isExternalCloud = cloudConfig.provider === 'supabase' || cloudConfig.provider === 'webhook';
        if (result.offlineOnly && isExternalCloud) {
          setCloudSyncStatus('local_only');
          if (!silent) {
            showToast('info', 'Respaldo Local Seguro 💾', result.message);
          }
          return true;
        }

        setCloudSyncStatus('synced');
        setLastSyncedAt(result.snapshot.timestamp);
        setPendingChangesCount(0);
        if (!silent) {
          showToast(
            'success',
            isExternalCloud ? 'Sincronizado Local + Nube ☁️' : 'Respaldo Local al Día 💾',
            result.message
          );
        }
        return true;
      } catch {
        setIsSyncingCloud(false);
        setCloudSyncStatus('local_only');
        if (!silent) {
          showToast('info', 'Respaldo Local Guardado', 'Sin conexión a la nube: tus datos están protegidos localmente.');
        }
        return false;
      }
    },
    [cloudConfig, refreshLocalBackups, showToast]
  );

  const updateCloudConfig = useCallback(
    (config: CloudConfig) => {
      setCloudConfigState(config);
      saveCloudConfig(config);
      showToast('info', 'Configuración Guardada', 'Preferencias de respaldo y sincronización actualizadas.');
    },
    [showToast]
  );

  // Startup: list local backup directory + auto-recover DB if localStorage was wiped
  useEffect(() => {
    const api = getElectronAPI();
    if (!api) return;

    refreshLocalBackups();

    const hadLocalMembers = safeStorageGet(STORAGE_KEYS.members);
    const wasCleared = safeStorageGet(STORAGE_KEYS.productionCleared) === 'true';

    if (!hadLocalMembers && !wasCleared && api.loadLatestDb) {
      api.loadLatestDb().then(res => {
        if (res?.success && res.data && Array.isArray(res.data.members)) {
          restoreFromBackup(res.data);
          showToast(
            'success',
            'Base de Datos Recuperada Automáticamente',
            'Se restauraron tus datos guardados desde Respaldos_Gym.'
          );
        }
      });
    }
  }, []);

  // Auto-sync when changes happen or when internet reconnects
  useEffect(() => {
    if (!cloudConfig.autoSync || pendingChangesCount === 0 || isSyncingCloud) return;

    const isExternalCloud = cloudConfig.provider === 'supabase' || cloudConfig.provider === 'webhook';
    if (isExternalCloud && !isOnline) {
      setCloudSyncStatus('local_only');
      return;
    }

    const timer = setTimeout(() => {
      syncToCloud(true);
    }, 3500);

    return () => clearTimeout(timer);
  }, [pendingChangesCount, cloudConfig.autoSync, cloudConfig.provider, isOnline]);

  // Frequent Automatic Local Disk Mirror (800ms after ANY change — 100% offline)
  useEffect(() => {
    const api = getElectronAPI();
    if (!api?.saveAutoBackup) return;

    const timer = setTimeout(async () => {
      try {
        const res = await api.saveAutoBackup(JSON.stringify(latestPayloadRef.current, null, 2), {
          createSnapshot: false,
        });
        if (res?.success) {
          const ts = res.savedAt || new Date().toISOString();
          setLastLocalBackupAt(ts);
          safeStorageSet(STORAGE_KEYS.lastLocalBackup, ts);
          if (res.backupDir) setLocalBackupDir(res.backupDir);
          if (cloudConfig.provider === 'local_disk' || cloudConfig.provider === 'titan_vault') {
            setPendingChangesCount(0);
            setCloudSyncStatus('synced');
          }
        }
      } catch {
        // ignore
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [members, transactions, checkIns, products, equipment, anthropometry, routines, classes, gymProfile]);

  // Periodic Rotating Local Backup Snapshots + Guaranteed Clean Backup on App Close
  useEffect(() => {
    const api = getElectronAPI();
    if (!api?.saveAutoBackup) return;

    api.onRequestBackup(async () => {
      try {
        await api.saveAutoBackup(JSON.stringify(latestPayloadRef.current, null, 2), {
          createSnapshot: true,
          label: 'cierre',
        });
      } finally {
        api.notifyBackupDone?.();
      }
    });

    const intervalMs = Math.max(2, cloudConfig.syncIntervalMinutes || 3) * 60 * 1000;
    const periodicTimer = setInterval(async () => {
      if (!dirtySinceSnapshotRef.current) return;
      try {
        const res = await api.saveAutoBackup(JSON.stringify(latestPayloadRef.current, null, 2), {
          createSnapshot: true,
          label: 'auto',
        });
        if (res?.success) {
          const ts = res.savedAt || new Date().toISOString();
          setLastLocalBackupAt(ts);
          safeStorageSet(STORAGE_KEYS.lastLocalBackup, ts);
          dirtySinceSnapshotRef.current = false;
          refreshLocalBackups();
        }
      } catch {
        // ignore
      }
    }, intervalMs);

    return () => clearInterval(periodicTimer);
  }, [cloudConfig.syncIntervalMinutes, refreshLocalBackups]);

  return {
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
    recordLocalChange,
    exportToExcel,
    exportToJson,
    restoreFromBackup,
    syncToCloud,
    updateCloudConfig,
    createLocalBackupNow,
    refreshLocalBackups,
    restoreLocalBackupFile,
    openLocalBackupFolder,
    resetToSeedData,
    clearDatabaseForProduction,
  };
}
