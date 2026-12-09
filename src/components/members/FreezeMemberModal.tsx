import React, { useState } from 'react';
import { Snowflake, Calendar, AlertCircle, Play } from 'lucide-react';
import { Modal } from '../common/Modal';
import { useGym } from '../../context/GymContext';
import { Member } from '../../types';
import { formatDate, getDaysRemaining } from '../../utils/formatters';

interface FreezeMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  member: Member | null;
}

export const FreezeMemberModal: React.FC<FreezeMemberModalProps> = ({
  isOpen,
  onClose,
  member,
}) => {
  const { freezeMembership, resumeMembership } = useGym();
  const [reason, setReason] = useState('Incapacidad médica / Lesión');

  if (!member) return null;

  const isFrozen = member.status === 'congelado';
  const isCannotFreeze =
    !isFrozen &&
    (member.status === 'vencido' ||
      getDaysRemaining(member.endDate) < 0 ||
      member.planType === 'diario');

  const handleAction = () => {
    if (isFrozen) {
      resumeMembership(member.id);
    } else {
      freezeMembership(member.id, reason);
    }
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isFrozen ? 'Reanudar Membresía Pausada' : 'Congelar / Pausar Membresía'}
      subtitle={`${member.name} • Cédula: ${member.documentId}`}
      maxWidth="md"
    >
      <div className="space-y-4">
        {isFrozen ? (
          // Reanudar membresía
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-start gap-3">
              <Snowflake className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-300 space-y-1">
                <p className="font-bold text-white">Esta membresía está actualmente CONGELADA.</p>
                <p>Fecha de pausa: <strong>{member.frozenAt ? formatDate(member.frozenAt) : 'Reciente'}</strong></p>
                {member.freezeReason && <p>Motivo: <em>"{member.freezeReason}"</em></p>}
                <p className="text-emerald-400 font-semibold pt-1">
                  Al reanudarla hoy, el sistema calculará los días transcurridos y extenderá la fecha de vencimiento automáticamente para que el socio no pierda ni un solo día.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleAction}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-dark-950 font-bold text-xs shadow-neon-green hover:brightness-110 active:scale-95 transition-all flex items-center gap-2"
              >
                <Play className="w-4 h-4 fill-dark-950" />
                <span>Reanudar Membresía Ahora</span>
              </button>
            </div>
          </div>
        ) : (
          // Congelar membresía
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-dark-950 border border-slate-800 text-xs space-y-2">
              <div className="flex justify-between text-slate-400">
                <span>Plan Actual:</span>
                <strong className="text-white capitalize">{member.planType}</strong>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Vencimiento Actual:</span>
                <strong className="text-white">{formatDate(member.endDate)}</strong>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Motivo del Congelamiento *
              </label>
              <select
                value={reason}
                onChange={e => setReason(e.target.value)}
                className="w-full bg-dark-950 border border-slate-700 focus:border-cyan-500 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
              >
                <option value="Incapacidad médica / Lesión">Incapacidad médica / Lesión</option>
                <option value="Viaje de trabajo o estudio">Viaje de trabajo o estudio</option>
                <option value="Motivos personales / Fuerza mayor">Motivos personales / Fuerza mayor</option>
                <option value="Vacaciones familiares">Vacaciones familiares</option>
                <option value="Otro motivo justificado">Otro motivo justificado</option>
              </select>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {isCannotFreeze
                  ? 'No se puede congelar este plan porque ya está vencido o es un pase de un solo día. Renueva primero la membresía del socio.'
                  : 'Mientras esté congelado, el socio tendrá pausado su plan en el control de asistencia. Cuando regrese, se reactiva y se extiende su vigencia.'}
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isCannotFreeze}
                onClick={handleAction}
                className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500 text-dark-950 font-bold text-xs shadow-neon-cyan active:scale-95 transition-all flex items-center gap-2"
              >
                <Snowflake className="w-4 h-4" />
                <span>Pausar Membresía</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
