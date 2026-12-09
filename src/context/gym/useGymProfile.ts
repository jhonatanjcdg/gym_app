import { useState, useCallback, useEffect } from 'react';
import { GymProfileConfig } from '../../types';
import { DEFAULT_GYM_PROFILE, STORAGE_KEYS } from '../../config/storageKeys';
import { safeStorageGet, safeStorageSet } from '../../utils/storage';

function loadInitialGymProfile(): GymProfileConfig {
  const saved = safeStorageGet(STORAGE_KEYS.gymProfile);
  if (!saved) return DEFAULT_GYM_PROFILE;

  try {
    const parsed = JSON.parse(saved) as Partial<GymProfileConfig>;
    const merged: GymProfileConfig = { ...DEFAULT_GYM_PROFILE, ...parsed };

    // One-time upgrade from legacy default $20.000 daily pass -> $4.000 & $6.000 custom class
    if (parsed.priceDefaultsVersion !== 2) {
      if (!parsed.defaultDailyPassPrice || parsed.defaultDailyPassPrice === 20000) {
        merged.defaultDailyPassPrice = 4000;
      }
      if (!parsed.defaultCustomClassPrice) {
        merged.defaultCustomClassPrice = 6000;
      }
      merged.priceDefaultsVersion = 2;
      safeStorageSet(STORAGE_KEYS.gymProfile, JSON.stringify(merged));
    }

    return merged;
  } catch {
    return DEFAULT_GYM_PROFILE;
  }
}

export function useGymProfile(onLocalChange: () => void) {
  const [gymProfile, setGymProfile] = useState<GymProfileConfig>(loadInitialGymProfile);

  // Sync window/browser title automatically with the gym's registered commercial name
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const displayName = (gymProfile.name || DEFAULT_GYM_PROFILE.name).trim();
      document.title = `${displayName} | Gestión de Gimnasio 100% Offline`;
    }
  }, [gymProfile.name]);

  const updateGymProfile = useCallback(
    (config: Partial<GymProfileConfig>) => {
      setGymProfile(prev => {
        const updated = { ...prev, ...config };
        safeStorageSet(STORAGE_KEYS.gymProfile, JSON.stringify(updated));
        return updated;
      });
      onLocalChange();
    },
    [onLocalChange]
  );

  return { gymProfile, setGymProfile, updateGymProfile };
}
