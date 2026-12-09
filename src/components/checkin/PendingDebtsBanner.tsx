import React from 'react';
import { HandCoins } from 'lucide-react';
import { Member } from '../../types';
import { formatCurrency } from '../../utils/formatters';

interface PendingDebtsBannerProps {
  membersWithDebt: Member[];
  onSettleDebt: (member: Member) => void;
}

export const PendingDebtsBanner: React.FC<PendingDebtsBannerProps> = ({
  membersWithDebt,
  onSettleDebt,
}) => {
  if (membersWithDebt.length === 0) return null;

  const totalPending = membersWithDebt.reduce((acc, m) => acc + (m.pendingDebt || 0), 0);

  return (
    <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 shrink-0">
          <HandCoins className="w-5 h-5" />
        </div>
        <div>
          <h4 className="text-xs font-extrabold text-amber-300 uppercase tracking-wide">
            Clientes con Saldo Pendiente ({membersWithDebt.length})
          </h4>
          <p className="text-xs text-slate-300 mt-0.5">
            Total por cobrar:{' '}
            <strong className="text-white font-mono">{formatCurrency(totalPending)}</strong>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {membersWithDebt.slice(0, 4).map(m => (
          <button
            key={m.id}
            type="button"
            onClick={() => onSettleDebt(m)}
            className="px-3 py-1.5 rounded-xl bg-dark-950 border border-amber-500/40 hover:border-emerald-500 text-xs font-bold text-white flex items-center gap-1.5 transition-all"
            title={`Cobrar deuda a ${m.name}`}
          >
            <span>{m.name.split(' ')[0]}:</span>
            <span className="text-amber-400 font-mono">{formatCurrency(m.pendingDebt || 0)}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
              Cobrar
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
