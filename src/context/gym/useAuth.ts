import { useState, useCallback } from 'react';
import { AuthConfig } from '../../types';
import { STORAGE_KEYS } from '../../config/storageKeys';
import { loadJsonFromStorage, safeStorageSet } from '../../utils/storage';
import { DEFAULT_PASSWORD_HASH, hashPassword, verifyPassword } from '../../utils/crypto';

const DEFAULT_AUTH_CONFIG: AuthConfig = {
  enabled: false,
  passwordHash: DEFAULT_PASSWORD_HASH,
};

export function useAuth() {
  const [authConfig, setAuthConfig] = useState<AuthConfig>(() =>
    loadJsonFromStorage<AuthConfig>(STORAGE_KEYS.authConfig, DEFAULT_AUTH_CONFIG)
  );

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    const cfg = loadJsonFromStorage<AuthConfig>(STORAGE_KEYS.authConfig, DEFAULT_AUTH_CONFIG);
    if (!cfg.enabled) return true;
    return sessionStorage.getItem(STORAGE_KEYS.sessionActive) === 'true';
  });

  const login = useCallback(
    async (password: string): Promise<boolean> => {
      const isValid = await verifyPassword(password, authConfig.passwordHash);
      if (isValid) {
        setIsAuthenticated(true);
        sessionStorage.setItem(STORAGE_KEYS.sessionActive, 'true');
        return true;
      }
      return false;
    },
    [authConfig.passwordHash]
  );

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    sessionStorage.removeItem(STORAGE_KEYS.sessionActive);
  }, []);

  const updateAuthConfig = useCallback(
    async (enabled: boolean, newPassword?: string) => {
      let newHash = authConfig.passwordHash;
      if (newPassword && newPassword.trim()) {
        newHash = await hashPassword(newPassword);
      }
      const updated: AuthConfig = { enabled, passwordHash: newHash };
      setAuthConfig(updated);
      safeStorageSet(STORAGE_KEYS.authConfig, JSON.stringify(updated));
      if (!enabled) {
        setIsAuthenticated(true);
        sessionStorage.setItem(STORAGE_KEYS.sessionActive, 'true');
      }
    },
    [authConfig.passwordHash]
  );

  return {
    authConfig,
    isAuthenticated,
    login,
    logout,
    updateAuthConfig,
  };
}
