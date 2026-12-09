import React, { useState, useEffect } from 'react';
import { UserPlus } from 'lucide-react';
import { Modal } from '../common/Modal';
import { useGym } from '../../context/GymContext';
import { PlanType, PaymentMethod } from '../../types';
import { printMembershipTicket } from '../../utils/thermalReceipt';
import { makeReceiptNumber } from '../../utils/idUtils';
import {
  addDaysToDateStr,
  getDaysRemaining,
  getTodayLocalStr,
  normalizeText,
} from '../../utils/formatters';
import { MemberPlanSection } from './add/MemberPlanSection';
import { MemberPaymentMode, MemberPaymentSection } from './add/MemberPaymentSection';

interface AddMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AddMemberModal: React.FC<AddMemberModalProps> = ({ isOpen, onClose }) => {
  const { addMember, members, gymProfile } = useGym();

  const defaultBiweekly = gymProfile.defaultBiweeklyPrice ?? 65000;
  const defaultMonthly = gymProfile.defaultMonthlyPrice ?? 110000;
  const defaultQuarterly = gymProfile.defaultQuarterlyPrice ?? 300000;
  const defaultAnnual = gymProfile.defaultAnnualPrice ?? 1050000;
  const defaultDaily = gymProfile.defaultDailyPassPrice ?? 4000;
  const defaultTiqCredits = gymProfile.defaultTiqueteraCredits ?? 12;
  const defaultTiqPrice = gymProfile.defaultTiqueteraPrice ?? 120000;
  const defaultTiqValidity = gymProfile.defaultTiqueteraValidityDays ?? 60;

  const [name, setName] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState<'M' | 'F' | 'Otro'>('M');
  const [planType, setPlanType] = useState<PlanType>('tiquetera');
  const [formError, setFormError] = useState<string | null>(null);

  const [startDate, setStartDate] = useState<string>(() => getTodayLocalStr());
  const [durationDays, setDurationDays] = useState<number>(30);
  const [endDate, setEndDate] = useState<string>(() => addDaysToDateStr(defaultTiqValidity));

  const [totalCredits, setTotalCredits] = useState<number>(defaultTiqCredits);
  const [remainingCredits, setRemainingCredits] = useState<number>(defaultTiqCredits);
  const [remainingEditedManually, setRemainingEditedManually] = useState<boolean>(false);

  const [amount, setAmount] = useState<number>(defaultTiqPrice);
  const [paymentMode, setPaymentMode] = useState<MemberPaymentMode>('paid_today');
  const [paidNowAmount, setPaidNowAmount] = useState<number>(0);
  const [pendingNote, setPendingNote] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Efectivo');

  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [shouldPrintTicket, setShouldPrintTicket] = useState<boolean>(false);
  const [autoCheckIn, setAutoCheckIn] = useState<boolean>(true);

  useEffect(() => {
    if (!isOpen) return;
    const today = getTodayLocalStr();
    setFormError(null);
    setStartDate(today);
    setPlanType('tiquetera');
    setDurationDays(30);
    setEndDate(addDaysToDateStr(defaultTiqValidity, today));
    setTotalCredits(defaultTiqCredits);
    setRemainingCredits(defaultTiqCredits);
    setRemainingEditedManually(false);
    setAmount(defaultTiqPrice);
    setPaymentMode('paid_today');
    setPaidNowAmount(0);
    setPendingNote('');
    setAutoCheckIn(true);
  }, [isOpen, defaultTiqCredits, defaultTiqPrice, defaultTiqValidity]);

  const handlePlanTypeChange = (type: PlanType) => {
    setPlanType(type);
    const today = getTodayLocalStr();
    if (type === 'mensualidad') {
      setDurationDays(30);
      setEndDate(addDaysToDateStr(30, startDate || today));
      setAmount(defaultMonthly);
    } else if (type === 'tiquetera') {
      setTotalCredits(defaultTiqCredits);
      setRemainingCredits(defaultTiqCredits);
      setRemainingEditedManually(false);
      setEndDate(addDaysToDateStr(defaultTiqValidity, startDate || today));
      setAmount(defaultTiqPrice);
    } else {
      setDurationDays(1);
      setStartDate(today);
      setEndDate(today);
      setAmount(defaultDaily);
    }
  };

  const handleDurationDaysChange = (days: number) => {
    const safeDays = Math.max(1, days || 1);
    setDurationDays(safeDays);
    setEndDate(addDaysToDateStr(safeDays, startDate || getTodayLocalStr()));
  };

  const handleStartDateChange = (newStart: string) => {
    setStartDate(newStart);
    if (planType === 'mensualidad' && newStart) {
      setEndDate(addDaysToDateStr(durationDays, newStart));
    } else if (planType === 'tiquetera' && newStart) {
      setEndDate(addDaysToDateStr(defaultTiqValidity, newStart));
    } else if (planType === 'diario' && newStart) {
      setEndDate(newStart);
    }
  };

