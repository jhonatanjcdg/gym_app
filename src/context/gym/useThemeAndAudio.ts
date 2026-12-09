import { useState, useEffect, useCallback } from 'react';
import { UserRole } from '../../types';
import { STORAGE_KEYS } from '../../config/storageKeys';
import { safeStorageGet, safeStorageSet } from '../../utils/storage';
import { setSoundEnabled as setAudioSoundEnabled } from '../../utils/audio';

export function useThemeAndAudio() {
  const [currentRole, setCurrentRole] = useState<UserRole>('admin');

  // Sound state persisted in localStorage
  const [soundEnabled, setSoundState] = useState<boolean>(() => {
    const saved = safeStorageGet(STORAGE_KEYS.soundEnabled);
    const initial = saved === null ? true : saved === 'true';
    setAudioSoundEnabled(initial);
    return initial;
  });

  const setSoundEnabled = useCallback((enabled: boolean) => {
    setSoundState(enabled);
    setAudioSoundEnabled(enabled);
    safeStorageSet(STORAGE_KEYS.soundEnabled, String(enabled));
  }, []);

  // Theme state (Dark & Light) persisted in localStorage
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = safeStorageGet(STORAGE_KEYS.theme);
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  });

  useEffect(() => {
    safeStorageSet(STORAGE_KEYS.theme, theme);
    if (theme === 'light') {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return {
    currentRole,
    setCurrentRole,
    soundEnabled,
    setSoundEnabled,
    theme,
    toggleTheme,
  };
}
