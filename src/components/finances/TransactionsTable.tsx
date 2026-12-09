import React from 'react';
import { Eye, Printer, Search, Trash2 } from 'lucide-react';
import { GymProfileConfig, Member, Transaction } from '../../types';
import {
  CustomDateSelection,
  DateFilterPreset,
  formatCurrency,
  formatDate,
  formatDateTime,
} from '../../utils/formatters';
import { printTransactionReceipt } from '../../utils/thermalReceipt';
import { CalendarDatePicker } from '../common/CalendarDatePicker';

interface TransactionsTableProps {
  transactions: Transaction[];
  members?: Member[];
  gymProfile: GymProfileConfig;
  dateFilter: DateFilterPreset;
  onDateFilterChange: (filter: DateFilterPreset) => void;
  dateSelection: CustomDateSelection;
  onDateSelectionChange: (selection: CustomDateSelection) => void;
  activeDates?: Set<string>;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  filterType: 'all' | 'ingreso' | 'gasto';
  onFilterTypeChange: (type: 'all' | 'ingreso' | 'gasto') => void;
  filterCategory: string;
  onFilterCategoryChange: (cat: string) => void;
  onSelectDetail?: (trx: Transaction) => void;
  onRequestAnnul: (trx: Transaction) => void;
}

const DATE_TABS: { id: DateFilterPreset; label: string }[] = [
  { id: 'today', label: 'Hoy' },
  { id: 'yesterday', label: 'Ayer' },
  { id: 'last7', label: 'Últimos 7 días' },
  { id: 'this_month', label: 'Este Mes' },
  { id: 'all', label: 'Todos los días' },
];

