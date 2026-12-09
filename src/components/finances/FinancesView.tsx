import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Calculator,
  DollarSign,
  Download,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { useGym } from '../../context/GymContext';
import { Transaction } from '../../types';
import {
  CustomDateSelection,
  DateFilterPreset,
  exportToCSV,
  formatCurrency,
  getDateFilterLabel,
  getTodayLocalStr,
  matchesDateFilter,
  matchesSearch,
  toLocalDateKey,
} from '../../utils/formatters';
import { exportFinancesPdf } from '../../utils/pdfExport';
import { CashCloseModal } from './CashCloseModal';
import { TransactionsTable } from './TransactionsTable';
import { AddExpenseModal } from './AddExpenseModal';
import { AnnulTransactionModal } from './AnnulTransactionModal';
import { TransactionDetailModal } from './TransactionDetailModal';

export const FinancesView: React.FC = () => {
  const { transactions, members, addTransaction, deleteTransaction, gymProfile } = useGym();

  const [filterType, setFilterType] = useState<'all' | 'ingreso' | 'gasto'>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<DateFilterPreset>('today');
  const [dateSelection, setDateSelection] = useState<CustomDateSelection>(() => ({
    singleDate: getTodayLocalStr(),
    selectedDates: [],
  }));
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isCashCloseOpen, setIsCashCloseOpen] = useState(false);
  const [trxToAnnul, setTrxToAnnul] = useState<Transaction | null>(null);
  const [trxDetail, setTrxDetail] = useState<Transaction | null>(null);

  const totalIncome = transactions
    .filter(t => t.type === 'ingreso')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter(t => t.type === 'gasto')
    .reduce((sum, t) => sum + t.amount, 0);

  const netBalance = totalIncome - totalExpense;
  const todayStr = getTodayLocalStr();

  const activeTransactionDates = useMemo(() => {
    const set = new Set<string>();
    transactions.forEach(t => {
      const k = toLocalDateKey(t.date);
      if (k) set.add(k);
    });
    return set;
  }, [transactions]);

  const filteredTransactions = transactions.filter(t => {
    if (!matchesDateFilter(t.date, dateFilter, dateSelection)) return false;
    if (filterType !== 'all' && t.type !== filterType) return false;
    if (filterCategory !== 'all' && t.category !== filterCategory) return false;
    if (searchQuery.trim()) {
      return (
        matchesSearch(t.description, searchQuery) ||
        matchesSearch(t.receiptNumber, searchQuery) ||
        matchesSearch(t.memberName, searchQuery)
      );
    }
    return true;
  });

  const periodCash = filteredTransactions
    .filter(t => t.type === 'ingreso' && t.paymentMethod === 'Efectivo')
    .reduce((sum, t) => sum + t.amount, 0);
  const periodTransf = filteredTransactions
    .filter(t => t.type === 'ingreso' && t.paymentMethod === 'Transferencia / Nequi / Daviplata')
    .reduce((sum, t) => sum + t.amount, 0);
  const periodCard = filteredTransactions
    .filter(t => t.type === 'ingreso' && t.paymentMethod === 'Tarjeta')
    .reduce((sum, t) => sum + t.amount, 0);

  const periodLabel = getDateFilterLabel(dateFilter, dateSelection);

  const handleExportCSV = () => {
    const exportData = filteredTransactions.map(t => ({
      ID: t.id,
      Comprobante: t.receiptNumber,
      Fecha: t.date,
      Tipo: t.type.toUpperCase(),
      Categoria: t.category,
      Monto: t.amount,
      MetodoPago: t.paymentMethod,
      Descripcion: t.description,
      Socio: t.memberName || 'N/A',
    }));
    exportToCSV(`Reporte_Financiero_Titan_Gym_${todayStr}`, exportData);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-dark-900 border border-slate-800 p-5 rounded-2xl shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-neon-green">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-white tracking-tight">Caja y Dinero</h2>
              <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold">
                CAJA AL DÍA
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Control de ingresos por planes, ventas de tienda, gastos del gimnasio y cierre de caja diario.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => exportFinancesPdf(transactions)}
            className="px-3.5 py-2 rounded-xl bg-dark-950 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 text-xs font-bold transition-all flex items-center gap-1.5"
            title="Exportar reporte de caja a PDF"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">Exportar PDF</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3.5 py-2 rounded-xl bg-dark-950 border border-slate-700 text-slate-300 hover:text-white text-xs font-bold transition-all flex items-center gap-1.5"
            title="Exportar a archivo Excel / CSV"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCashCloseOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-dark-950 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/10 text-xs font-bold transition-all flex items-center gap-1.5"
            title="Realizar arqueo y cierre de turno con ticket térmico"
          >
            <Calculator className="w-4 h-4 text-cyan-400" />
            <span>Cierre de Turno</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddExpenseOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 text-white text-xs font-extrabold shadow-sm hover:brightness-110 active:scale-95 transition-all flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>+ Registrar Gasto</span>
          </button>
        </div>
      </div>

      {/* KPI Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-dark-900 border border-emerald-500/30 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Ingresos Totales (Histórico)
            </span>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-black text-white font-mono">
            {formatCurrency(totalIncome)}
          </div>
          <p className="text-xs text-slate-400 mt-1">Membresías, tiqueteras, diarios y suplementos</p>
        </div>

        <div className="bg-dark-900 border border-rose-500/30 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-400">
              Gastos Operativos Totales
            </span>
            <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400">
              <ArrowDownRight className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-black text-white font-mono">
            {formatCurrency(totalExpense)}
          </div>
          <p className="text-xs text-slate-400 mt-1">Nómina, servicios públicos y mantenimiento</p>
        </div>

        <div className="bg-dark-900 border border-cyan-500/30 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
              Flujo Neto de Caja
            </span>
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-black text-cyan-300 font-mono">
            {formatCurrency(netBalance)}
          </div>
          <p className="text-xs text-slate-400 mt-1">Margen operativo positivo del periodo</p>
        </div>
      </div>

      {/* Period Cash Breakdown */}
      <div className="bg-dark-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-4">
          <div>
            <h3 className="text-sm font-bold text-white tracking-wide">
              Resumen de Caja — {periodLabel}
            </h3>
            <p className="text-xs text-slate-400">
              Desglose de ingresos por método de pago del día/periodo filtrado
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full w-fit">
            Total Periodo: {formatCurrency(periodCash + periodTransf + periodCard)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-dark-950 border border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">💵 Efectivo en Gaveta</span>
            <span className="text-lg font-black text-white font-mono mt-1 block">
              {formatCurrency(periodCash)}
            </span>
            <span className="text-[10px] text-slate-500">Disponible en efectivo</span>
          </div>

          <div className="p-3.5 rounded-xl bg-dark-950 border border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">📱 Transferencias / Nequi</span>
            <span className="text-lg font-black text-cyan-400 font-mono mt-1 block">
              {formatCurrency(periodTransf)}
            </span>
            <span className="text-[10px] text-slate-500">Comprobantes bancarios</span>
          </div>

          <div className="p-3.5 rounded-xl bg-dark-950 border border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">💳 Tarjetas de Crédito / Débito</span>
            <span className="text-lg font-black text-emerald-400 font-mono mt-1 block">
              {formatCurrency(periodCard)}
            </span>
            <span className="text-[10px] text-slate-500">Datáfono</span>
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <TransactionsTable
        transactions={filteredTransactions}
        members={members}
        gymProfile={gymProfile}
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        dateSelection={dateSelection}
        onDateSelectionChange={setDateSelection}
        activeDates={activeTransactionDates}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filterType={filterType}
        onFilterTypeChange={setFilterType}
        filterCategory={filterCategory}
        onFilterCategoryChange={setFilterCategory}
        onSelectDetail={setTrxDetail}
        onRequestAnnul={setTrxToAnnul}
      />

      {/* Modals */}
      <TransactionDetailModal
        transaction={trxDetail}
        member={
          trxDetail?.memberId
            ? members.find(m => m.id === trxDetail.memberId)
            : trxDetail?.memberName
            ? members.find(m => m.name === trxDetail.memberName)
            : undefined
        }
        gymProfile={gymProfile}
        onClose={() => setTrxDetail(null)}
      />
      <AddExpenseModal
        isOpen={isAddExpenseOpen}
        onClose={() => setIsAddExpenseOpen(false)}
        onSaveExpense={addTransaction}
      />

      <AnnulTransactionModal
        transaction={trxToAnnul}
        onClose={() => setTrxToAnnul(null)}
        onConfirmAnnul={id => {
          deleteTransaction(id);
          setTrxToAnnul(null);
        }}
      />

      <CashCloseModal isOpen={isCashCloseOpen} onClose={() => setIsCashCloseOpen(false)} />
    </div>
  );
};
