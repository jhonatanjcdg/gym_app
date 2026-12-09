import { Activity, FileText } from 'lucide-react';
import React from 'react';
import { CheckInRecord, Transaction } from '../../../types';
import { formatCurrency, formatDate, formatDateTime } from '../../../utils/formatters';

interface MemberHistoryTabProps {
  checkIns: CheckInRecord[];
  transactions: Transaction[];
}

export const MemberHistoryTab: React.FC<MemberHistoryTabProps> = ({ checkIns, transactions }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <div className="bg-dark-950 rounded-2xl border border-slate-800 p-4">
      <h5 className="text-xs font-bold text-white mb-3 flex items-center gap-2">
        <Activity className="w-4 h-4 text-emerald-400" />
        Asistencias Registradas ({checkIns.length})
      </h5>
      <div className="space-y-2 max-h-60 overflow-y-auto">
        {checkIns.length > 0 ? (
          checkIns.map(chk => (
            <div
              key={chk.id}
              className="p-2.5 rounded-xl bg-dark-900 border border-slate-800 text-xs flex items-center justify-between"
            >
              <div>
                <span className="font-mono text-slate-300 block">{formatDateTime(chk.timestamp)}</span>
                <span className="text-[10px] text-slate-500">{chk.reason || 'Acceso concedido'}</span>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded ${chk.status === 'permitido'
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'bg-rose-500/15 text-rose-400'
                  }`}
              >
                {chk.status}
              </span>
            </div>
          ))
        ) : (
          <p className="text-xs text-slate-500">No hay registros de asistencia para este socio.</p>
        )}
      </div>
    </div>

    <div className="bg-dark-950 rounded-2xl border border-slate-800 p-4">
      <h5 className="text-xs font-bold text-white mb-3 flex items-center gap-2">
        <FileText className="w-4 h-4 text-cyan-400" />
        Pagos & Recibos ({transactions.length})
      </h5>
      <div className="space-y-2 max-h-60 overflow-y-auto">
        {transactions.length > 0 ? (
          transactions.map(trx => (
            <div
              key={trx.id}
              className="p-2.5 rounded-xl bg-dark-900 border border-slate-800 text-xs flex items-start justify-between gap-2"
            >
              <div className="min-w-0">
                <span className="font-bold text-white block">{trx.description}</span>
                <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                  Comprado: {formatDateTime(trx.date)} • {trx.receiptNumber}
                </span>
                {(trx.planStartDate || trx.planEndDate) && (
                  <span className="text-[10px] text-cyan-400 block mt-0.5">
                    Vigencia: {trx.planStartDate ? formatDate(trx.planStartDate) : '—'} →{' '}
                    <strong className="text-amber-400">
                      {trx.planEndDate ? formatDate(trx.planEndDate) : '—'}
                    </strong>
                    {trx.planCredits ? ` • ${trx.planCredits} entradas` : ''}
                  </span>
                )}
              </div>
              <div className="text-right shrink-0">
                <span className="font-bold text-emerald-400 font-mono block">
                  {formatCurrency(trx.amount)}
                </span>
                <span className="text-[10px] text-slate-400">{trx.paymentMethod}</span>
              </div>
            </div>
          ))
        ) : (
          <p className="text-xs text-slate-500">No hay transacciones asociadas directamente.</p>
        )}
      </div>
    </div>
  </div>
);
