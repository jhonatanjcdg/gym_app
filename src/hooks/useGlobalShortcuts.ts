import { useEffect } from 'react';

interface GlobalShortcutHandlers {
  onCheckIn: () => void;
  onMembers: () => void;
  onDailyPass: () => void;
  onPos: () => void;
}

/**
 * Global keyboard shortcuts (F2 Check-in, F3 Clientes, F4 Pase/Clase, F5 Tienda POS).
 */
export function useGlobalShortcuts(handlers: GlobalShortcutHandlers) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        handlers.onCheckIn();
      } else if (e.key === 'F3') {
        e.preventDefault();
        handlers.onMembers();
      } else if (e.key === 'F4') {
        e.preventDefault();
        handlers.onDailyPass();
      } else if (e.key === 'F5') {
        e.preventDefault();
        handlers.onPos();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlers]);
}
