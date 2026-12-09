import React from 'react';
import { Banknote, BookOpen, CheckCircle2, HandCoins, Printer } from 'lucide-react';
import { PaymentMethod, PlanType } from '../../../types';
import { formatCurrency } from '../../../utils/formatters';
import { NumberInput } from '../../common/NumberInput';

export type MemberPaymentMode = 'paid_today' | 'already_paid_notebook' | 'pay_later';

interface MemberPaymentSectionProps {
  planType: PlanType;
  paymentMode: MemberPaymentMode;
  onPaymentModeChange: (mode: MemberPaymentMode) => void;
  amount: number;
  onAmountChange: (val: number) => void;
  paymentMethod: PaymentMethod;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  paidNowAmount: number;
  onPaidNowAmountChange: (val: number) => void;
  pendingNote: string;
  onPendingNoteChange: (val: string) => void;
  pendingBalance: number;
  notes: string;
  onNotesChange: (val: string) => void;
  autoCheckIn: boolean;
  onAutoCheckInChange: (val: boolean) => void;
  shouldPrintTicket: boolean;
  onShouldPrintTicketChange: (val: boolean) => void;
}

export const MemberPaymentSection: React.FC<MemberPaymentSectionProps> = ({
  planType,
  paymentMode,
  onPaymentModeChange,
  amount,
  onAmountChange,
  paymentMethod,
  onPaymentMethodChange,
  paidNowAmount,
  onPaidNowAmountChange,
  pendingNote,
  onPendingNoteChange,
  pendingBalance,
  notes,
  onNotesChange,
  autoCheckIn,
  onAutoCheckInChange,
  shouldPrintTicket,
  onShouldPrintTicketChange,
}) => (
  <>
    {/* Payment Mode Selector */}
    <div className="space-y-2.5">
      <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
        ¿Cómo paga este plan?
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => onPaymentModeChange('paid_today')}
          className={`p-2.5 rounded-xl border text-left transition-all ${
            paymentMode === 'paid_today'
              ? 'border-emerald-500 bg-emerald-500/15 text-white'
              : 'border-slate-800 bg-dark-950 text-slate-400 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
            <Banknote className="w-4 h-4" />
            <span>Pagó Hoy</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Suma el cobro a la caja de hoy</p>
        </button>

        <button
          type="button"
          onClick={() => onPaymentModeChange('already_paid_notebook')}
          className={`p-2.5 rounded-xl border text-left transition-all ${
            paymentMode === 'already_paid_notebook'
              ? 'border-cyan-500 bg-cyan-500/15 text-white'
              : 'border-slate-800 bg-dark-950 text-slate-400 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400">
            <BookOpen className="w-4 h-4" />
            <span>Del Cuaderno</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Ya pagó antes (no suma a caja hoy)</p>
        </button>

        <button
          type="button"
          onClick={() => onPaymentModeChange('pay_later')}
          className={`p-2.5 rounded-xl border text-left transition-all ${
            paymentMode === 'pay_later'
              ? 'border-amber-500 bg-amber-500/15 text-white'
              : 'border-slate-800 bg-dark-950 text-slate-400 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
            <HandCoins className="w-4 h-4" />
            <span>Paga Después</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Deja saldo pendiente o abono</p>
        </button>
      </div>
    </div>

    {paymentMode !== 'already_paid_notebook' && (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            {paymentMode === 'pay_later' ? 'Valor Total del Plan (COP)' : 'Valor Cobrado Hoy (COP)'}
          </label>
          <NumberInput
            min={0}
            fallbackOnBlur={0}
            value={amount}
            onValueChange={onAmountChange}
            className="w-full bg-dark-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-emerald-500 font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Método de Pago</label>
          <select
            value={paymentMethod}
            onChange={e => onPaymentMethodChange(e.target.value as PaymentMethod)}
            className="w-full bg-dark-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="Efectivo">Efectivo</option>
            <option value="Transferencia / Nequi / Daviplata">Transferencia / Nequi / Daviplata</option>
            <option value="Tarjeta">Tarjeta de Débito/Crédito</option>
          </select>
        </div>
      </div>
    )}

    {paymentMode === 'pay_later' && (
      <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-amber-300 mb-1">
              ¿Abonó algo hoy? (Deja 0 si no pagó nada)
            </label>
            <NumberInput
              min={0}
              max={amount}
              fallbackOnBlur={0}
              value={paidNowAmount}
              onValueChange={onPaidNowAmountChange}
              className="w-full bg-dark-950 border border-amber-500/40 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-amber-400 font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-amber-300 mb-1">
              Nota / Fecha promesa de pago
            </label>
            <input
              type="text"
              placeholder="Ej. Paga el viernes en la quincena"
              value={pendingNote}
              onChange={e => onPendingNoteChange(e.target.value)}
              className="w-full bg-dark-950 border border-amber-500/40 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>
        <div className="text-xs font-bold text-amber-400 flex items-center justify-between pt-0.5">
          <span>Saldo que quedará pendiente por cobrar:</span>
          <span className="text-sm">{formatCurrency(pendingBalance)}</span>
        </div>
      </div>
    )}

    <div>
      <label className="block text-xs font-semibold text-slate-300 mb-1">Notas u Observaciones</label>
      <textarea
        rows={2}
        placeholder="Lesiones previas, objetivos, horario habitual..."
        value={notes}
        onChange={e => onNotesChange(e.target.value)}
        className="w-full bg-dark-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
      />
    </div>

    <label className="flex items-center justify-between p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 cursor-pointer hover:border-emerald-500/50 transition-colors">
      <div className="flex items-center gap-2.5">
        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
        <div>
          <span className="text-xs font-bold text-emerald-300 block">
            Confirmar entrada de hoy automáticamente
          </span>
          <span className="text-[10px] text-slate-400">
            {planType === 'tiquetera'
              ? 'Lo anota hoy en el historial de entradas (descuenta 1 entrada de hoy)'
              : 'Lo deja confirmado de inmediato en el historial de entradas de hoy'}
          </span>
        </div>
      </div>
      <input
        type="checkbox"
        checked={autoCheckIn}
        onChange={e => onAutoCheckInChange(e.target.checked)}
        className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
      />
    </label>

    {(paymentMode === 'paid_today' || (paymentMode === 'pay_later' && paidNowAmount > 0)) && (
      <label className="flex items-center justify-between p-3 rounded-xl bg-dark-950 border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
        <div className="flex items-center gap-2.5">
          <Printer className="w-4 h-4 text-cyan-400" />
          <div>
            <span className="text-xs font-bold text-white block">Imprimir Recibo Térmico (80mm)</span>
            <span className="text-[10px] text-slate-400">Opcional: imprimir comprobante al guardar</span>
          </div>
        </div>
        <input
          type="checkbox"
          checked={shouldPrintTicket}
          onChange={e => onShouldPrintTicketChange(e.target.checked)}
          className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
        />
      </label>
    )}
  </>
);
