import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  CreditCard,
  Wallet,
  Calendar,
  Ticket,
  CheckCircle2,
  Printer,
  HandCoins,
  Banknote,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { NumberInput } from '../common/NumberInput';
import { useGym } from '../../context/GymContext';
import { Member, PaymentMethod, PlanType } from '../../types';
import {
  addDaysToDateStr,
  formatCurrency,
  formatDate,
  getDaysRemaining,
  getTodayLocalStr,
} from '../../utils/formatters';
import { printMembershipTicket } from '../../utils/thermalReceipt';

interface RenewModalProps {
  isOpen: boolean;
  onClose: () => void;
  member: Member | null;
}

export const RenewModal: React.FC<RenewModalProps> = ({ isOpen, onClose, member }) => {
  const { renewMembership, gymProfile } = useGym();

  const defaultBiweekly = gymProfile.defaultBiweeklyPrice ?? 65000;
  const defaultMonthly = gymProfile.defaultMonthlyPrice ?? 110000;
  const defaultQuarterly = gymProfile.defaultQuarterlyPrice ?? 300000;
  const defaultAnnual = gymProfile.defaultAnnualPrice ?? 1050000;
  const defaultDaily = gymProfile.defaultDailyPassPrice ?? 4000;
  const defaultTiqCredits = gymProfile.defaultTiqueteraCredits ?? 12;
  const defaultTiqPrice = gymProfile.defaultTiqueteraPrice ?? 120000;
  const defaultTiqValidity = gymProfile.defaultTiqueteraValidityDays ?? 60;

  const [planType, setPlanType] = useState<PlanType>('mensualidad');
  const [durationDays, setDurationDays] = useState<number>(30);
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [creditsToAdd, setCreditsToAdd] = useState<number>(defaultTiqCredits);
  const [validityDays, setValidityDays] = useState<number>(defaultTiqValidity);
  const [amount, setAmount] = useState<number>(defaultMonthly);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Efectivo');
  const [payLater, setPayLater] = useState<boolean>(false);
  const [paidNowAmount, setPaidNowAmount] = useState<number>(0);
  const [pendingNote, setPendingNote] = useState<string>('');
  const [shouldPrintTicket, setShouldPrintTicket] = useState<boolean>(false);

  const computeBaseDate = (m: Member): string => {
    return getDaysRemaining(m.endDate) > 0 ? m.endDate : getTodayLocalStr();
  };

  useEffect(() => {
    if (!member || !isOpen) return;
    setPlanType(member.planType);
    setPayLater(false);
    setPaidNowAmount(0);
    setPendingNote('');
    const base = computeBaseDate(member);

    if (member.planType === 'mensualidad') {
      setDurationDays(30);
      setCustomEndDate(addDaysToDateStr(30, base));
      setAmount(defaultMonthly);
    } else if (member.planType === 'tiquetera') {
      setCreditsToAdd(defaultTiqCredits);
      setValidityDays(defaultTiqValidity);
      setCustomEndDate(addDaysToDateStr(defaultTiqValidity));
      setAmount(defaultTiqPrice);
    } else {
      setDurationDays(1);
      setCustomEndDate(getTodayLocalStr());
      setAmount(defaultDaily);
    }
  }, [member, isOpen, defaultMonthly, defaultTiqCredits, defaultTiqPrice, defaultTiqValidity, defaultDaily]);

  if (!member) return null;

  const baseDateForMember = computeBaseDate(member);

  const handlePlanTypeChange = (type: PlanType) => {
    setPlanType(type);
    if (type === 'mensualidad') {
      setDurationDays(30);
      setCustomEndDate(addDaysToDateStr(30, baseDateForMember));
      setAmount(defaultMonthly);
    } else if (type === 'tiquetera') {
      setCreditsToAdd(defaultTiqCredits);
      setValidityDays(defaultTiqValidity);
      setCustomEndDate(addDaysToDateStr(defaultTiqValidity));
      setAmount(defaultTiqPrice);
    } else {
      setDurationDays(1);
      setCustomEndDate(getTodayLocalStr());
      setAmount(defaultDaily);
    }
  };

  const handleDurationChange = (days: number, cost?: number) => {
    const safeDays = Math.max(1, days || 1);
    setDurationDays(safeDays);
    setCustomEndDate(addDaysToDateStr(safeDays, baseDateForMember));
    if (cost !== undefined) setAmount(cost);
  };

  const handleCreditsPreset = (credits: number, cost: number) => {
    setCreditsToAdd(credits);
    setAmount(cost);
  };

  const unitCreditPrice = defaultTiqCredits > 0 ? Math.round(defaultTiqPrice / defaultTiqCredits / 1000) * 1000 : 10000;
  const tiqueteraPresets = Array.from(new Set([8, defaultTiqCredits, 16, 20]))
    .sort((a, b) => a - b)
    .slice(0, 4)
    .map(c => ({
      credits: c,
      label: `${c} Entradas`,
      cost: c === defaultTiqCredits ? defaultTiqPrice : Math.max(1000, c * unitCreditPrice),
    }));

  const pendingBalance = payLater ? Math.max(0, amount - Math.max(0, paidNowAmount)) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    renewMembership({
      memberId: member.id,
      planType,
      durationDays: planType === 'mensualidad' ? durationDays : undefined,
      customEndDate: customEndDate || undefined,
      creditsToAdd: planType === 'tiquetera' ? creditsToAdd : undefined,
      validityDays: planType === 'tiquetera' ? validityDays : undefined,
      amount,
      paymentMethod,
      payLater,
      paidNowAmount: payLater ? paidNowAmount : undefined,
      pendingNote: payLater ? pendingNote : undefined,
    });

    const cashToday = payLater ? Math.max(0, paidNowAmount) : amount;
    if (shouldPrintTicket && cashToday > 0) {
      const updatedMember: Member = {
        ...member,
        planType,
        endDate: customEndDate || addDaysToDateStr(durationDays, baseDateForMember),
        totalCredits: planType === 'tiquetera' ? (member.remainingCredits || 0) + creditsToAdd : member.totalCredits,
      };
      printMembershipTicket({
        member: updatedMember,
        transaction: {
          id: `TRX-${Date.now()}`,
          receiptNumber: `REC-${Math.floor(10000 + Math.random() * 90000)}`,
          date: new Date().toISOString(),
          type: 'ingreso',
          category: planType === 'mensualidad' ? 'Membresía' : planType === 'tiquetera' ? 'Tiquetera' : 'Pase Diario',
          amount: cashToday,
          paymentMethod,
          description: `Renovación ${planType} - ${member.name}`,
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
      title="⚡ Renovar Plan o Recargar Entradas"
      subtitle={`Cliente: ${member.name} (${member.documentId || 'Sin cédula'})`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Current status reminder */}
        <div className="p-3 bg-dark-950 rounded-xl border border-slate-800 text-xs text-slate-300 flex items-center justify-between">
          <div>
            <span className="text-slate-500 block">Plan Actual:</span>
            <span className="font-bold text-white capitalize">
              {member.planType === 'diario' ? 'Pase por Día' : member.planType}
              {member.planType === 'tiquetera' && ` (${member.remainingCredits ?? 0} entradas)`}
            </span>
          </div>
          <div className="text-right">
            <span className="text-slate-500 block">Vencimiento Actual:</span>
            <span className="font-semibold text-slate-300">{formatDate(member.endDate)}</span>
          </div>
        </div>

        {/* Plan Type Selector */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-2">Elegir Plan</label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'mensualidad', label: 'Mensualidad', icon: <Calendar className="w-4 h-4" /> },
              { id: 'tiquetera', label: 'Tiquetera', icon: <Ticket className="w-4 h-4" /> },
              { id: 'diario', label: 'Pase por Día', icon: <CheckCircle2 className="w-4 h-4" /> },
            ].map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePlanTypeChange(p.id as PlanType)}
                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                  planType === p.id
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300 shadow-sm'
                    : 'border-slate-800 bg-dark-950 text-slate-400 hover:border-slate-700'
                }`}
              >
                {p.icon}
                <span className="mt-1">{p.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Presets + Custom inputs for Mensualidad */}
        {planType === 'mensualidad' && (
          <div className="space-y-2.5 p-3 rounded-xl bg-dark-950 border border-slate-800">
            <label className="block text-xs font-semibold text-slate-300">Duración del Plan</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { days: 15, label: 'Quincena', cost: defaultBiweekly },
                { days: 30, label: '1 Mes', cost: defaultMonthly },
                { days: 90, label: '3 Meses', cost: defaultQuarterly },
                { days: 365, label: '1 Año', cost: defaultAnnual },
              ].map(preset => (
                <button
                  key={preset.days}
                  type="button"
                  onClick={() => handleDurationChange(preset.days, preset.cost)}
                  className={`p-2 rounded-xl border text-left transition-all ${
                    durationDays === preset.days
                      ? 'border-emerald-500 bg-emerald-500/10 text-white'
                      : 'border-slate-800 bg-dark-900 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold text-white">{preset.label}</div>
                  <div className="text-[11px] text-emerald-400 font-semibold">{formatCurrency(preset.cost)}</div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">Días exactos a sumar</label>
                <NumberInput
                  min={1}
                  max={1825}
                  fallbackOnBlur={1}
                  value={durationDays}
                  onValueChange={val => handleDurationChange(val)}
                  className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-emerald-400 mb-1">Nueva Fecha de Vencimiento</label>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={e => setCustomEndDate(e.target.value)}
                  className="w-full bg-dark-900 border border-emerald-500/40 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* Presets + Custom inputs for Tiquetera */}
        {planType === 'tiquetera' && (
          <div className="space-y-2.5 p-3 rounded-xl bg-dark-950 border border-slate-800">
            <label className="block text-xs font-semibold text-slate-300">Entradas a Recargar</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {tiqueteraPresets.map(preset => (
                <button
                  key={preset.credits}
                  type="button"
                  onClick={() => handleCreditsPreset(preset.credits, preset.cost)}
                  className={`p-2 rounded-xl border text-left transition-all ${
                    creditsToAdd === preset.credits
                      ? 'border-cyan-500 bg-cyan-500/10 text-white'
                      : 'border-slate-800 bg-dark-900 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold text-white">{preset.label}</div>
                  <div className="text-[11px] text-cyan-400 font-semibold">{formatCurrency(preset.cost)}</div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-cyan-400 mb-1">Cantidad de Entradas</label>
                <NumberInput
                  min={1}
                  max={500}
                  fallbackOnBlur={1}
                  value={creditsToAdd}
                  onValueChange={setCreditsToAdd}
                  className="w-full bg-dark-900 border border-cyan-500/40 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">Días de Vigencia</label>
                <NumberInput
                  min={1}
                  max={730}
                  fallbackOnBlur={60}
                  value={validityDays}
                  onValueChange={v => {
                    setValidityDays(v);
                    if (v > 0) setCustomEndDate(addDaysToDateStr(v));
                  }}
                  className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* Pay Now vs Pay Later Selector */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setPayLater(false)}
            className={`p-2.5 rounded-xl border text-left transition-all ${
              !payLater
                ? 'border-emerald-500 bg-emerald-500/15 text-white'
                : 'border-slate-800 bg-dark-950 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
              <Banknote className="w-4 h-4" />
              <span>Paga Hoy</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">Cobro completo en caja ahora</p>
          </button>

          <button
            type="button"
            onClick={() => setPayLater(true)}
            className={`p-2.5 rounded-xl border text-left transition-all ${
              payLater
                ? 'border-amber-500 bg-amber-500/15 text-white'
                : 'border-slate-800 bg-dark-950 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
              <HandCoins className="w-4 h-4" />
              <span>Paga Después</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">Renueva hoy y anota saldo pendiente</p>
          </button>
        </div>

        {/* Amount */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            {payLater ? 'Valor Total de la Renovación (COP)' : 'Valor a Cobrar (COP)'}
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-2.5 text-slate-500 text-sm">$</span>
            <NumberInput
              min={0}
              fallbackOnBlur={0}
              value={amount}
              onValueChange={setAmount}
              className="w-full bg-dark-950 border border-slate-700/80 rounded-xl pl-8 pr-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500 font-bold font-mono"
            />
          </div>
        </div>

        {/* Extra Pay Later fields */}
        {payLater && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-amber-300 mb-1">
                  ¿Abona algo hoy? (0 si paga luego)
                </label>
                <NumberInput
                  min={0}
                  max={amount}
                  fallbackOnBlur={0}
                  value={paidNowAmount}
                  onValueChange={setPaidNowAmount}
                  className="w-full bg-dark-950 border border-amber-500/40 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-amber-400 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-amber-300 mb-1">
                  Nota / Promesa de Pago
                </label>
                <input
                  type="text"
                  placeholder="Ej. Paga el lunes"
                  value={pendingNote}
                  onChange={e => setPendingNote(e.target.value)}
                  className="w-full bg-dark-950 border border-amber-500/40 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>
            <div className="text-xs font-bold text-amber-400 flex items-center justify-between">
              <span>Quedará debiendo:</span>
              <span>{formatCurrency(pendingBalance)}</span>
            </div>
          </div>
        )}

        {/* Payment Method */}
        {(!payLater || paidNowAmount > 0) && (
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">Método de Pago</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'Efectivo', label: 'Efectivo', icon: <DollarSign className="w-4 h-4" /> },
                { id: 'Transferencia / Nequi / Daviplata', label: 'Nequi / Transf', icon: <Wallet className="w-4 h-4" /> },
                { id: 'Tarjeta', label: 'Tarjeta', icon: <CreditCard className="w-4 h-4" /> },
              ].map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id as PaymentMethod)}
                  className={`flex flex-col items-center justify-center p-2 rounded-xl border text-xs font-medium transition-all ${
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
        )}

        {/* Thermal Ticket Toggle */}
        {(!payLater || paidNowAmount > 0) && (
          <label className="flex items-center justify-between p-3 rounded-xl bg-dark-950 border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
            <div className="flex items-center gap-2.5">
              <Printer className="w-4 h-4 text-cyan-400" />
              <div>
                <span className="text-xs font-bold text-white block">Imprimir Recibo Térmico (80mm)</span>
                <span className="text-[10px] text-slate-400">Opcional: generar comprobante al confirmar</span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={shouldPrintTicket}
              onChange={e => setShouldPrintTicket(e.target.checked)}
              className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
            />
          </label>
        )}

        {/* Buttons */}
        <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all active:scale-95 ${
              payLater
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-dark-950 hover:brightness-110'
                : 'bg-gradient-to-r from-emerald-500 to-teal-400 text-dark-950 hover:brightness-110 shadow-neon-green'
            }`}
          >
            {payLater ? <HandCoins className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            {payLater ? 'Renovar con Saldo Pendiente' : 'Confirmar Renovación y Cobro'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
