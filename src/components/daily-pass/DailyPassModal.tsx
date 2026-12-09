import React, { useState, useEffect } from 'react';
import {
  Zap,
  DollarSign,
  CreditCard,
  Wallet,
  Printer,
  HandCoins,
  Search,
  UserPlus,
  X,
  AlertTriangle,
  Dumbbell,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { NumberInput } from '../common/NumberInput';
import { useGym } from '../../context/GymContext';
import { PaymentMethod } from '../../types';
import { printMembershipTicket } from '../../utils/thermalReceipt';
import { formatCurrency, getDaysRemaining, matchesSearch } from '../../utils/formatters';

interface DailyPassModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DailyPassModal: React.FC<DailyPassModalProps> = ({ isOpen, onClose }) => {
  const { members, registerDailyPass, allowPayLaterEntry, gymProfile } = useGym();
  const defaultDailyPrice = gymProfile.defaultDailyPassPrice ?? 4000;
  const defaultCustomClassPrice = gymProfile.defaultCustomClassPrice ?? 6000;

  // Service type: Pase por Día ($4.000) vs Clase Personalizada ($6.000/día)
  const [serviceType, setServiceType] = useState<'diario' | 'clase_personalizada'>('diario');
  const [daysCount, setDaysCount] = useState<number>(1);

  // Client selection mode: existing member ID or 'NEW'
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [clientSearch, setClientSearch] = useState<string>('');

  // New visitor fields
  const [name, setName] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [phone, setPhone] = useState('');

  // Payment fields
  const [amount, setAmount] = useState<number>(defaultDailyPrice);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Efectivo');
  const [shouldPrintTicket, setShouldPrintTicket] = useState<boolean>(false);
  const [isPayLater, setIsPayLater] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setServiceType('diario');
      setDaysCount(1);
      setAmount(defaultDailyPrice);
      setFormError(null);
      setClientSearch('');
      setSelectedMemberId(members.length > 0 ? '' : 'NEW');
      setName('');
      setDocumentId('');
      setPhone('');
      setIsPayLater(false);
    }
  }, [isOpen, defaultDailyPrice, members.length]);

  const unitPrice = serviceType === 'clase_personalizada' ? defaultCustomClassPrice : defaultDailyPrice;

  const handleServiceTypeChange = (type: 'diario' | 'clase_personalizada') => {
    setServiceType(type);
    const nextUnit = type === 'clase_personalizada' ? defaultCustomClassPrice : defaultDailyPrice;
    const safeDays = Math.max(1, daysCount || 1);
    setAmount(nextUnit * safeDays);
  };

  const handleDaysChange = (newDays: number) => {
    setDaysCount(newDays);
    if (newDays > 0) {
      setAmount(unitPrice * newDays);
    }
  };

  const selectedMember =
    selectedMemberId && selectedMemberId !== 'NEW'
      ? members.find(m => m.id === selectedMemberId)
      : undefined;

  const matchingMembers = members
    .filter(
      m =>
        !clientSearch.trim() ||
        matchesSearch(m.name, clientSearch) ||
        matchesSearch(m.documentId, clientSearch)
    )
    .slice(0, 7);

  const selectedHasActivePlan = selectedMember
    ? selectedMember.status === 'activo' &&
      (selectedMember.planType === 'tiquetera'
        ? (selectedMember.remainingCredits ?? 0) > 0
        : getDaysRemaining(selectedMember.endDate) >= 0)
    : false;

  const isCustomClass = serviceType === 'clase_personalizada';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedMemberId) {
      setFormError('Busca y selecciona un cliente ya registrado, o haz clic en "+ Persona Nueva".');
      return;
    }

    if (selectedMemberId === 'NEW' && name.trim().length < 2) {
      setFormError('Escribe el nombre completo de la persona (mínimo 2 letras).');
      return;
    }

    const finalDays = Math.max(1, daysCount || 1);

    if (!amount || amount <= 0) {
      setFormError('El valor a cobrar debe ser mayor a $0.');
      return;
    }

    if (isPayLater) {
      allowPayLaterEntry({
        memberId: selectedMember?.id,
        name: selectedMember ? undefined : name.trim(),
        documentId: selectedMember ? undefined : documentId.trim(),
        phone: selectedMember ? undefined : phone.trim(),
        planType: finalDays > 1 ? 'mensualidad' : 'diario',
        debtAmount: amount,
        grantDays: finalDays,
        isCustomClass,
        note: isCustomClass
          ? `Clase Personalizada (${finalDays} ${finalDays === 1 ? 'día' : 'días'}) pendiente de pago`
          : finalDays > 1
          ? `Pase por ${finalDays} días pendiente de pago`
          : 'Pase por día pendiente de pago (Paga después)',
      });
    } else {
      const targetMember = registerDailyPass({
        memberId: selectedMember?.id,
        name: selectedMember ? selectedMember.name : name.trim(),
        documentId: selectedMember ? selectedMember.documentId : documentId.trim(),
        phone: selectedMember ? selectedMember.phone : phone.trim(),
        amount,
        paymentMethod,
        days: finalDays,
        isCustomClass,
      });

      if (shouldPrintTicket && amount > 0) {
        printMembershipTicket({
          member: targetMember,
          transaction: {
            id: `TRX-${Date.now()}`,
            receiptNumber: `${isCustomClass ? 'CLS' : 'DIA'}-${Math.floor(10000 + Math.random() * 90000)}`,
            date: new Date().toISOString(),
            type: 'ingreso',
            category: isCustomClass ? 'Clase Personalizada' : 'Pase Diario',
            amount,
            paymentMethod,
            description: isCustomClass
              ? `Clase Personalizada (${finalDays} ${finalDays === 1 ? 'día' : 'días'}) - ${targetMember.name}`
              : `Pase por Día (${finalDays} ${finalDays === 1 ? 'día' : 'días'}) - ${targetMember.name}`,
            memberId: targetMember.id,
            memberName: targetMember.name,
          },
          gymConfig: gymProfile,
        });
      }
    }

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="⚡ Pase por Día / Clase Personalizada"
      subtitle="Cobra pase diario o clase personalizada (1 día o varios días) a clientes registrados o nuevos"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-bold text-rose-300">
            ⚠️ {formError}
          </div>
        )}

        {/* Service Type Toggle: Pase por Día ($4.000) vs Clase Personalizada ($6.000) */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleServiceTypeChange('diario')}
            className={`p-3 rounded-xl border text-left transition-all ${
              serviceType === 'diario'
                ? 'border-emerald-500 bg-emerald-500/15 text-white shadow-sm'
                : 'border-slate-800 bg-dark-950 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
              <Zap className="w-4 h-4" />
              <span>Pase por Día</span>
            </div>
            <p className="text-[11px] text-slate-300 font-semibold mt-0.5">
              {formatCurrency(defaultDailyPrice)} / día
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleServiceTypeChange('clase_personalizada')}
            className={`p-3 rounded-xl border text-left transition-all ${
              serviceType === 'clase_personalizada'
                ? 'border-cyan-500 bg-cyan-500/15 text-white shadow-sm'
                : 'border-slate-800 bg-dark-950 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400">
              <Dumbbell className="w-4 h-4" />
              <span>Clase Personalizada</span>
            </div>
            <p className="text-[11px] text-slate-300 font-semibold mt-0.5">
              {formatCurrency(defaultCustomClassPrice)} / día
            </p>
          </button>
        </div>

        {/* Days selector (1 día o varios días) */}
        <div className="p-3 rounded-xl bg-dark-950 border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-300">
              ¿Por cuántos días paga?
            </label>
            <span className="text-[11px] text-slate-400 font-mono">
              {formatCurrency(unitPrice)} × {daysCount || 1} {daysCount === 1 ? 'día' : 'días'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[1, 2, 3, 5, 6].map(d => (
              <button
                key={d}
                type="button"
                onClick={() => handleDaysChange(d)}
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-all ${
                  daysCount === d
                    ? isCustomClass
                      ? 'border-cyan-500 bg-cyan-500/20 text-cyan-300'
                      : 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                    : 'border-slate-800 bg-dark-900 text-slate-400 hover:border-slate-700'
                }`}
              >
                {d} {d === 1 ? 'Día' : 'Días'}
              </button>
            ))}

            <div className="flex items-center gap-1.5 ml-auto">
              <span className="text-[11px] text-slate-400">Otro:</span>
              <NumberInput
                min={1}
                max={365}
                fallbackOnBlur={1}
                value={daysCount}
                onValueChange={handleDaysChange}
                className="w-16 bg-dark-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-bold text-white text-center focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Client Picker: Existing Client Search vs New Visitor */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-slate-300">
              Cliente (Buscar existente o nuevo) *
            </label>
            <button
              type="button"
              onClick={() => {
                setSelectedMemberId('NEW');
                setClientSearch('');
                setFormError(null);
              }}
              className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1 transition-all ${
                selectedMemberId === 'NEW'
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                  : 'bg-dark-950 border-slate-700 text-slate-300 hover:border-emerald-500/50'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>+ Persona Nueva</span>
            </button>
          </div>

          {selectedMember ? (
            <div className="space-y-2">
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/40 flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-white block">{selectedMember.name}</span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {selectedMember.documentId ? `C.C. ${selectedMember.documentId}` : 'Sin cédula'} •{' '}
                    <strong className="uppercase">{selectedMember.status.replace('_', ' ')}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMemberId('');
                    setClientSearch('');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-dark-950 border border-slate-700 text-[11px] font-semibold text-slate-300 hover:text-white flex items-center gap-1"
                >
                  <X className="w-3 h-3" />
                  <span>Cambiar</span>
                </button>
              </div>

              {selectedHasActivePlan && !isCustomClass && (
                <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-start gap-2 text-[11px] text-amber-300">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    Aviso: <strong>{selectedMember.name}</strong> ya tiene un plan vigente. Si igual deseas cobrarle un pase adicional, puedes continuar.
                  </span>
                </div>
              )}
            </div>
          ) : selectedMemberId !== 'NEW' ? (
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={clientSearch}
                  onChange={e => setClientSearch(e.target.value)}
                  placeholder="Buscar por nombre (sin importar tildes) o cédula..."
                  className="w-full bg-dark-950 border border-slate-700 focus:border-emerald-500 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
                />
              </div>

              <div className="max-h-36 overflow-y-auto rounded-xl bg-dark-950 border border-slate-800 divide-y divide-slate-800/60">
                {matchingMembers.length > 0 ? (
                  matchingMembers.map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setSelectedMemberId(m.id);
                        setClientSearch('');
                        setFormError(null);
                      }}
                      className="w-full px-3 py-2 flex items-center justify-between hover:bg-slate-800/60 text-left transition-colors"
                    >
                      <div className="min-w-0 pr-2">
                        <span className="text-xs font-bold text-white block truncate">{m.name}</span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {m.documentId ? `C.C. ${m.documentId}` : 'Sin cédula'}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase shrink-0 ${
                          m.status === 'activo'
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                            : m.status === 'por_vencer'
                            ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                            : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                        }`}
                      >
                        {m.status === 'activo' ? 'Al Día' : m.status.replace('_', ' ')}
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="p-3 text-center text-[11px] text-slate-400">
                    No se encontró ningún cliente con "{clientSearch}". Haz clic en{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setName(clientSearch.trim());
                        setSelectedMemberId('NEW');
                      }}
                      className="text-emerald-400 font-bold underline"
                    >
                      + Persona Nueva
                    </button>
                    .
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3 p-3.5 rounded-xl bg-dark-950 border border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-400 uppercase">
                  Registrar Persona Nueva
                </span>
                {members.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedMemberId('')}
                    className="text-[11px] text-slate-400 hover:text-white underline"
                  >
                    Buscar cliente existente
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Nombre Completo *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Mateo Gómez"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full bg-dark-900 border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Cédula <span className="text-slate-500 font-normal">(Opcional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Opcional"
                    value={documentId}
                    onChange={e => setDocumentId(e.target.value)}
                    className="w-full bg-dark-900 border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Celular <span className="text-slate-500 font-normal">(Opcional)</span>
                  </label>
                  <input
                    type="tel"
                    placeholder="+57 312 000 0000"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className="w-full bg-dark-900 border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Amount */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Total a Cobrar (COP) — Editable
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

        {!isPayLater && (
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">Método de Pago</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'Efectivo', label: 'Efectivo', icon: <DollarSign className="w-4 h-4" /> },
                { id: 'Transferencia / Nequi / Daviplata', label: 'Nequi/Transf', icon: <Wallet className="w-4 h-4" /> },
                { id: 'Tarjeta', label: 'Tarjeta', icon: <CreditCard className="w-4 h-4" /> },
              ].map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id as PaymentMethod)}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-medium transition-all ${
                    paymentMethod === m.id
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-800 bg-dark-950/70 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  {m.icon}
                  <span className="mt-1 truncate max-w-full">{m.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Pay Now vs Pay Later Toggle */}
        <label className="flex items-center justify-between p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 cursor-pointer hover:border-amber-500/50 transition-colors">
          <div className="flex items-center gap-2.5">
            <HandCoins className="w-4 h-4 text-amber-400" />
            <div>
              <span className="text-xs font-bold text-amber-300 block">🤝 Dejar Pasar — Paga Después</span>
              <span className="text-[10px] text-slate-400">Actívalo si entrena hoy pero pagará después</span>
            </div>
          </div>
          <input
            type="checkbox"
            checked={isPayLater}
            onChange={e => setIsPayLater(e.target.checked)}
            className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
          />
        </label>

        {!isPayLater && (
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
        )}

        <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all active:scale-95 ${
              isPayLater
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-dark-950 hover:brightness-110'
                : isCustomClass
                ? 'bg-gradient-to-r from-cyan-500 to-teal-400 text-dark-950 hover:brightness-110 shadow-neon-cyan'
                : 'bg-gradient-to-r from-emerald-500 to-teal-400 text-dark-950 hover:brightness-110 shadow-neon-green'
            }`}
          >
            {isPayLater ? (
              <HandCoins className="w-4 h-4" />
            ) : isCustomClass ? (
              <Dumbbell className="w-4 h-4" />
            ) : (
              <Zap className="w-4 h-4" />
            )}
            {isPayLater
              ? 'Dejar Pasar y Anotar Deuda'
              : isCustomClass
              ? 'Cobrar Clase y Confirmar Entrada'
              : 'Cobrar Pase y Confirmar Entrada'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
