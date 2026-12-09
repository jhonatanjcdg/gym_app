import React, { createContext, useContext, useMemo, useRef, useCallback, ReactNode } from 'react';
import { GymContextType, ToastMessage, CheckInResult } from './gym/types';
import { useToasts } from './gym/useToasts';
import { useThemeAndAudio } from './gym/useThemeAndAudio';
import { useAuth } from './gym/useAuth';
import { useGymProfile } from './gym/useGymProfile';
import { useGymDataState } from './gym/useGymDataState';
import { useMemberActions } from './gym/useMemberActions';
import { useCheckInActions } from './gym/useCheckInActions';
import { useFinanceAndStoreActions } from './gym/useFinanceAndStoreActions';
import { useOperationsActions } from './gym/useOperationsActions';
import { useBackupAndSync } from './gym/useBackupAndSync';

export type { ToastMessage, CheckInResult };

const GymContext = createContext<GymContextType | undefined>(undefined);

/**
 * Composed root provider uniting focused domain hooks (data, members, check-ins,
 * finances/POS, operations, auth, theme/audio, and offline-first local/cloud backups).
 */
export const GymProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { toasts, showToast, removeToast } = useToasts();
  const { currentRole, setCurrentRole, soundEnabled, setSoundEnabled, theme, toggleTheme } =
    useThemeAndAudio();
  const { authConfig, isAuthenticated, login, logout, updateAuthConfig } = useAuth();
  const data = useGymDataState();

  // Stable bridge so profile and domain action hooks can notify the backup engine cleanly
  const recordLocalChangeRef = useRef<() => void>(() => {});
  const recordLocalChange = useCallback(() => {
    recordLocalChangeRef.current();
  }, []);

  const { gymProfile, setGymProfile, updateGymProfile } = useGymProfile(recordLocalChange);

  const backup = useBackupAndSync({
    members: data.members,
    setMembers: data.setMembers,
    checkIns: data.checkIns,
    setCheckIns: data.setCheckIns,
    products: data.products,
    setProducts: data.setProducts,
    transactions: data.transactions,
    setTransactions: data.setTransactions,
    anthropometry: data.anthropometry,
    setAnthropometry: data.setAnthropometry,
    routines: data.routines,
    setRoutines: data.setRoutines,
    classes: data.classes,
    setClasses: data.setClasses,
    equipment: data.equipment,
    setEquipment: data.setEquipment,
    gymProfile,
    setGymProfile,
    showToast,
  });
  recordLocalChangeRef.current = backup.recordLocalChange;

  const memberActions = useMemberActions({
    members: data.members,
    setMembers: data.setMembers,
    setCheckIns: data.setCheckIns,
    setTransactions: data.setTransactions,
    setAnthropometry: data.setAnthropometry,
    gymProfile,
    showToast,
    recordLocalChange,
  });

  const checkInActions = useCheckInActions({
    members: data.members,
    setMembers: data.setMembers,
    checkIns: data.checkIns,
    setCheckIns: data.setCheckIns,
    setTransactions: data.setTransactions,
    gymProfile,
    showToast,
    recordLocalChange,
  });

  const financeActions = useFinanceAndStoreActions({
    transactions: data.transactions,
    setTransactions: data.setTransactions,
    setProducts: data.setProducts,
    setMembers: data.setMembers,
    setCheckIns: data.setCheckIns,
    showToast,
    recordLocalChange,
  });

  const operationsActions = useOperationsActions({
    setRoutines: data.setRoutines,
    setClasses: data.setClasses,
    setEquipment: data.setEquipment,
    showToast,
    recordLocalChange,
  });

  const contextValue = useMemo<GymContextType>(
    () => ({
      // Core data
      members: data.members,
      checkIns: data.checkIns,
      products: data.products,
      transactions: data.transactions,
      anthropometry: data.anthropometry,
      routines: data.routines,
      classes: data.classes,
      equipment: data.equipment,

      // UI, theme, audio & role
      currentRole,
      setCurrentRole,
      soundEnabled,
      setSoundEnabled,
      toasts,
      showToast,
      removeToast,
      theme,
      toggleTheme,

      // Security & Auth
      authConfig,
      isAuthenticated,
      login,
      logout,
      updateAuthConfig,

      // Gym profile
      gymProfile,
      updateGymProfile,

      // Member & Check-In actions
      ...memberActions,
      ...checkInActions,

      // Finance & Store actions
      ...financeActions,

      // Operations (Routines, Classes, Equipment)
      ...operationsActions,

      // Offline-first local/cloud backups & sync
      isOnline: backup.isOnline,
      isSyncingCloud: backup.isSyncingCloud,
      cloudSyncStatus: backup.cloudSyncStatus,
      lastSyncedAt: backup.lastSyncedAt,
      lastLocalBackupAt: backup.lastLocalBackupAt,
      localBackupDir: backup.localBackupDir,
      localBackups: backup.localBackups,
      pendingChangesCount: backup.pendingChangesCount,
      cloudSnapshots: backup.cloudSnapshots,
      cloudConfig: backup.cloudConfig,
      exportToExcel: backup.exportToExcel,
      exportToJson: backup.exportToJson,
      restoreFromBackup: backup.restoreFromBackup,
      syncToCloud: backup.syncToCloud,
      updateCloudConfig: backup.updateCloudConfig,
      createLocalBackupNow: backup.createLocalBackupNow,
      refreshLocalBackups: backup.refreshLocalBackups,
      restoreLocalBackupFile: backup.restoreLocalBackupFile,
      openLocalBackupFolder: backup.openLocalBackupFolder,
      resetToSeedData: backup.resetToSeedData,
      clearDatabaseForProduction: backup.clearDatabaseForProduction,
    }),
    [
      data.members,
      data.checkIns,
      data.products,
      data.transactions,
      data.anthropometry,
      data.routines,
      data.classes,
      data.equipment,
      currentRole,
      setCurrentRole,
      soundEnabled,
      setSoundEnabled,
      toasts,
      showToast,
      removeToast,
      theme,
      toggleTheme,
      authConfig,
      isAuthenticated,
      login,
      logout,
      updateAuthConfig,
      gymProfile,
      updateGymProfile,
      memberActions,
      checkInActions,
      financeActions,
      operationsActions,
      backup,
    ]
  );

  return <GymContext.Provider value={contextValue}>{children}</GymContext.Provider>;
};

export const useGym = (): GymContextType => {
  const context = useContext(GymContext);
  if (!context) {
    throw new Error('useGym must be used within a GymProvider');
  }
  return context;
};
