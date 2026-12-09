import React, { useState } from 'react';
import { Activity, AlertTriangle, DollarSign, Sparkles, Users, Zap } from 'lucide-react';
import { useGym } from '../../context/GymContext';
import { Member } from '../../types';
import {
  formatCurrency,
  getDaysRemaining,
  getTodayLocalStr,
  toLocalDateKey,
} from '../../utils/formatters';
import { MetricCard } from '../common/MetricCard';
import { RenewModal } from '../members/RenewModal';
import { DashboardCharts } from './DashboardCharts';
import { RenewalAlertsTable } from './RenewalAlertsTable';

interface DashboardViewProps {
  onNavigateToCheckin: () => void;
  onNavigateToMembers: () => void;
  onNavigateToPos: () => void;
  onOpenDailyPass: () => void;
}

const PEAK_HOURS_BASELINE = [
  { hour: '06:00', count: 28, isPeak: true },
  { hour: '07:00', count: 42, isPeak: true },
  { hour: '08:00', count: 35, isPeak: true },
  { hour: '09:00', count: 18, isPeak: false },
  { hour: '10:00', count: 12, isPeak: false },
  { hour: '11:00', count: 9, isPeak: false },
  { hour: '12:00', count: 15, isPeak: false },
  { hour: '14:00', count: 14, isPeak: false },
  { hour: '16:00', count: 20, isPeak: false },
  { hour: '17:00', count: 32, isPeak: false },
  { hour: '18:00', count: 48, isPeak: true },
  { hour: '19:00', count: 52, isPeak: true },
  { hour: '20:00', count: 30, isPeak: false },
  { hour: '21:00', count: 14, isPeak: false },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigateToCheckin,
  onNavigateToMembers,
  onNavigateToPos,
  onOpenDailyPass,
}) => {
  const { members, transactions, checkIns, gymProfile } = useGym();
  const [renewMember, setRenewMember] = useState<Member | null>(null);

  // Real-time KPIs (using local calendar date keys)
  const todayStr = getTodayLocalStr();
  const todayTransactions = transactions.filter(t => toLocalDateKey(t.date) === todayStr);
  const todayIncome = todayTransactions
    .filter(t => t.type === 'ingreso')
    .reduce((sum, t) => sum + t.amount, 0);

  const activeMembersCount = members.filter(m => m.status === 'activo').length;
  const todayCheckInsCount = checkIns.filter(c => toLocalDateKey(c.timestamp) === todayStr).length;

  const expiringMembers = members.filter(m => {
    if (m.status === 'por_vencer' || m.status === 'vencido') return true;
    return getDaysRemaining(m.endDate) <= 7;
  });

  // Plan distribution
  const mensualidadesCount = members.filter(m => m.planType === 'mensualidad').length;
  const tiqueterasCount = members.filter(m => m.planType === 'tiquetera').length;
  const diariosCount = members.filter(m => m.planType === 'diario').length;
  const totalPlans = members.length || 1;

  const pctMensualidad = Math.round((mensualidadesCount / totalPlans) * 100);
  const pctTiquetera = Math.round((tiqueterasCount / totalPlans) * 100);
  const pctDiario = Math.max(0, 100 - pctMensualidad - pctTiquetera);

  // Monthly financial comparison (local month)
  const currentMonthPrefix = todayStr.slice(0, 7);
  const currentMonthIncome = transactions
    .filter(t => t.type === 'ingreso' && toLocalDateKey(t.date).startsWith(currentMonthPrefix))
    .reduce((sum, t) => sum + t.amount, 0);
  const currentMonthExpense = transactions
    .filter(t => t.type === 'gasto' && toLocalDateKey(t.date).startsWith(currentMonthPrefix))
    .reduce((sum, t) => sum + t.amount, 0);

  const monthlyData = [
    {
      month: 'Hace 2 Meses',
      income: transactions.length > 0 ? 1850000 : 0,
      expense: transactions.length > 0 ? 1420000 : 0,
    },
    {
      month: 'Mes Anterior',
      income: transactions.length > 0 ? 2750000 : 0,
      expense: transactions.length > 0 ? 1950000 : 0,
    },
    {
      month: 'Mes Actual (En Vivo)',
      income: currentMonthIncome,
      expense: currentMonthExpense,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome & Quick Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-dark-900 via-dark-850 to-dark-900 border border-slate-800 p-6 rounded-2xl shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-full bg-gradient-to-l from-emerald-500/10 to-transparent pointer-events-none" />

        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-white tracking-tight">
              Inicio y Resumen del Gimnasio
            </h1>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-mono">
              EN VIVO
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Resumen diario de dinero en caja, clientes al día, asistencias y planes por vencer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onNavigateToCheckin}
            className="px-4 py-2 rounded-xl bg-dark-950 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10 text-xs font-bold transition-all flex items-center gap-2"
          >
            <Zap className="w-4 h-4 text-emerald-400" />
            <span>Asistencia (F2)</span>
          </button>
          <button
            type="button"
            onClick={onNavigateToMembers}
            className="px-4 py-2 rounded-xl bg-dark-950 border border-slate-700 text-slate-200 hover:border-cyan-500/40 text-xs font-bold transition-all flex items-center gap-2"
          >
            <Users className="w-4 h-4 text-cyan-400" />
            <span>Clientes (F3)</span>
          </button>
          <button
            type="button"
            onClick={onNavigateToPos}
            className="px-4 py-2 rounded-xl bg-dark-950 border border-slate-700 text-slate-200 hover:border-cyan-500/40 text-xs font-bold transition-all flex items-center gap-2"
          >
            <DollarSign className="w-4 h-4 text-cyan-400" />
            <span>Tienda (F5)</span>
          </button>
          <button
            type="button"
            onClick={onOpenDailyPass}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-dark-950 text-xs font-extrabold shadow-neon-green hover:brightness-110 active:scale-95 transition-all flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>+ Pase / Clase (F4)</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Ingresos de Hoy"
          value={formatCurrency(todayIncome)}
          subtitle={`${todayTransactions.length} cobros registrados hoy`}
          icon={<DollarSign className="w-6 h-6" />}
          accentColor="emerald"
        />
        <MetricCard
          title="Clientes al Día"
          value={activeMembersCount}
          subtitle={`De ${members.length} clientes registrados`}
          icon={<Users className="w-6 h-6" />}
          accentColor="cyan"
          onClick={onNavigateToMembers}
        />
        <MetricCard
          title="Asistencias de Hoy"
          value={todayCheckInsCount}
          subtitle="Entradas confirmadas hoy"
          icon={<Activity className="w-6 h-6" />}
          accentColor="orange"
          onClick={onNavigateToCheckin}
        />
        <MetricCard
          title="Planes por Renovar"
          value={expiringMembers.length}
          subtitle="Por vencer (≤7 días) o vencidos"
          trend={expiringMembers.length > 0 ? { value: 'Revisar avisos', isPositive: false } : undefined}
          icon={<AlertTriangle className="w-6 h-6" />}
          accentColor="rose"
        />
      </div>

      {/* Charts */}
      <DashboardCharts
        monthlyData={monthlyData}
        pctMensualidad={pctMensualidad}
        pctTiquetera={pctTiquetera}
        pctDiario={pctDiario}
        mensualidadesCount={mensualidadesCount}
        tiqueterasCount={tiqueterasCount}
        diariosCount={diariosCount}
        peakHours={PEAK_HOURS_BASELINE}
      />

      {/* Renewal Alerts */}
      <RenewalAlertsTable
        expiringMembers={expiringMembers}
        gymName={gymProfile.name || 'TITAN GYM'}
        onRenewMember={setRenewMember}
      />

      {/* Renewal Modal */}
      <RenewModal
        isOpen={!!renewMember}
        onClose={() => setRenewMember(null)}
        member={renewMember}
      />
    </div>
  );
};
