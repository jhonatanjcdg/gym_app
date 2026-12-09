import { useState, useEffect } from 'react';
import { loadJsonFromStorage, safeStorageSet } from '../utils/storage';

/**
 * Generic React state hook backed by safe localStorage persistence.
 */
export function usePersistedState<T>(
  storageKey: string,
  fallback: T,
  transform?: (parsed: T) => T
) {
  const [state, setState] = useState<T>(() =>
    loadJsonFromStorage<T>(storageKey, fallback, transform)
  );

  useEffect(() => {
    safeStorageSet(storageKey, JSON.stringify(state));
  }, [storageKey, state]);

  return [state, setState] as const;
}
