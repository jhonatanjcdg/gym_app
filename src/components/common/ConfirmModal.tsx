import React from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  subtitle?: string;
  message: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
}

/**
 * Reusable Electron-safe confirmation modal (avoids native window.confirm focus glitches).
 */
export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  subtitle,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'danger',
}) => {
  const buttonStyle =
    variant === 'danger'
      ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white'
      : variant === 'warning'
      ? 'bg-gradient-to-r from-amber-500 to-orange-400 text-dark-950'
      : 'bg-gradient-to-r from-emerald-500 to-teal-400 text-dark-950 shadow-neon-green';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} subtitle={subtitle} maxWidth="sm">
      <div className="space-y-4">
        <div
          className={`p-3.5 rounded-xl border text-xs text-slate-300 flex items-start gap-2.5 ${
            variant === 'danger'
              ? 'bg-rose-500/10 border-rose-500/30'
              : variant === 'warning'
              ? 'bg-amber-500/10 border-amber-500/30'
              : 'bg-emerald-500/10 border-emerald-500/30'
          }`}
        >
          <AlertTriangle
            className={`w-4 h-4 shrink-0 mt-0.5 ${
              variant === 'danger'
                ? 'text-rose-400'
                : variant === 'warning'
                ? 'text-amber-400'
                : 'text-emerald-400'
            }`}
          />
          <div>{message}</div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`px-4 py-2 rounded-xl font-extrabold text-xs hover:brightness-110 flex items-center gap-1.5 ${buttonStyle}`}
          >
            {variant === 'danger' && <Trash2 className="w-3.5 h-3.5" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
