import React, { useState } from 'react';
import { ShieldCheck, Lock, Key, LogOut, CheckCircle2, AlertCircle } from 'lucide-react';
import { Modal } from '../common/Modal';
import { useGym } from '../../context/GymContext';
import { verifyPassword } from '../../utils/crypto';

interface SecuritySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SecuritySettingsModal: React.FC<SecuritySettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { authConfig, updateAuthConfig, logout } = useGym();

  const [requireLogin, setRequireLogin] = useState(authConfig.enabled);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleToggleRequireLogin = async (enabled: boolean) => {
    setRequireLogin(enabled);
    await updateAuthConfig(enabled);
    setMessage({
      type: 'success',
      text: enabled
        ? 'Inicio de sesión activado. Se solicitará clave al abrir la app.'
        : 'Inicio de sesión desactivado. La app abrirá directamente sin pedir clave.',
    });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (newPassword.length < 4) {
      setMessage({ type: 'error', text: 'La nueva clave debe tener al menos 4 caracteres.' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'Las contraseñas nuevas no coinciden.' });
      return;
    }

    // Verify current password if a hash exists
    if (authConfig.passwordHash) {
      const isCurrentValid = await verifyPassword(currentPassword, authConfig.passwordHash);
      if (!isCurrentValid) {
        setMessage({ type: 'error', text: 'La contraseña actual no es correcta.' });
        return;
      }
    }

    await updateAuthConfig(requireLogin, newPassword);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setMessage({ type: 'success', text: '¡Contraseña actualizada exitosamente con cifrado SHA-256!' });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Ajustes de Seguridad & Autenticación"
      subtitle="Configura el acceso protegido y las contraseñas de la aplicación"
      maxWidth="lg"
    >
      <div className="space-y-6">
        {/* Toggle Login Requirement */}
        <div className="p-4 rounded-2xl bg-dark-900 border border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">Requerir Inicio de Sesión</h4>
              <p className="text-xs text-slate-400">
                {requireLogin
                  ? 'Activo: La app pedirá contraseña cada vez que se inicie.'
                  : 'Desactivado: La app abre directamente sin pedir contraseña (0 fricción).'}
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={requireLogin}
              onChange={e => handleToggleRequireLogin(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
          </label>
        </div>

        {/* Change Password Form */}
        <div className="p-4 rounded-2xl bg-dark-900 border border-slate-800">
          <div className="flex items-center gap-2 mb-4">
            <Key className="w-4 h-4 text-emerald-400" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Cambiar Contraseña Maestra
            </h4>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Contraseña Actual</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                placeholder="Ingresa la clave actual (por defecto: admin123)"
                className="w-full bg-dark-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Nueva Contraseña</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Mínimo 4 caracteres"
                  className="w-full bg-dark-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Confirmar Nueva Contraseña</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Repite la nueva clave"
                  className="w-full bg-dark-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none"
                />
              </div>
            </div>

            {message && (
              <div
                className={`p-3 rounded-xl border flex items-center gap-2 text-xs ${
                  message.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                }`}
              >
                {message.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{message.text}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-dark-950 font-bold text-xs shadow-neon-green transition-all"
            >
              Guardar Nueva Clave
            </button>
          </form>
        </div>

        {/* Lock screen now action */}
        {requireLogin && (
          <div className="pt-2 flex justify-between items-center border-t border-slate-800">
            <span className="text-xs text-slate-400">¿Quieres bloquear la pantalla ahora?</span>
            <button
              type="button"
              onClick={() => {
                onClose();
                logout();
              }}
              className="px-3.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Bloquear / Cerrar Sesión</span>
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
};
