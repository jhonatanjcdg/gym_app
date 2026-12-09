import React, { useState, useEffect } from 'react';
import {
  Building2,
  Phone,
  MapPin,
  Receipt,
  DollarSign,
  CheckCircle2,
  Trash2,
  RotateCcw,
  EyeOff,
  Tag,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { ConfirmModal } from '../common/ConfirmModal';
import { NumberInput } from '../common/NumberInput';
import { useGym } from '../../context/GymContext';
import { STORAGE_KEYS } from '../../config/storageKeys';

interface GymProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const HIDE_DEV_CONTROLS_KEY = STORAGE_KEYS.hideDevControls;

export const GymProfileModal: React.FC<GymProfileModalProps> = ({ isOpen, onClose }) => {
  const { gymProfile, updateGymProfile, clearDatabaseForProduction, resetToSeedData, showToast } = useGym();

  const [hideDevControls, setHideDevControls] = useState<boolean>(() => {
    return localStorage.getItem(HIDE_DEV_CONTROLS_KEY) === 'true';
  });
  const [secretClicks, setSecretClicks] = useState(0);
  const [pendingAction, setPendingAction] = useState<'clear_prod' | 'reset_demo' | 'hide_buttons' | null>(null);

  // Secret vendor shortcut (Ctrl + Shift + D) to re-show the panel if ever needed
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'D' || e.key === 'd')) {
        e.preventDefault();
        setHideDevControls(prev => {
          const next = !prev;
          localStorage.setItem(HIDE_DEV_CONTROLS_KEY, String(next));
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const [name, setName] = useState(gymProfile.name);
  const [nit, setNit] = useState(gymProfile.nit);
  const [phone, setPhone] = useState(gymProfile.phone);
  const [address, setAddress] = useState(gymProfile.address);
  const [currencySymbol, setCurrencySymbol] = useState(gymProfile.currencySymbol || '$');
  const [cashInitialBase, setCashInitialBase] = useState(gymProfile.cashInitialBase || 100000);
  const [receiptFooterText, setReceiptFooterText] = useState(gymProfile.receiptFooterText);

  // Customizable default plan tariffs
  const [defaultMonthlyPrice, setDefaultMonthlyPrice] = useState(gymProfile.defaultMonthlyPrice ?? 110000);
  const [defaultBiweeklyPrice, setDefaultBiweeklyPrice] = useState(gymProfile.defaultBiweeklyPrice ?? 65000);
  const [defaultQuarterlyPrice, setDefaultQuarterlyPrice] = useState(gymProfile.defaultQuarterlyPrice ?? 300000);
  const [defaultAnnualPrice, setDefaultAnnualPrice] = useState(gymProfile.defaultAnnualPrice ?? 1050000);
  const [defaultDailyPassPrice, setDefaultDailyPassPrice] = useState(gymProfile.defaultDailyPassPrice ?? 4000);
  const [defaultCustomClassPrice, setDefaultCustomClassPrice] = useState(
    gymProfile.defaultCustomClassPrice ?? 6000
  );
  const [defaultTiqueteraCredits, setDefaultTiqueteraCredits] = useState(gymProfile.defaultTiqueteraCredits ?? 12);
  const [defaultTiqueteraPrice, setDefaultTiqueteraPrice] = useState(gymProfile.defaultTiqueteraPrice ?? 120000);
  const [defaultTiqueteraValidityDays, setDefaultTiqueteraValidityDays] = useState(
    gymProfile.defaultTiqueteraValidityDays ?? 60
  );

  const [isSaved, setIsSaved] = useState(false);

  // Sync fields whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setName(gymProfile.name);
    setNit(gymProfile.nit);
    setPhone(gymProfile.phone);
    setAddress(gymProfile.address);
    setCurrencySymbol(gymProfile.currencySymbol || '$');
    setCashInitialBase(gymProfile.cashInitialBase || 100000);
    setReceiptFooterText(gymProfile.receiptFooterText);
    setDefaultMonthlyPrice(gymProfile.defaultMonthlyPrice ?? 110000);
    setDefaultBiweeklyPrice(gymProfile.defaultBiweeklyPrice ?? 65000);
    setDefaultQuarterlyPrice(gymProfile.defaultQuarterlyPrice ?? 300000);
    setDefaultAnnualPrice(gymProfile.defaultAnnualPrice ?? 1050000);
    setDefaultDailyPassPrice(gymProfile.defaultDailyPassPrice ?? 4000);
    setDefaultCustomClassPrice(gymProfile.defaultCustomClassPrice ?? 6000);
    setDefaultTiqueteraCredits(gymProfile.defaultTiqueteraCredits ?? 12);
    setDefaultTiqueteraPrice(gymProfile.defaultTiqueteraPrice ?? 120000);
    setDefaultTiqueteraValidityDays(gymProfile.defaultTiqueteraValidityDays ?? 60);
  }, [isOpen, gymProfile]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateGymProfile({
      name: name.trim() || 'TITAN PULSE GYM',
      nit: nit.trim() || '901.458.789-1',
      phone: phone.trim() || '+57 300 123 4567',
      address: address.trim() || 'Sede Principal • Calle 50 # 45-20',
      currencySymbol: currencySymbol.trim() || '$',
      cashInitialBase: Math.max(0, Number(cashInitialBase) || 0),
      receiptFooterText: receiptFooterText.trim() || '¡Gracias por entrenar con nosotros!',
      defaultMonthlyPrice: Math.max(0, Number(defaultMonthlyPrice) || 0),
      defaultBiweeklyPrice: Math.max(0, Number(defaultBiweeklyPrice) || 0),
      defaultQuarterlyPrice: Math.max(0, Number(defaultQuarterlyPrice) || 0),
      defaultAnnualPrice: Math.max(0, Number(defaultAnnualPrice) || 0),
      defaultDailyPassPrice: Math.max(0, Number(defaultDailyPassPrice) || 0),
      defaultCustomClassPrice: Math.max(0, Number(defaultCustomClassPrice) || 0),
      defaultTiqueteraCredits: Math.max(1, Number(defaultTiqueteraCredits) || 12),
      defaultTiqueteraPrice: Math.max(0, Number(defaultTiqueteraPrice) || 0),
      defaultTiqueteraValidityDays: Math.max(1, Number(defaultTiqueteraValidityDays) || 60),
      priceDefaultsVersion: 2,
    });

    setIsSaved(true);
    showToast('success', 'Configuración Guardada', 'Los datos y precios de tu gimnasio ya están actualizados.');
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 900);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Mi Gimnasio — Datos y Precios"
      subtitle="Personaliza el nombre de tu gimnasio, tarifas de planes, tiqueteras y recibos"
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Gym Name & NIT */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Nombre del Gimnasio *
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Ej. GIMNASIO FUERZA TOTAL"
                className="w-full bg-dark-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none"
              />
              <Building2 className="w-4 h-4 text-slate-500 absolute right-3 top-2.5" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              NIT / Cédula del Negocio (Opcional)
            </label>
            <input
              type="text"
              value={nit}
              onChange={e => setNit(e.target.value)}
              placeholder="Ej. 901.234.567-8"
              className="w-full bg-dark-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Phone & Address */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Teléfono / WhatsApp del Gimnasio
            </label>
            <div className="relative">
              <input
                type="text"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="Ej. +57 310 987 6543"
                className="w-full bg-dark-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none"
              />
              <Phone className="w-4 h-4 text-slate-500 absolute right-3 top-2.5" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Dirección
            </label>
            <div className="relative">
              <input
                type="text"
                value={address}
                onChange={e => setAddress(e.target.value)}
                placeholder="Ej. Carrera 15 # 85-30"
                className="w-full bg-dark-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none"
              />
              <MapPin className="w-4 h-4 text-slate-500 absolute right-3 top-2.5" />
            </div>
          </div>
        </div>

        {/* Customizable Tariffs Section */}
        <div className="p-4 rounded-2xl bg-dark-950 border border-emerald-500/25 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Tarifas y Precios de tus Planes (Personalizables)
              </span>
            </div>
            <span className="text-[10px] text-slate-400">Se cargan automáticamente al inscribir o renovar</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Quincena (15 días)</label>
              <NumberInput
                min={0}
                fallbackOnBlur={0}
                value={defaultBiweeklyPrice}
                onValueChange={setDefaultBiweeklyPrice}
                className="w-full bg-dark-900 border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Mensualidad (30 días)</label>
              <NumberInput
                min={0}
                fallbackOnBlur={0}
                value={defaultMonthlyPrice}
                onValueChange={setDefaultMonthlyPrice}
                className="w-full bg-dark-900 border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Trimestre (90 días)</label>
              <NumberInput
                min={0}
                fallbackOnBlur={0}
                value={defaultQuarterlyPrice}
                onValueChange={setDefaultQuarterlyPrice}
                className="w-full bg-dark-900 border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Año (365 días)</label>
              <NumberInput
                min={0}
                fallbackOnBlur={0}
                value={defaultAnnualPrice}
                onValueChange={setDefaultAnnualPrice}
                className="w-full bg-dark-900 border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-emerald-400 mb-1">Pase por Día (1 día)</label>
              <NumberInput
                min={0}
                fallbackOnBlur={0}
                value={defaultDailyPassPrice}
                onValueChange={setDefaultDailyPassPrice}
                className="w-full bg-dark-900 border border-emerald-500/40 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-cyan-400 mb-1">Clase Personalizada (día)</label>
              <NumberInput
                min={0}
                fallbackOnBlur={0}
                value={defaultCustomClassPrice}
                onValueChange={setDefaultCustomClassPrice}
                className="w-full bg-dark-900 border border-cyan-500/40 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-cyan-400 mb-1">Tiquetera: Precio</label>
              <NumberInput
                min={0}
                fallbackOnBlur={0}
                value={defaultTiqueteraPrice}
                onValueChange={setDefaultTiqueteraPrice}
                className="w-full bg-dark-900 border border-slate-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-cyan-400 mb-1">Tiquetera: Entradas</label>
              <NumberInput
                min={1}
                fallbackOnBlur={1}
                value={defaultTiqueteraCredits}
                onValueChange={setDefaultTiqueteraCredits}
                className="w-full bg-dark-900 border border-slate-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-cyan-400 mb-1">
                Tiquetera: Días Vigencia
              </label>
              <NumberInput
                min={1}
                fallbackOnBlur={60}
                value={defaultTiqueteraValidityDays}
                onValueChange={setDefaultTiqueteraValidityDays}
                className="w-full bg-dark-900 border border-slate-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none font-mono"
              />
            </div>
          </div>
        </div>

        {/* Currency & Initial Cash Base */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Símbolo de Moneda
            </label>
            <input
              type="text"
              value={currencySymbol}
              onChange={e => setCurrencySymbol(e.target.value)}
              placeholder="$"
              className="w-full bg-dark-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Base Inicial de Caja (Efectivo)
            </label>
            <div className="relative">
              <NumberInput
                min={0}
                fallbackOnBlur={0}
                value={cashInitialBase}
                onValueChange={setCashInitialBase}
                placeholder="100000"
                className="w-full bg-dark-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none font-mono"
              />
              <DollarSign className="w-4 h-4 text-slate-500 absolute right-3 top-2.5" />
            </div>
          </div>
        </div>

        {/* Receipt Footer Note (5 clicks on label secretly unlocks dev panel for vendor) */}
        <div>
          <label
            onClick={() => {
              const nextCount = secretClicks + 1;
              if (nextCount >= 5) {
                setHideDevControls(false);
                localStorage.setItem(HIDE_DEV_CONTROLS_KEY, 'false');
                setSecretClicks(0);
                showToast('info', 'Panel de Vendedor Visible', 'Se han vuelto a mostrar los botones de Producción y Prueba.');
              } else {
                setSecretClicks(nextCount);
              }
            }}
            className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5 select-none"
          >
            Mensaje en Pie de Recibos y Tickets
          </label>
          <div className="relative">
            <textarea
              rows={2}
              value={receiptFooterText}
              onChange={e => setReceiptFooterText(e.target.value)}
              placeholder="Ej. ¡Gracias por entrenar con nosotros! No se hace devolución de dinero..."
              className="w-full bg-dark-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none"
            />
            <Receipt className="w-4 h-4 text-slate-500 absolute right-3 top-2.5" />
          </div>
        </div>

        {/* Production Database Reset Controls (Can be hidden permanently before delivering to client) */}
        {!hideDevControls && (
          <div className="p-3.5 rounded-xl bg-dark-950 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                Estado de Base de Datos (Producción / Entrega a Cliente)
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Al entregar el programa a un gimnasio nuevo, puedes vaciar todos los datos de ejemplo para iniciar desde cero, cargar datos de muestra o quitar estos botones para entregar al cliente final.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPendingAction('clear_prod')}
                className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/25 text-xs font-bold flex items-center gap-1.5 transition-all"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>Vaciar Datos (Dejar en Blanco para Producción)</span>
              </button>

              <button
                type="button"
                onClick={() => setPendingAction('reset_demo')}
                className="px-3 py-2 rounded-xl bg-dark-900 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
                <span>Cargar Datos de Demostración</span>
              </button>

              <button
                type="button"
                onClick={() => setPendingAction('hide_buttons')}
                className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-400 hover:bg-amber-500/25 text-xs font-bold flex items-center gap-1.5 transition-all"
              >
                <EyeOff className="w-3.5 h-3.5 text-amber-400" />
                <span>Quitar Botones de Producción y Prueba</span>
              </button>
            </div>
          </div>
        )}

        {/* Buttons */}
        <div className="pt-2 flex items-center justify-between border-t border-slate-800">
          <div>
            {isSaved && (
              <span className="text-xs text-emerald-400 font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                ¡Datos y precios guardados!
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-dark-950 font-bold text-xs shadow-neon-green hover:brightness-110 active:scale-95 transition-all"
            >
              Guardar Cambios
            </button>
          </div>
        </div>
      </form>

      <ConfirmModal
        isOpen={pendingAction !== null}
        onClose={() => setPendingAction(null)}
        title={
          pendingAction === 'clear_prod'
            ? 'Vaciar Datos para Producción'
            : pendingAction === 'reset_demo'
            ? 'Cargar Datos de Demostración'
            : 'Ocultar Botones de Producción y Prueba'
        }
        variant={pendingAction === 'clear_prod' ? 'danger' : pendingAction === 'hide_buttons' ? 'warning' : 'primary'}
        confirmLabel={
          pendingAction === 'clear_prod'
            ? 'Sí, Dejar en Blanco'
            : pendingAction === 'reset_demo'
            ? 'Sí, Cargar Demo'
            : 'Sí, Ocultar Botones'
        }
        message={
          pendingAction === 'clear_prod' ? (
            '¿Deseas vaciar todos los clientes, ventas y registros de ejemplo para dejar el sistema en blanco listo para Producción?'
          ) : pendingAction === 'reset_demo' ? (
            '¿Cargar nuevamente los datos de demostración comercial?'
          ) : (
            <>
              ¿Quitar y ocultar estos botones de Producción y Prueba para que el cliente no los vea?
              <br />
              <span className="text-[11px] text-slate-400">
                (Para volver a mostrarlos en el futuro si lo necesitas: presiona Ctrl + Shift + D en esta ventana).
              </span>
            </>
          )
        }
        onConfirm={() => {
          if (pendingAction === 'clear_prod') {
            clearDatabaseForProduction();
            onClose();
          } else if (pendingAction === 'reset_demo') {
            resetToSeedData();
            onClose();
          } else if (pendingAction === 'hide_buttons') {
            setHideDevControls(true);
            localStorage.setItem(HIDE_DEV_CONTROLS_KEY, 'true');
            showToast(
              'success',
              'Botones Ocultados',
              'Se quitó el panel de producción y pruebas. El sistema está listo para el cliente final.'
            );
          }
        }}
      />
    </Modal>
  );
};