export const TransactionsTable: React.FC<TransactionsTableProps> = ({
  transactions,
  members = [],
  gymProfile,
  dateFilter,
  onDateFilterChange,
  dateSelection,
  onDateSelectionChange,
  activeDates,
  searchQuery,
  onSearchChange,
  filterType,
  onFilterTypeChange,
  filterCategory,
  onFilterCategoryChange,
  onSelectDetail,
  onRequestAnnul,
}) => (
  <div className="bg-dark-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
    {/* Day / Date Filter Bar */}
    <div className="flex flex-wrap items-center gap-1.5 pb-3 border-b border-slate-800">
      {DATE_TABS.map(tab => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onDateFilterChange(tab.id)}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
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
      />
    </div>

    {/* Search & Category Filters */}
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
      <div className="relative flex-1 w-full">
        <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
        <input
          type="text"
          placeholder="Buscar por concepto, recibo o nombre del cliente..."
          value={searchQuery}
          onChange={e => onSearchChange(e.target.value)}
          className="w-full bg-dark-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
        />
      </div>

      <div className="flex items-center gap-2 w-full sm:w-auto">
        <select
          value={filterType}
          onChange={e => onFilterTypeChange(e.target.value as 'all' | 'ingreso' | 'gasto')}
          className="bg-dark-950 border border-slate-800 text-xs text-slate-300 rounded-xl px-3 py-2 focus:outline-none"
        >
          <option value="all">Ingresos y Gastos</option>
          <option value="ingreso">Solo Ingresos</option>
          <option value="gasto">Solo Gastos</option>
        </select>

        <select
          value={filterCategory}
          onChange={e => onFilterCategoryChange(e.target.value)}
          className="bg-dark-950 border border-slate-800 text-xs text-slate-300 rounded-xl px-3 py-2 focus:outline-none"
        >
          <option value="all">Todas las Categorías</option>
          <option value="Membresía">Membresía</option>
          <option value="Tiquetera">Tiquetera</option>
          <option value="Pase Diario">Pase Diario</option>
          <option value="Clase Personalizada">Clase Personalizada</option>
          <option value="Tienda">Tienda</option>
          <option value="Mantenimiento">Mantenimiento</option>
          <option value="Servicios">Servicios</option>
          <option value="Nómina">Nómina</option>
        </select>
      </div>
    </div>

    {/* Table */}
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="bg-dark-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
          <tr>
            <th className="py-3 px-3">Comprobante</th>
            <th className="py-3 px-3">Fecha Compra</th>
            <th className="py-3 px-3">Quién Compró</th>
            <th className="py-3 px-3">Categoría & Detalle</th>
            <th className="py-3 px-3">Vigencia (Desde – Hasta)</th>
            <th className="py-3 px-3">Método</th>
            <th className="py-3 px-3 text-right">Monto</th>
            <th className="py-3 px-3 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/60 font-mono">
          {transactions.map(trx => {
            const isIncome = trx.type === 'ingreso';
            const linkedMember = trx.memberId
              ? members.find(m => m.id === trx.memberId)
              : trx.memberName
              ? members.find(m => m.name === trx.memberName)
              : undefined;
            const buyerName =
              trx.memberName || linkedMember?.name || (isIncome ? 'Venta General' : 'Gasto Gimnasio');
            const startDate = trx.planStartDate || linkedMember?.startDate;
            const endDate = trx.planEndDate || linkedMember?.endDate;

            return (
              <tr
                key={trx.id}
                onClick={() => onSelectDetail?.(trx)}
                className="hover:bg-slate-800/30 cursor-pointer transition-colors"
                title="Haz clic para ver el registro detallado de esta compra"
              >
                <td className="py-2.5 px-3 font-bold text-white text-[11px]">{trx.receiptNumber}</td>
                <td className="py-2.5 px-3 text-slate-400 text-[11px]">{formatDateTime(trx.date)}</td>
                <td className="py-2.5 px-3 font-sans">
                  <div className="font-bold text-white text-xs">{buyerName}</div>
                  {(trx.memberDocumentId || linkedMember?.documentId) && (
                    <div className="text-[10px] font-mono text-slate-400">
                      C.C. {trx.memberDocumentId || linkedMember?.documentId}
                    </div>
                  )}
                </td>
                <td className="py-2.5 px-3 font-sans">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-dark-950 border border-slate-800 text-slate-300 inline-block mb-0.5">
                    {trx.category}
                  </span>
                  <div className="text-slate-200 text-[11px] max-w-[230px] truncate" title={trx.description}>
                    {trx.description}
                  </div>
                </td>
                <td className="py-2.5 px-3 font-sans text-[11px]">
                  {startDate || endDate ? (
                    <div className="space-y-0.5">
                      {startDate && (
                        <div className="text-slate-400">
                          Desde: <span className="text-slate-200 font-semibold">{formatDate(startDate)}</span>
                        </div>
                      )}
                      {endDate && (
                        <div className="text-slate-400">
                          Vence: <span className="text-amber-400 font-bold">{formatDate(endDate)}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <span className="text-slate-500">—</span>
                  )}
                </td>
                <td className="py-2.5 px-3 font-sans text-slate-400 text-[11px]">{trx.paymentMethod}</td>
                <td
                  className={`py-2.5 px-3 text-right font-black ${
                    isIncome ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {isIncome ? '+' : '-'} {formatCurrency(trx.amount)}
                </td>
                <td
                  className="py-2.5 px-3 text-right font-sans"
                  onClick={e => e.stopPropagation()}
                >
                  <div className="flex items-center justify-end gap-1">
                    {onSelectDetail && (
                      <button
                        type="button"
                        onClick={() => onSelectDetail(trx)}
                        className="p-1.5 rounded-lg bg-dark-950 border border-slate-800 text-slate-400 hover:text-emerald-400 hover:border-emerald-500/40 transition-colors"
                        title="Ver registro detallado de esta compra"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => printTransactionReceipt({ transaction: trx, gymConfig: gymProfile })}
                      className="p-1.5 rounded-lg bg-dark-950 border border-slate-800 text-slate-400 hover:text-cyan-400 hover:border-cyan-500/40 transition-colors"
                      title="Imprimir ticket térmico (80mm) de este comprobante"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestAnnul(trx)}
                      className="p-1.5 rounded-lg bg-dark-950 border border-slate-800 text-slate-500 hover:text-rose-400 hover:border-rose-500/40 transition-colors"
                      title="Anular y revertir este movimiento"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </div>
);
