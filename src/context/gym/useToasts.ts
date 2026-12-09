import { useState, useCallback } from 'react';
import { ToastMessage, ShowToastFn } from './types';

export function useToasts() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast: ShowToastFn = useCallback((type, title, message) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts(prev => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return { toasts, showToast, removeToast };
}
