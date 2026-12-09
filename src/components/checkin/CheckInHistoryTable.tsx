import React from 'react';
import { CheckCircle2, Trash2 } from 'lucide-react';
import { CheckInRecord } from '../../types';
import { CustomDateSelection, DateFilterPreset, formatDateTime } from '../../utils/formatters';
import { CalendarDatePicker } from '../common/CalendarDatePicker';

interface CheckInHistoryTableProps {
  checkIns: CheckInRecord[];
  dateFilter: DateFilterPreset;
  onDateFilterChange: (filter: DateFilterPreset) => void;
  dateSelection: CustomDateSelection;
  onDateSelectionChange: (selection: CustomDateSelection) => void;
  activeDates?: Set<string>;
  onRequestAnnul: (record: CheckInRecord) => void;
}

const FILTER_TABS: { id: DateFilterPreset; label: string }[] = [
  { id: 'today', label: 'Hoy' },
  { id: 'yesterday', label: 'Ayer' },
  { id: 'last7', label: 'Últimos 7 días' },
  { id: 'all', label: 'Todos' },
];

export const CheckInHistoryTable: React.FC<CheckInHistoryTableProps> = ({
  checkIns,
  dateFilter,
  onDateFilterChange,
  dateSelection,
  onDateSelectionChange,
  activeDates,
  onRequestAnnul,
}) => {
  const showTimeOnly = dateFilter === 'today' || dateFilter === 'yesterday' || dateFilter === 'custom';

  return (
    <div className="flex-1 bg-dark-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <h3 className="text-sm font-bold text-white tracking-wide">
            Historial de Entradas Confirmadas
          </h3>
        </div>
        <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full font-bold w-fit">
          {checkIns.length} asistencia{checkIns.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Day / Date Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-800">
        {FILTER_TABS.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onDateFilterChange(tab.id)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
              dateFilter === tab.id
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-dark-950 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}

        <CalendarDatePicker
          dateFilter={dateFilter}
          onDateFilterChange={onDateFilterChange}
          selection={dateSelection}
          onSelectionChange={onDateSelectionChange}
          activeDates={activeDates}
          compact
        />
      </div>

      <div className="overflow-x-auto max-h-[360px] overflow-y-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-dark-950/80 text-slate-400 uppercase text-[10px] tracking-wider sticky top-0 border-b border-slate-800">
            <tr>
              <th className="py-2.5 px-3">Cliente</th>
              <th className="py-2.5 px-3">Plan</th>
              <th className="py-2.5 px-3">Hora</th>
              <th className="py-2.5 px-3">Estado</th>
              <th className="py-2.5 px-3">Detalle</th>
              <th className="py-2.5 px-3 text-right">Anular</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {checkIns.length > 0 ? (
              checkIns.map(chk => (
                <tr key={chk.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-2.5 px-3 font-semibold text-white">
                    <div>{chk.memberName}</div>
                    <span className="text-[10px] font-mono text-slate-400">
                      {chk.documentId || 'Sin cédula'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 capitalize text-slate-300">
                    {chk.planType === 'diario' ? 'Pase por Día' : chk.planType}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-400">
                    {showTimeOnly
                      ? formatDateTime(chk.timestamp).split(',')[1] || formatDateTime(chk.timestamp)
                      : formatDateTime(chk.timestamp)}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border bg-emerald-500/15 text-emerald-400 border-emerald-500/30">
                      <CheckCircle2 className="w-3 h-3" />
                      Confirmado
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-[11px] text-slate-300 max-w-[220px] truncate" title={chk.reason}>
                    {chk.reason || '-'}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => onRequestAnnul(chk)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      title="Anular y revertir este registro"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                  Aún no hay asistencias confirmadas en el historial.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
