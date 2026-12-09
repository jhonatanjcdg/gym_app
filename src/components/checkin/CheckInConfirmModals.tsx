import React from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { CheckInRecord, Member } from '../../types';
import { formatDateTime } from '../../utils/formatters';
import { Modal } from '../common/Modal';

interface DoubleEntryConfirmModalProps {
  candidate: Member | null;
  onClose: () => void;
  onConfirm: (member: Member) => void;
}

export const DoubleEntryConfirmModal: React.FC<DoubleEntryConfirmModalProps> = ({
  candidate,
  onClose,
  onConfirm,
}) => {
  if (!candidate) return null;

  return (
    <Modal
      isOpen={!!candidate}
      onClose={onClose}
      title="⚠️ Cliente Ya Ingresó Hoy"
      subtitle={candidate.name}
      maxWidth="sm"
    >
      <div className="space-y-4">
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-slate-300">
          {candidate.planType === 'tiquetera' ? (
            <>
              <strong>{candidate.name}</strong> ya registró una entrada hoy. Si confirmas un segundo ingreso, se le
              descontará <strong>1 entrada adicional</strong> de su tiquetera.
            </>
          ) : (
            <>
              <strong>{candidate.name}</strong> ya tiene su asistencia registrada el día de hoy. ¿Deseas confirmar otro
              ingreso adicional?
            </>
          )}
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onConfirm(candidate)}
            className="px-4 py-2 rounded-xl bg-emerald-500 text-dark-950 font-extrabold text-xs shadow-neon-green"
          >
            Sí, Confirmar Segundo Ingreso
          </button>
        </div>
      </div>
    </Modal>
  );
};

interface AnnulCheckInModalProps {
  record: CheckInRecord | null;
  onClose: () => void;
  onConfirmAnnul: (record: CheckInRecord) => void;
}

export const AnnulCheckInModal: React.FC<AnnulCheckInModalProps> = ({
  record,
  onClose,
  onConfirmAnnul,
}) => {
  if (!record) return null;

  const warningText = record.rollback?.createdNewMember
    ? `⚠️ Este cliente (${record.memberName}) fue recién registrado con esta entrada: al anular se BORRARÁ al cliente de la lista, se eliminará su entrada del historial${record.rollback.transactionId ? ' y se revertirá el cobro en caja' : ''}.`
    : record.rollback?.kind === 'pay_later' || record.reason?.toUpperCase().includes('PAGA DESPUÉS')
    ? 'Se eliminará este registro del historial, se revertirá el saldo pendiente anotado y se restaurará el plan anterior del cliente.'
    : record.rollback?.kind === 'daily_pass' || record.rollback?.kind === 'custom_class'
    ? 'Se eliminará esta entrada del historial y también se revertirá el cobro registrado en la caja.'
    : record.planType === 'tiquetera'
    ? 'Se eliminará la entrada del historial y se devolverá automáticamente +1 entrada a la tiquetera del cliente.'
    : 'Se eliminará esta asistencia del historial.';

  return (
    <Modal
      isOpen={!!record}
      onClose={onClose}
      title="Anular y Revertir Registro de Entrada"
      subtitle={`${record.memberName} • ${formatDateTime(record.timestamp)}`}
      maxWidth="md"
    >
      <div className="space-y-4">
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-slate-300">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-rose-300">¿Seguro que deseas anular esta entrada?</p>
            <p>{warningText}</p>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-dark-950 border border-slate-800 text-xs space-y-1">
          <div className="flex justify-between">
            <span className="text-slate-400">Cliente:</span>
            <span className="font-bold text-white">{record.memberName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Plan:</span>
            <span className="font-semibold text-slate-200 capitalize">
              {record.planType === 'diario' ? 'Pase por Día' : record.planType}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 pt-1 border-t border-slate-800">
            {record.reason || 'Asistencia registrada'}
          </div>
        </div>

        <div className="pt-2 flex justify-end gap-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onConfirmAnnul(record)}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 text-white font-extrabold text-xs hover:brightness-110 flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            <span>Sí, Anular y Revertir</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