  const handleEndDateChange = (newEnd: string) => {
    setEndDate(newEnd);
    if (newEnd && startDate) {
      const s = new Date(`${startDate}T00:00:00`);
      const e = new Date(`${newEnd}T00:00:00`);
      const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
      if (!isNaN(diff) && diff >= 0) {
        setDurationDays(Math.max(1, diff));
      }
    }
  };

  const handleTotalCreditsChange = (val: number) => {
    const safe = Math.max(1, val || 1);
    setTotalCredits(safe);
    if (!remainingEditedManually || remainingCredits > safe) {
      setRemainingCredits(safe);
    }
  };

  const unitCreditPrice =
    defaultTiqCredits > 0 ? Math.round(defaultTiqPrice / defaultTiqCredits / 1000) * 1000 : 10000;
  const tiqueteraPresets = Array.from(new Set([8, defaultTiqCredits, 16, 20]))
    .sort((a, b) => a - b)
    .slice(0, 4)
    .map(c => ({
      credits: c,
      label: `${c} Entradas`,
      cost: c === defaultTiqCredits ? defaultTiqPrice : Math.max(1000, c * unitCreditPrice),
    }));

  const daysFromToday = endDate ? getDaysRemaining(endDate) : 0;
  const pendingBalance =
    paymentMode === 'pay_later' ? Math.max(0, amount - Math.max(0, paidNowAmount)) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = name.trim();
    const cleanDoc = documentId.trim();

    if (cleanName.length < 2) {
      setFormError('Por favor escribe el nombre completo del cliente (mínimo 2 letras).');
      return;
    }

    const normalizedNewName = normalizeText(cleanName).replace(/\s+/g, ' ');
    const duplicateName = members.find(
      m => normalizeText(m.name).replace(/\s+/g, ' ') === normalizedNewName
    );
    if (duplicateName) {
      setFormError(
        `Ya existe un cliente registrado con el nombre "${duplicateName.name}". Usa un nombre distinto o agrega un apellido.`
      );
      return;
    }

    if (cleanDoc.length > 0) {
      const existing = members.find(
        m => m.documentId && m.documentId.trim().toLowerCase() === cleanDoc.toLowerCase()
      );
      if (existing) {
        setFormError(`Ya existe un cliente registrado con la cédula "${cleanDoc}" (${existing.name}).`);
        return;
      }
    }

    if (birthDate && new Date(birthDate) > new Date()) {
      setFormError('La fecha de nacimiento no puede estar en el futuro.');
      return;
    }

    if (!endDate) {
      setFormError('Por favor selecciona la fecha de vencimiento del plan.');
      return;
    }

    if (amount < 0 || isNaN(amount)) {
      setFormError('El valor del plan no puede ser negativo.');
      return;
    }

    if (paymentMode === 'pay_later' && paidNowAmount < 0) {
      setFormError('El abono inicial no puede ser negativo.');
      return;
    }

    if (planType === 'tiquetera' && (totalCredits < 1 || remainingCredits < 0)) {
      setFormError('Verifica las entradas totales y disponibles de la tiquetera.');
      return;
    }

    const createdMember = addMember(
      {
        name: cleanName,
        documentId: cleanDoc,
        phone: phone.trim(),
        email: email.trim(),
        birthDate: birthDate || undefined,
        gender,
        planType,
        startDate: startDate || getTodayLocalStr(),
        endDate,
        totalCredits: planType === 'tiquetera' ? totalCredits : undefined,
        remainingCredits: planType === 'tiquetera' ? remainingCredits : undefined,
        emergencyContact: emergencyName.trim()
          ? { name: emergencyName.trim(), phone: emergencyPhone.trim() }
          : undefined,
        notes: notes.trim() || undefined,
      },
      {
        amount,
        paymentMethod,
        mode: paymentMode,
        paidNowAmount: paymentMode === 'pay_later' ? paidNowAmount : undefined,
        pendingNote: paymentMode === 'pay_later' ? pendingNote : undefined,
        autoCheckIn,
      }
    );

    const cashPaidToday =
      paymentMode === 'paid_today'
        ? amount
        : paymentMode === 'pay_later'
        ? Math.max(0, paidNowAmount)
        : 0;

    if (shouldPrintTicket && cashPaidToday > 0) {
      printMembershipTicket({
        member: createdMember,
        transaction: {
          id: `TRX-${Date.now()}`,
          receiptNumber: makeReceiptNumber('REC'),
          date: new Date().toISOString(),
          type: 'ingreso',
          category:
            planType === 'mensualidad'
              ? 'Membresía'
              : planType === 'tiquetera'
              ? 'Tiquetera'
              : 'Pase Diario',
          amount: cashPaidToday,
          paymentMethod,
          description: `Inscripción ${planType} - ${createdMember.name}`,
          memberId: createdMember.id,
          memberName: createdMember.name,
        },
        gymConfig: gymProfile,
      });
    }

