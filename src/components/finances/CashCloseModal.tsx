import React, { useState, useEffect } from 'react';
import {
  Printer,
  Clock,
  Calculator,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { NumberInput } from '../common/NumberInput';
import { useGym } from '../../context/GymContext';
import { formatCurrency, getTodayLocalStr, toLocalDateKey } from '../../utils/formatters';
import { printCashCloseTicket } from '../../utils/thermalReceipt';
import { CashCloseRecord } from '../../types';

interface CashCloseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CashCloseModal: React.FC<CashCloseModalProps> = ({ isOpen, onClose }) => {
  const { transactions, gymProfile } = useGym();

  const todayStr = getTodayLocalStr();
  const todayTrx = transactions.filter(t => toLocalDateKey(t.date) === todayStr);

  // Calculations for today
  const incomeCash = todayTrx
    .filter(t => t.type === 'ingreso' && t.paymentMethod === 'Efectivo')
    .reduce((sum, t) => sum + t.amount, 0);

  const incomeTransf = todayTrx
    .filter(t => t.type === 'ingreso' && t.paymentMethod === 'Transferencia / Nequi / Daviplata')
    .reduce((sum, t) => sum + t.amount, 0);

  const incomeCard = todayTrx
    .filter(t => t.type === 'ingreso' && t.paymentMethod === 'Tarjeta')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = todayTrx
    .filter(t => t.type === 'gasto')
    .reduce((sum, t) => sum + t.amount, 0);

  const initialBase = gymProfile.cashInitialBase || 100000;
  const expectedCashInDrawer = initialBase + incomeCash - totalExpenses;

  const [countedCash, setCountedCash] = useState<number>(expectedCashInDrawer);
  const [cashierName] = useState<string>('Recepción Turno 1');
  const [notes, setNotes] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setCountedCash(expectedCashInDrawer);
    }
  }, [isOpen, expectedCashInDrawer]);

  const difference = countedCash - expectedCashInDrawer;
  const isBalanced = difference === 0;
  const isSurplus = difference > 0;

  const handlePrintClose = () => {
    const record: CashCloseRecord = {
      id: `CIERRE-${Date.now()}`,
      date: new Date().toISOString(),
      cashierName,
      initialBase,
      incomeCash,
      incomeTransf,
      incomeCard,
      totalExpenses,
      expectedCashInDrawer,
      countedCashInDrawer: countedCash,
      difference,
      notes: notes.trim() || undefined,
    };

    printCashCloseTicket({ record, gymConfig: gymProfile });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Cierre de Turno & Arqueo de Caja Diario"
      subtitle={`Auditoría en tiempo real para el día de hoy (${new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })})`}
      maxWidth="2xl"
    >
      <div className="space-y-5">
        {/* Cash Breakdown Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-dark-900 border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Base Inicial</span>
            <span className="text-base font-black text-slate-200">{formatCurrency(initialBase)}</span>
          </div>

          <div className="p-3.5 rounded-xl bg-dark-900 border border-emerald-500/30">
            <span className="text-[10px] font-bold text-emerald-400 uppercase block">(+) Ventas Efectivo</span>
            <span className="text-base font-black text-emerald-400">{formatCurrency(incomeCash)}</span>
          </div>

          <div className="p-3.5 rounded-xl bg-dark-900 border border-cyan-500/30">
            <span className="text-[10px] font-bold text-cyan-400 uppercase block">(+) Nequi / Transf</span>
            <span className="text-base font-black text-cyan-400">{formatCurrency(incomeTransf)}</span>
          </div>

          <div className="p-3.5 rounded-xl bg-dark-900 border border-rose-500/30">
            <span className="text-[10px] font-bold text-rose-400 uppercase block">(-) Gastos Caja</span>
            <span className="text-base font-black text-rose-400">-{formatCurrency(totalExpenses)}</span>
          </div>
        </div>

        {/* Expected vs Counted Comparison Box */}
        <div className="p-5 rounded-2xl bg-dark-950 border border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase">Efectivo Esperado en Cajón:</span>
              <p className="text-[11px] text-slate-500">Base inicial + ingresos en efectivo - gastos en efectivo</p>
            </div>
            <div className="text-xl font-black text-white font-mono">
              {formatCurrency(expectedCashInDrawer)}
            </div>
          </div>

          {/* Input: Counted physical cash */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                Efectivo Físico Contado en Cajón *
              </label>
              <div className="relative">
                <NumberInput
                  min={0}
                  value={countedCash}
                  onValueChange={setCountedCash}
                  fallbackOnBlur={0}
                  className="w-full bg-dark-900 border-2 border-emerald-500/50 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-base font-mono font-bold text-white focus:outline-none"
                />
                <Calculator className="w-4 h-4 text-emerald-400 absolute right-3.5 top-3.5" />
              </div>
            </div>

            {/* Difference indicator */}
            <div
              className={`p-4 rounded-xl border flex items-center justify-between ${
                isBalanced
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
                  : isSurplus
                  ? 'bg-amber-500/10 border-amber-500/40 text-amber-400'
                  : 'bg-rose-500/10 border-rose-500/40 text-rose-400'
              }`}
            >
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider block">Diferencia de Arqueo</span>
                <span className="text-xs font-semibold">
                  {isBalanced ? '✓ Caja Cuadrada Exacta' : isSurplus ? 'Sobrante en Caja' : 'Faltante en Caja'}
                </span>
              </div>
              <span className="text-lg font-black font-mono">
                {isBalanced ? '$0' : isSurplus ? `+${formatCurrency(difference)}` : `-${formatCurrency(Math.abs(difference))}`}
              </span>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs text-slate-400 mb-1">Observaciones del Cierre (Opcional)</label>
            <input
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Ej. Se dejan $100.000 de base en billetes pequeños para el turno de la tarde..."
              className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-2 border-t border-slate-800">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            <span>Auditoría de {todayTrx.length} movimientos registrados hoy</span>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={handlePrintClose}
              className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-dark-950 font-bold text-xs shadow-neon-green hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir Ticket de Cierre (POS)</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
