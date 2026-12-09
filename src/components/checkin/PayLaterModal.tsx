import React, { useState, useEffect } from 'react';
import { AlertTriangle, HandCoins, Search, UserPlus, X } from 'lucide-react';
import { useGym, CheckInResult } from '../../context/GymContext';
import { Member, PlanType } from '../../types';
import { formatCurrency, matchesSearch } from '../../utils/formatters';
import { Modal } from '../common/Modal';
import { NumberInput } from '../common/NumberInput';

interface PayLaterModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMember?: Member;
  onConfirmed: (result: CheckInResult) => void;
}

export const PayLaterModal: React.FC<PayLaterModalProps> = ({
  isOpen,
  onClose,
  initialMember,
  onConfirmed,
}) => {
  const { members, gymProfile, allowPayLaterEntry } = useGym();

  const defaultDailyPrice = gymProfile.defaultDailyPassPrice ?? 4000;
  const defaultCustomClassPrice = gymProfile.defaultCustomClassPrice ?? 6000;
  const defaultMonthlyPrice = gymProfile.defaultMonthlyPrice ?? 110000;
  const defaultTiqPrice = gymProfile.defaultTiqueteraPrice ?? 120000;
  const defaultTiqCredits = gymProfile.defaultTiqueteraCredits ?? 12;

  const [memberId, setMemberId] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [newName, setNewName] = useState<string>('');
  const [newDoc, setNewDoc] = useState<string>('');
  const [newPhone, setNewPhone] = useState<string>('');
  const [plan, setPlan] = useState<PlanType>('diario');
  const [isCustomClass, setIsCustomClass] = useState<boolean>(false);
  const [amount, setAmount] = useState<number>(defaultDailyPrice);
  const [days, setDays] = useState<number>(1);
  const [credits, setCredits] = useState<number>(defaultTiqCredits);
  const [note, setNote] = useState<string>('Pase por día pendiente de pago');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setSearch('');
    setNewName('');
    setNewDoc('');
    setNewPhone('');
    setIsCustomClass(false);

    if (initialMember) {
      setMemberId(initialMember.id);
      if (initialMember.planType === 'mensualidad') {
        setPlan('mensualidad');
        setDays(30);
        setAmount(defaultMonthlyPrice);
        setNote('Mensualidad pendiente de pago (Paga después)');
      } else if (initialMember.planType === 'tiquetera') {
        setPlan('tiquetera');
        setCredits(defaultTiqCredits);
        setDays(gymProfile.defaultTiqueteraValidityDays ?? 60);
        setAmount(defaultTiqPrice);
        setNote(`Tiquetera (${defaultTiqCredits} entradas) pendiente de pago`);
      } else {
        setPlan('diario');
        setDays(1);
        setAmount(defaultDailyPrice);
        setNote('Pase por día pendiente de pago');
      }
    } else {
      setMemberId(members.length > 0 ? '' : 'NEW');
      setPlan('diario');
      setDays(1);
      setCredits(defaultTiqCredits);
      setAmount(defaultDailyPrice);
      setNote('Pase por día pendiente de pago');
    }
  }, [
    isOpen,
    initialMember,
    members.length,
    defaultDailyPrice,
    defaultMonthlyPrice,
    defaultTiqCredits,
    defaultTiqPrice,
    gymProfile.defaultTiqueteraValidityDays,
  ]);

  const filteredMatches = members
    .filter(
      m => !search.trim() || matchesSearch(m.name, search) || matchesSearch(m.documentId, search)
    )
    .slice(0, 8);

  const selectedMember =
    memberId && memberId !== 'NEW' ? members.find(m => m.id === memberId) : undefined;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!memberId) {
      setError('Busca y selecciona un cliente, o elige "+ Persona Nueva / Visitante".');
      return;
    }

    if (!amount || amount <= 0) {
      setError('El valor que queda debiendo debe ser mayor a $0.');
      return;
    }

    if (memberId === 'NEW' && newName.trim().length < 2) {
      setError('Escribe el nombre de la persona (mínimo 2 letras).');
      return;
    }

    const res = allowPayLaterEntry({
      memberId: memberId !== 'NEW' ? memberId : undefined,
      name: memberId === 'NEW' ? newName.trim() : undefined,
      documentId: memberId === 'NEW' ? newDoc.trim() : undefined,
      phone: memberId === 'NEW' ? newPhone.trim() : undefined,
      planType: isCustomClass ? (days > 1 ? 'mensualidad' : 'diario') : plan,
      debtAmount: amount,
      grantDays:
        isCustomClass || plan === 'mensualidad'
          ? Math.max(1, days)
          : plan === 'tiquetera'
          ? gymProfile.defaultTiqueteraValidityDays ?? 60
          : 1,
      grantCredits: plan === 'tiquetera' ? Math.max(1, credits) : undefined,
      isCustomClass,
      note,
    });

    onConfirmed(res);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="🤝 Dejar Pasar — Paga Después"
      subtitle="Autoriza la entrada hoy dejando anotado el saldo pendiente por cobrar"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-bold text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-slate-300">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            Se confirmará la asistencia hoy y el valor quedará guardado como{' '}
            <strong className="text-amber-300">Saldo Pendiente por Cobrar</strong>.
          </div>
        </div>

        {/* Searchable Client Picker */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-slate-300">
              Buscar Cliente (por Nombre o Cédula) *
            </label>
            <button
              type="button"
              onClick={() => {
                setMemberId('NEW');
                setSearch('');
              }}
              className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1 transition-all ${
                memberId === 'NEW'
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                  : 'bg-dark-950 border-slate-700 text-slate-300 hover:border-emerald-500/50'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>+ Persona Nueva</span>
            </button>
          </div>

          {selectedMember ? (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/40 flex items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-white block">{selectedMember.name}</span>
                <span className="text-[11px] font-mono text-slate-400">
                  {selectedMember.documentId ? `C.C. ${selectedMember.documentId}` : 'Sin cédula'} • Estado:{' '}
                  <strong className="uppercase">{selectedMember.status.replace('_', ' ')}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMemberId('');
                  setSearch('');
                }}
                className="px-2.5 py-1 rounded-lg bg-dark-950 border border-slate-700 text-[11px] font-semibold text-slate-300 hover:text-white flex items-center gap-1"
              >
                <X className="w-3 h-3" />
                <span>Cambiar</span>
              </button>
            </div>
          ) : memberId !== 'NEW' ? (
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Escribe nombre (sin importar tildes) o cédula..."
                  className="w-full bg-dark-950 border border-slate-700 focus:border-amber-500 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
                />
              </div>

              <div className="max-h-36 overflow-y-auto rounded-xl bg-dark-950 border border-slate-800 divide-y divide-slate-800/60">
                {filteredMatches.length > 0 ? (
                  filteredMatches.map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMemberId(m.id);
                        setSearch('');
                      }}
                      className="w-full px-3 py-2 flex items-center justify-between hover:bg-slate-800/60 text-left transition-colors"
                    >
                      <div>
                        <span className="text-xs font-bold text-white block">{m.name}</span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {m.documentId ? `C.C. ${m.documentId}` : 'Sin cédula'}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                          m.status === 'activo'
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                            : m.status === 'por_vencer'
                            ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                            : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                        }`}
                      >
                        {m.status.replace('_', ' ')}
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="p-3 text-center text-[11px] text-slate-400">
                    No se encontraron clientes con "{search}". Usa <strong>+ Persona Nueva</strong> arriba.
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>

        {/* New Visitor Fields (Cédula OPTIONAL) */}
        {memberId === 'NEW' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-dark-950 border border-slate-800">
            <div className="sm:col-span-2 flex items-center justify-between">
              <span className="text-[11px] font-bold text-emerald-400 uppercase">Datos de Persona Nueva</span>
              {members.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMemberId('')}
                  className="text-[11px] text-slate-400 hover:text-white underline"
                >
                  Buscar cliente existente
                </button>
              )}
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Nombre Completo *</label>
              <input
                type="text"
                required
                placeholder="Ej. Andrés Felipe Castro"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Cédula <span className="text-slate-500 font-normal">(Opcional)</span>
              </label>
              <input
                type="text"
                placeholder="Opcional"
                value={newDoc}
                onChange={e => setNewDoc(e.target.value)}
                className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Celular <span className="text-slate-500 font-normal">(Opcional)</span>
              </label>
              <input
                type="text"
                placeholder="+57 300 000 0000"
                value={newPhone}
                onChange={e => setNewPhone(e.target.value)}
                className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white"
              />
            </div>
          </div>
        )}

        {/* Plan Options */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">Plan que queda debiendo</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => {
                setPlan('diario');
                setIsCustomClass(false);
                setDays(1);
                setAmount(defaultDailyPrice);
                setNote('Pase por día pendiente de pago');
              }}
              className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                plan === 'diario' && !isCustomClass
                  ? 'border-amber-500 bg-amber-500/15 text-white font-bold'
                  : 'border-slate-800 bg-dark-950 text-slate-400'
              }`}
            >
              <div className="text-amber-400 font-bold">Pase Día</div>
              <div className="text-[11px] text-slate-300 mt-0.5">{formatCurrency(defaultDailyPrice)}</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setPlan('diario');
                setIsCustomClass(true);
                setDays(1);
                setAmount(defaultCustomClassPrice);
                setNote('Clase Personalizada (1 día) pendiente de pago');
              }}
              className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                isCustomClass
                  ? 'border-cyan-500 bg-cyan-500/15 text-white font-bold'
                  : 'border-slate-800 bg-dark-950 text-slate-400'
              }`}
            >
              <div className="text-cyan-400 font-bold">Clase Pers.</div>
              <div className="text-[11px] text-slate-300 mt-0.5">{formatCurrency(defaultCustomClassPrice)}/d</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setPlan('mensualidad');
                setIsCustomClass(false);
                setDays(30);
                setAmount(defaultMonthlyPrice);
                setNote('Mensualidad pendiente de pago (Paga después)');
              }}
              className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                plan === 'mensualidad' && !isCustomClass
                  ? 'border-amber-500 bg-amber-500/15 text-white font-bold'
                  : 'border-slate-800 bg-dark-950 text-slate-400'
              }`}
            >
              <div className="text-amber-400 font-bold">Mensualidad</div>
              <div className="text-[11px] text-slate-300 mt-0.5">{formatCurrency(defaultMonthlyPrice)}</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setPlan('tiquetera');
                setIsCustomClass(false);
                setCredits(defaultTiqCredits);
                setAmount(defaultTiqPrice);
                setNote(`Tiquetera (${defaultTiqCredits} entradas) pendiente de pago`);
              }}
              className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                plan === 'tiquetera'
                  ? 'border-amber-500 bg-amber-500/15 text-white font-bold'
                  : 'border-slate-800 bg-dark-950 text-slate-400'
              }`}
            >
              <div className="text-amber-400 font-bold">Tiquetera</div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                {defaultTiqCredits} ent. ({formatCurrency(defaultTiqPrice)})
              </div>
            </button>
          </div>
        </div>

        {(isCustomClass || plan === 'mensualidad') && (
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              {isCustomClass
                ? `Días de Clase Personalizada (${formatCurrency(defaultCustomClassPrice)} c/u)`
                : 'Días que se activan (Personalizable, ej. 15 o 30 días)'}
            </label>
            <NumberInput
              min={1}
              max={365}
              fallbackOnBlur={1}
              value={days}
              onValueChange={d => {
                setDays(d);
                if (isCustomClass && d > 0) {
                  setAmount(d * defaultCustomClassPrice);
                  setNote(`Clase Personalizada (${d} ${d === 1 ? 'día' : 'días'}) pendiente de pago`);
                }
              }}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white font-mono"
            />
          </div>
        )}

        {plan === 'tiquetera' && (
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              Cantidad de Entradas (se descontará 1 por el ingreso de hoy)
            </label>
            <NumberInput
              min={1}
              max={200}
              fallbackOnBlur={1}
              value={credits}
              onValueChange={setCredits}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white font-mono"
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Valor que queda debiendo (COP)
            </label>
            <NumberInput
              min={0}
              fallbackOnBlur={0}
              value={amount}
              onValueChange={setAmount}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-amber-400 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Nota / Fecha promesa de pago
            </label>
            <input
              type="text"
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="Ej. Paga mañana o el viernes"
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>
        </div>

        <div className="pt-3 flex justify-end gap-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-400 text-dark-950 font-extrabold text-xs shadow-sm hover:brightness-110 flex items-center gap-1.5"
          >
            <HandCoins className="w-4 h-4" />
            <span>Confirmar Entrada y Anotar Deuda</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
