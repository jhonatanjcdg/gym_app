import { FullGymBackupData } from '../utils/excel';
import { LocalBackupFileInfo } from './index';

export interface ElectronBackupSaveResult {
  success: boolean;
  backupDir?: string;
  path?: string;
  liveDbPath?: string;
  savedAt?: string;
  snapshotCreated?: boolean;
  totalSnapshots?: number;
  sizeBytes?: number;
  error?: string;
}

export interface ElectronBridgeAPI {
  saveAutoBackup: (
    jsonData: string,
    options?: { createSnapshot?: boolean; label?: string }
  ) => Promise<ElectronBackupSaveResult>;
  loadLatestDb?: () => Promise<{
    success: boolean;
    data?: FullGymBackupData | null;
    filePath?: string;
    error?: string;
  }>;
  listLocalBackups?: () => Promise<{
    success: boolean;
    backupDir?: string;
    files?: LocalBackupFileInfo[];
    error?: string;
  }>;
  readLocalBackup?: (filePath: string) => Promise<{
    success: boolean;
    data?: FullGymBackupData;
    error?: string;
  }>;
  openBackupFolder?: () => Promise<{
    success: boolean;
    backupDir?: string;
    error?: string;
  }>;
  getBackupDir?: () => Promise<string>;
  notifyBackupDone?: () => void;
  onRequestBackup: (cb: () => void) => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronBridgeAPI;
  }
}

export const getElectronAPI = (): ElectronBridgeAPI | undefined => {
  if (typeof window === 'undefined') return undefined;
  return window.electronAPI;
};
