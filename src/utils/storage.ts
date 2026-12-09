/**
 * Safe localStorage persistence helpers (never throws on quota or restricted environments).
 */
export const safeStorageGet = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch (err) {
    console.warn('Error leyendo de localStorage:', key, err);
    return null;
  }
};

export const safeStorageSet = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    console.warn('Error guardando en localStorage:', key, err);
  }
};

export const safeStorageRemove = (key: string): void => {
  try {
    localStorage.removeItem(key);
  } catch (err) {
    console.warn('Error eliminando de localStorage:', key, err);
  }
};

export const loadJsonFromStorage = <T>(
  key: string,
  fallback: T,
  transform?: (parsed: T) => T
): T => {
  const raw = safeStorageGet(key);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as T;
    return transform ? transform(parsed) : parsed;
  } catch {
    return fallback;
  }
};
