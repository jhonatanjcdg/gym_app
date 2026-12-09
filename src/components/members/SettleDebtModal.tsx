import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Wallet,
  CreditCard,
  CheckCircle2,
  HandCoins,
  Printer,
  AlertTriangle,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { NumberInput } from '../common/NumberInput';
import { useGym } from '../../context/GymContext';
import { Member, PaymentMethod } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { printMembershipTicket } from '../../utils/thermalReceipt';

interface SettleDebtModalProps {
  isOpen: boolean;
  onClose: () => void;
  member: Member | null;
}

export const SettleDebtModal: React.FC<SettleDebtModalProps> = ({ isOpen, onClose, member }) => {
  const { settleMemberDebt, gymProfile } = useGym();

  const maxDebt = member?.pendingDebt || 0;
  const [amountPaid, setAmountPaid] = useState<number>(maxDebt);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Efectivo');
  const [note, setNote] = useState<string>('');
  const [shouldPrintTicket, setShouldPrintTicket] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && member) {
      setAmountPaid(member.pendingDebt || 0);
      setPaymentMethod('Efectivo');
      setNote('');
      setShouldPrintTicket(false);
      setFormError(null);
    }
  }, [isOpen, member]);

  if (!member || maxDebt <= 0) return null;

  const remainingAfter = Math.max(0, maxDebt - amountPaid);
  const isFullPayment = amountPaid >= maxDebt;

  // Smart quick amounts tailored to the client's actual debt
  const halfAmount = Math.round(maxDebt / 2 / 500) * 500;
  const candidateChips = [
    { label: 'Pagar Todo', value: maxDebt },
    ...(halfAmount >= 1000 && halfAmount < maxDebt
      ? [{ label: `Mitad (${formatCurrency(halfAmount)})`, value: halfAmount }]
      : []),
    ...[4000, 6000, 10000, 20000, 50000]
      .filter(v => v < maxDebt && v !== halfAmount)
      .slice(0, 3)
      .map(v => ({ label: formatCurrency(v), value: v })),
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!amountPaid || amountPaid <= 0) {
      setFormError('Escribe cuánto dinero paga el cliente hoy (debe ser mayor a $0).');
      return;
    }
    if (amountPaid > maxDebt) {
      setFormError(
        `El monto no puede superar la deuda actual de ${formatCurrency(maxDebt)}.`
      );
      return;
    }

    settleMemberDebt({
      memberId: member.id,
      amountPaid,
      paymentMethod,
      note: note.trim() || undefined,
    });

    if (shouldPrintTicket && amountPaid > 0) {
      printMembershipTicket({
        member: {
          ...member,
          pendingDebt: remainingAfter > 0 ? remainingAfter : undefined,
        },
        transaction: {
          id: `TRX-${Date.now()}`,
          receiptNumber: `ABO-${Math.floor(10000 + Math.random() * 90000)}`,
          date: new Date().toISOString(),
          type: 'ingreso',
          category:
            member.planType === 'mensualidad'
              ? 'Membresía'
              : member.planType === 'tiquetera'
              ? 'Tiquetera'
              : 'Pase Diario',
          amount: amountPaid,
          paymentMethod,
          description: isFullPayment
            ? `Pago total saldo pendiente - ${member.name}`
            : `Abono parcial (Resta ${formatCurrency(remainingAfter)}) - ${member.name}`,
          memberId: member.id,
          memberName: member.name,
        },
        gymConfig: gymProfile,
      });
    }

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`💵 Cobrar Saldo Pendiente`}
      subtitle={`Cliente: ${member.name} (${member.documentId || 'Sin cédula'})`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-bold text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Current Debt Summary Card */}
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-amber-400">Saldo Actual Pendiente</span>
            <span className="text-lg font-black text-amber-400 font-mono">
              {formatCurrency(maxDebt)}
            </span>
          </div>
          <p className="text-[11px] text-slate-300">
            Concepto: <strong>{member.pendingDebtReason || 'Paga después'}</strong>
            {member.pendingDebtDate ? ` • Desde el ${formatDate(member.pendingDebtDate)}` : ''}
          </p>
        </div>

        {/* Quick Amount Chips */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            Opciones Rápidas de Cobro / Abono
          </label>
          <div className="flex flex-wrap gap-1.5">
            {candidateChips.map(chip => (
              <button
                key={chip.value}
                type="button"
                onClick={() => {
                  setAmountPaid(chip.value);
                  setFormError(null);
                }}
                className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all ${
                  amountPaid === chip.value
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                    : 'border-slate-800 bg-dark-950 text-slate-300 hover:border-slate-700'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Amount Input */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            ¿Cuánto paga hoy? (Puedes escribir cualquier valor) *
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-2.5 text-slate-500 text-sm">$</span>
            <NumberInput
              min={0}
              max={maxDebt}
              fallbackOnBlur={0}
              value={amountPaid}
              onValueChange={val => {
                setAmountPaid(val);
                if (formError) setFormError(null);
              }}
              placeholder="Ej. 10000"
              className="w-full bg-dark-950 border border-slate-700 rounded-xl pl-8 pr-3.5 py-2.5 text-base font-black text-emerald-400 font-mono focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Live Remaining Debt Preview */}
          <div
            className={`mt-2 p-2.5 rounded-xl border text-xs font-bold flex items-center justify-between ${
              isFullPayment
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
            }`}
          >
            <span>
              {isFullPayment ? '✅ Quedará a paz y salvo' : '📌 Abono parcial — Quedará debiendo:'}
            </span>
            <span className="font-mono text-sm">
              {isFullPayment ? '$0' : formatCurrency(remainingAfter)}
            </span>
          </div>
        </div>

        {/* Payment Method */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-2">Método de Pago</label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'Efectivo', label: 'Efectivo', icon: <DollarSign className="w-4 h-4" /> },
              {
                id: 'Transferencia / Nequi / Daviplata',
                label: 'Nequi / Transf',
                icon: <Wallet className="w-4 h-4" />,
              },
              { id: 'Tarjeta', label: 'Tarjeta', icon: <CreditCard className="w-4 h-4" /> },
            ].map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPaymentMethod(m.id as PaymentMethod)}
                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                  paymentMethod === m.id
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-800 bg-dark-950 text-slate-400 hover:border-slate-700'
                }`}
              >
                {m.icon}
                <span className="mt-1 truncate max-w-full">{m.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Optional Note */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Nota del Cobro / Abono <span className="text-slate-500 font-normal">(Opcional)</span>
          </label>
          <input
            type="text"
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder={
              isFullPayment
                ? 'Ej. Pagó el saldo completo en efectivo'
                : 'Ej. Abonó hoy y paga el resto el sábado'
            }
            className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Optional Print Ticket */}
        <label className="flex items-center justify-between p-2.5 rounded-xl bg-dark-950 border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
          <div className="flex items-center gap-2">
            <Printer className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-xs font-bold text-slate-300">Imprimir Recibo Térmico (80mm)</span>
          </div>
          <input
            type="checkbox"
            checked={shouldPrintTicket}
            onChange={e => setShouldPrintTicket(e.target.checked)}
            className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
          />
        </label>

        {/* Actions */}
        <div className="pt-2 flex justify-end gap-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-dark-950 font-extrabold text-xs shadow-neon-green hover:brightness-110 flex items-center gap-1.5"
          >
            {isFullPayment ? <CheckCircle2 className="w-4 h-4" /> : <HandCoins className="w-4 h-4" />}
            <span>
              {isFullPayment
                ? `Cobrar Total (${formatCurrency(amountPaid)})`
                : `Registrar Abono (${formatCurrency(amountPaid)})`}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
