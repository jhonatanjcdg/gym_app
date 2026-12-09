import React from 'react';
import { Trash2 } from 'lucide-react';
import { Transaction } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { Modal } from '../common/Modal';

interface AnnulTransactionModalProps {
  transaction: Transaction | null;
  onClose: () => void;
  onConfirmAnnul: (trxId: string) => void;
}

export const AnnulTransactionModal: React.FC<AnnulTransactionModalProps> = ({
  transaction,
  onClose,
  onConfirmAnnul,
}) => {
  if (!transaction) return null;

  const rollbackNote = transaction.rollback?.createdNewMember
    ? '⚠️ Al anular este movimiento también se borrará al cliente recién registrado y su entrada del historial.'
    : transaction.rollback?.kind === 'pos_sale'
    ? 'Se eliminará la venta de caja y se devolverán automáticamente las unidades vendidas al inventario de la tienda.'
    : transaction.rollback?.kind === 'debt_settlement'
    ? 'Se eliminará este cobro de caja y el valor volverá a aparecer como saldo pendiente del cliente.'
    : transaction.rollback?.kind === 'daily_pass' || transaction.rollback?.kind === 'custom_class'
    ? 'Se anulará el cobro en caja y también se quitará la asistencia asociada.'
    : transaction.rollback?.kind === 'renewal'
    ? 'Se anulará el cobro en caja y se restaurará la vigencia anterior del cliente.'
    : 'Se eliminará este registro del libro de caja.';

  return (
    <Modal
      isOpen={!!transaction}
      onClose={onClose}
      title="Anular y Revertir Movimiento de Caja"
      subtitle={`${transaction.receiptNumber} • ${formatCurrency(transaction.amount)}`}
      maxWidth="md"
    >
      <div className="space-y-4">
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-slate-300 space-y-1">
          <p className="font-bold text-rose-300">¿Deseas anular este movimiento?</p>
          <p>{rollbackNote}</p>
        </div>

        <div className="p-3 rounded-xl bg-dark-950 border border-slate-800 text-xs space-y-1">
          <div className="font-bold text-white">{transaction.description}</div>
          <div className="text-[11px] text-slate-400">
            {transaction.category} • {transaction.paymentMethod} • {formatCurrency(transaction.amount)}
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
            onClick={() => onConfirmAnnul(transaction.id)}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 text-white font-extrabold text-xs hover:brightness-110 flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            <span>Sí, Anular Movimiento</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