    setName('');
    setDocumentId('');
    setPhone('');
    setEmail('');
    setBirthDate('');
    setEmergencyName('');
    setEmergencyPhone('');
    setNotes('');
    setPendingNote('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Registrar Nuevo Cliente"
      subtitle="Inscribe un cliente nuevo o pásalo desde tu cuaderno con días, fechas y entradas personalizadas"
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-bold text-rose-300">
            ⚠️ {formError}
          </div>
        )}

        {/* Personal Identity Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Nombre Completo *</label>
            <input
              type="text"
              required
              placeholder="Ej. Roberto Gómez"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full bg-dark-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Cédula / Documento <span className="text-slate-500 font-normal">(Opcional)</span>
            </label>
            <input
              type="text"
              placeholder="Dejar en blanco si no quiere darla"
              value={documentId}
              onChange={e => setDocumentId(e.target.value)}
              className="w-full bg-dark-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Teléfono / WhatsApp <span className="text-slate-500 font-normal">(Opcional)</span>
            </label>
            <input
              type="tel"
              placeholder="+57 310 123 4567"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              className="w-full bg-dark-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Correo Electrónico <span className="text-slate-500 font-normal">(Opcional)</span>
            </label>
            <input
              type="email"
              placeholder="cliente@gmail.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full bg-dark-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Birthdate, Gender & Emergency Contact */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Cumpleaños 🎂</label>
            <input
              type="date"
              value={birthDate}
              onChange={e => setBirthDate(e.target.value)}
              className="w-full bg-dark-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Género</label>
            <select
              value={gender}
              onChange={e => setGender(e.target.value as 'M' | 'F' | 'Otro')}
              className="w-full bg-dark-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="M">Masculino</option>
              <option value="F">Femenino</option>
              <option value="Otro">Otro / Prefiero no decir</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Contacto Emergencia</label>
            <input
              type="text"
              placeholder="Nombre familiar"
              value={emergencyName}
              onChange={e => setEmergencyName(e.target.value)}
              className="w-full bg-dark-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Tel. Emergencia</label>
            <input
              type="tel"
              placeholder="+57 300 000 0000"
              value={emergencyPhone}
              onChange={e => setEmergencyPhone(e.target.value)}
              className="w-full bg-dark-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>
        </div>

        <MemberPlanSection
          planType={planType}
          onPlanTypeChange={handlePlanTypeChange}
          durationDays={durationDays}
          onDurationDaysChange={handleDurationDaysChange}
          startDate={startDate}
          onStartDateChange={handleStartDateChange}
          endDate={endDate}
          onEndDateChange={handleEndDateChange}
          daysFromToday={daysFromToday}
          totalCredits={totalCredits}
          onTotalCreditsChange={handleTotalCreditsChange}
          remainingCredits={remainingCredits}
          onRemainingCreditsChange={val => {
            setRemainingEditedManually(true);
            setRemainingCredits(val);
          }}
          onSelectPresetAmount={setAmount}
          onSelectTiqueteraPreset={(credits, cost) => {
            setTotalCredits(credits);
            setRemainingCredits(credits);
            setRemainingEditedManually(false);
            setAmount(cost);
          }}
          defaultBiweekly={defaultBiweekly}
          defaultMonthly={defaultMonthly}
          defaultQuarterly={defaultQuarterly}
          defaultAnnual={defaultAnnual}
          tiqueteraPresets={tiqueteraPresets}
        />

        <MemberPaymentSection
          planType={planType}
          paymentMode={paymentMode}
          onPaymentModeChange={mode => {
            setPaymentMode(mode);
            setAutoCheckIn(mode !== 'already_paid_notebook');
          }}
          amount={amount}
          onAmountChange={setAmount}
          paymentMethod={paymentMethod}
          onPaymentMethodChange={setPaymentMethod}
          paidNowAmount={paidNowAmount}
          onPaidNowAmountChange={setPaidNowAmount}
          pendingNote={pendingNote}
          onPendingNoteChange={setPendingNote}
          pendingBalance={pendingBalance}
          notes={notes}
          onNotesChange={setNotes}
          autoCheckIn={autoCheckIn}
          onAutoCheckInChange={setAutoCheckIn}
          shouldPrintTicket={shouldPrintTicket}
          onShouldPrintTicketChange={setShouldPrintTicket}
        />

        <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all active:scale-95 ${
              paymentMode === 'pay_later'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-dark-950 hover:brightness-110'
                : paymentMode === 'already_paid_notebook'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-dark-950 hover:brightness-110'
                : 'bg-gradient-to-r from-emerald-500 to-teal-400 text-dark-950 hover:brightness-110 shadow-neon-green'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            {paymentMode === 'already_paid_notebook'
              ? 'Guardar Cliente del Cuaderno'
              : paymentMode === 'pay_later'
              ? 'Registrar con Pago Pendiente'
              : 'Guardar Cliente y Registrar Cobro'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
