import React from 'react';
import { Calendar, Ticket, Zap } from 'lucide-react';
import { PlanType } from '../../../types';
import { formatCurrency } from '../../../utils/formatters';
import { NumberInput } from '../../common/NumberInput';

interface MemberPlanSectionProps {
  planType: PlanType;
  onPlanTypeChange: (type: PlanType) => void;
  durationDays: number;
  onDurationDaysChange: (days: number) => void;
  startDate: string;
  onStartDateChange: (date: string) => void;
  endDate: string;
  onEndDateChange: (date: string) => void;
  daysFromToday: number;
  totalCredits: number;
  onTotalCreditsChange: (val: number) => void;
  remainingCredits: number;
  onRemainingCreditsChange: (val: number) => void;
  onSelectPresetAmount: (cost: number) => void;
  onSelectTiqueteraPreset: (credits: number, cost: number) => void;
  defaultBiweekly: number;
  defaultMonthly: number;
  defaultQuarterly: number;
  defaultAnnual: number;
  tiqueteraPresets: { credits: number; label: string; cost: number }[];
}

export const MemberPlanSection: React.FC<MemberPlanSectionProps> = ({
  planType,
  onPlanTypeChange,
  durationDays,
  onDurationDaysChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  daysFromToday,
  totalCredits,
  onTotalCreditsChange,
  remainingCredits,
  onRemainingCreditsChange,
  onSelectPresetAmount,
  onSelectTiqueteraPreset,
  defaultBiweekly,
  defaultMonthly,
  defaultQuarterly,
  defaultAnnual,
  tiqueteraPresets,
}) => (
  <>
    {/* Plan Model Selection */}
    <div className="pt-1">
      <label className="block text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
        Tipo de Plan
      </label>
      <div className="grid grid-cols-3 gap-2">
        {[
          {
            id: 'tiquetera',
            label: 'Tiquetera (Entradas)',
            desc: 'Cantidad de entradas a medida',
            icon: <Ticket className="w-4 h-4" />,
          },
          {
            id: 'diario',
            label: 'Pase por Día',
            desc: 'Válido por 1 día',
            icon: <Zap className="w-4 h-4" />,
          },
          {
            id: 'mensualidad',
            label: 'Mensualidad / Días',
            desc: 'Quincena, mes o días exactos',
            icon: <Calendar className="w-4 h-4" />,
          },
        ].map(m => (
          <button
            key={m.id}
            type="button"
            onClick={() => onPlanTypeChange(m.id as PlanType)}
            className={`p-3 rounded-xl border text-left transition-all ${
              planType === m.id
                ? 'border-emerald-500 bg-emerald-500/15 text-white shadow-sm'
                : 'border-slate-800 bg-dark-950 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
              {m.icon}
              <span>{m.label}</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">{m.desc}</p>
          </button>
        ))}
      </div>
    </div>

    {/* Mensualidad Configuration */}
    {planType === 'mensualidad' && (
      <div className="space-y-3 p-3.5 rounded-2xl bg-dark-950 border border-slate-800">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { days: 15, label: 'Quincena (15d)', cost: defaultBiweekly },
            { days: 30, label: '1 Mes (30d)', cost: defaultMonthly },
            { days: 90, label: '3 Meses (90d)', cost: defaultQuarterly },
            { days: 365, label: '1 Año (365d)', cost: defaultAnnual },
          ].map(p => (
            <button
              key={p.days}
              type="button"
              onClick={() => {
                onDurationDaysChange(p.days);
                onSelectPresetAmount(p.cost);
              }}
              className={`p-2 rounded-xl border text-xs text-left transition-all ${
                durationDays === p.days
                  ? 'border-emerald-500 bg-emerald-500/15 text-white font-bold'
                  : 'border-slate-800 bg-dark-900 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div>{p.label}</div>
              <div className="text-[11px] text-emerald-400 font-semibold">{formatCurrency(p.cost)}</div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Días del Plan (Personalizable)
            </label>
            <NumberInput
              min={1}
              max={1825}
              fallbackOnBlur={1}
              value={durationDays}
              onValueChange={onDurationDaysChange}
              className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Fecha de Inicio</label>
            <input
              type="date"
              value={startDate}
              onChange={e => onStartDateChange(e.target.value)}
              className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-emerald-400 mb-1">
              Fecha de Vencimiento *
            </label>
            <input
              type="date"
              required
              value={endDate}
              onChange={e => onEndDateChange(e.target.value)}
              className="w-full bg-dark-900 border border-emerald-500/50 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="text-[11px] text-slate-400 flex items-center justify-between pt-0.5">
          <span>Puedes poner la fecha exacta que aparece en tu cuaderno.</span>
          <span className="font-bold text-emerald-400">
            {daysFromToday > 0
              ? `Quedarán ${daysFromToday} día(s) vigentes`
              : daysFromToday === 0
              ? 'Vence hoy'
              : `Vencido hace ${Math.abs(daysFromToday)} día(s)`}
          </span>
        </div>
      </div>
    )}

    {/* Tiquetera Configuration */}
    {planType === 'tiquetera' && (
      <div className="space-y-3 p-3.5 rounded-2xl bg-dark-950 border border-slate-800">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {tiqueteraPresets.map(p => (
            <button
              key={p.credits}
              type="button"
              onClick={() => onSelectTiqueteraPreset(p.credits, p.cost)}
              className={`p-2 rounded-xl border text-xs text-left transition-all ${
                totalCredits === p.credits
                  ? 'border-cyan-500 bg-cyan-500/15 text-white font-bold'
                  : 'border-slate-800 bg-dark-900 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div>{p.label}</div>
              <div className="text-[11px] text-cyan-400 font-semibold">{formatCurrency(p.cost)}</div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Total de Entradas del Paquete
            </label>
            <NumberInput
              min={1}
              max={500}
              fallbackOnBlur={1}
              value={totalCredits}
              onValueChange={onTotalCreditsChange}
              className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-cyan-400 mb-1">
              Entradas Disponibles Ahora
            </label>
            <NumberInput
              min={0}
              max={500}
              fallbackOnBlur={0}
              value={remainingCredits}
              onValueChange={onRemainingCreditsChange}
              className="w-full bg-dark-900 border border-cyan-500/50 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Fecha de Inicio
            </label>
            <input
              type="date"
              value={startDate}
              onChange={e => onStartDateChange(e.target.value)}
              className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-cyan-400 mb-1">
              Fecha Límite de Uso *
            </label>
            <input
              type="date"
              required
              value={endDate}
              onChange={e => onEndDateChange(e.target.value)}
              className="w-full bg-dark-900 border border-cyan-500/50 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        <p className="text-[11px] text-slate-400">
          💡 Si estás pasando un cliente del cuaderno que compró 12 entradas pero ya usó 5, pon{' '}
          <strong>Total: 12</strong> y <strong>Disponibles: 7</strong>.
        </p>
      </div>
    )}

    {/* Pase por Día Configuration */}
    {planType === 'diario' && (
      <div className="space-y-2.5 p-3.5 rounded-2xl bg-dark-950 border border-slate-800">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Fecha de Inicio
            </label>
            <input
              type="date"
              value={startDate}
              onChange={e => onStartDateChange(e.target.value)}
              className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-emerald-400 mb-1">
              Fecha Límite / Vencimiento *
            </label>
            <input
              type="date"
              required
              value={endDate}
              onChange={e => onEndDateChange(e.target.value)}
              className="w-full bg-dark-900 border border-emerald-500/50 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </div>
    )}
  </>
);
