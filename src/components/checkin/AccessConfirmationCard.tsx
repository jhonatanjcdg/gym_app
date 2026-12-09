import React from 'react';
import { CheckCircle2, HandCoins, Snowflake, UserCheck, XCircle, Zap } from 'lucide-react';
import { CheckInResult } from '../../context/GymContext';
import { Member } from '../../types';
import { formatCurrency, getDaysRemaining } from '../../utils/formatters';

interface AccessConfirmationCardProps {
  member?: Member;
  lastResult: CheckInResult | null;
  confirmedThisSelection: boolean;
  alreadyEnteredToday: boolean;
  onConfirmAttendance: (member: Member) => void;
  onOpenPayLater: (member: Member) => void;
  onResumeMembership: (memberId: string) => void;
  onRenewMember: (member: Member) => void;
  onSettleDebt: (member: Member) => void;
}

export const AccessConfirmationCard: React.FC<AccessConfirmationCardProps> = ({
  member,
  lastResult,
  confirmedThisSelection,
  alreadyEnteredToday,
  onConfirmAttendance,
  onOpenPayLater,
  onResumeMembership,
  onRenewMember,
  onSettleDebt,
}) => {
  if (!member) {
    return (
      <div className="rounded-2xl p-8 border border-slate-800 bg-dark-900/60 flex flex-col items-center justify-center text-center min-h-[220px]">
        <div className="w-16 h-16 rounded-2xl bg-dark-950 border border-slate-800 flex items-center justify-center text-slate-500 mb-3">
          <UserCheck className="w-8 h-8 text-emerald-500/60" />
        </div>
        <h4 className="text-base font-bold text-white">Selecciona un Cliente</h4>
        <p className="text-xs text-slate-400 max-w-sm mt-1">
          Busca o haz clic en un cliente de la lista izquierda para confirmar su entrada o anotar pago pendiente.
        </p>
      </div>
    );
  }

  const daysRemaining = getDaysRemaining(member.endDate);
  const isAllowed =
    member.status !== 'congelado' &&
    (member.planType === 'tiquetera'
      ? (member.remainingCredits ?? 0) > 0 && daysRemaining >= 0
      : daysRemaining >= 0);

  const statusSummaryText =
    lastResult?.member?.id === member.id
      ? lastResult.record.reason
      : member.status === 'congelado'
      ? `Plan CONGELADO (${member.freezeReason || 'Pausa temporal'}).`
      : member.planType === 'tiquetera'
      ? (member.remainingCredits ?? 0) > 0
        ? `Entrada autorizada - Tiene ${member.remainingCredits} entrada(s) disponibles.`
        : 'Tiquetera agotada (0 entradas disponibles).'
      : daysRemaining > 0
      ? `Entrada autorizada - Le quedan ${daysRemaining} día(s) vigentes.${
          alreadyEnteredToday ? ' ⚠️ (Ya tiene asistencia registrada hoy)' : ''
        }`
      : daysRemaining === 0
      ? `Entrada autorizada - Su plan vence hoy.${
          alreadyEnteredToday ? ' ⚠️ (Ya tiene asistencia registrada hoy)' : ''
        }`
      : `Plan vencido hace ${Math.abs(daysRemaining)} día(s).`;

  return (
    <div
      className={`rounded-2xl p-6 sm:p-8 border-2 shadow-2xl transition-all duration-300 animate-in fade-in zoom-in-95 ${
        isAllowed
          ? 'bg-gradient-to-br from-emerald-950/40 via-dark-900 to-dark-950 border-emerald-500/60 shadow-neon-green'
          : 'bg-gradient-to-br from-rose-950/40 via-dark-900 to-dark-950 border-rose-500/60 shadow-neon-rose'
      }`}
    >
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
        <div className="relative shrink-0">
          <div
            className={`w-20 h-20 rounded-2xl flex items-center justify-center border-2 shadow-xl ${
              isAllowed
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-400'
                : 'bg-rose-500/20 border-rose-400 text-rose-400'
            }`}
          >
            {isAllowed ? <CheckCircle2 className="w-10 h-10" /> : <XCircle className="w-10 h-10" />}
          </div>
        </div>

        <div className="flex-1 text-center sm:text-left min-w-0">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-2">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider border shadow-sm ${
                isAllowed
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                  : 'bg-rose-500/20 border-rose-500/50 text-rose-400'
              }`}
            >
              {isAllowed ? '🟢 ENTRADA AUTORIZADA' : '🔴 PLAN VENCIDO / SIN ENTRADAS'}
            </div>

            {confirmedThisSelection && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-500 text-dark-950 shadow-neon-green">
                <CheckCircle2 className="w-3.5 h-3.5" />
                ¡ASISTENCIA CONFIRMADA!
              </span>
            )}
          </div>

          <h3 className="text-2xl font-black text-white tracking-tight truncate">{member.name}</h3>

          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Cédula: <span className="text-slate-200">{member.documentId || 'Sin cédula'}</span>
          </p>

          {/* Status reason box */}
          <div className="mt-3 p-3 rounded-xl bg-dark-950/70 border border-slate-800 text-xs">
            <p className={`font-semibold ${isAllowed ? 'text-emerald-300' : 'text-rose-300'}`}>
              {statusSummaryText}
            </p>
          </div>

          {/* Pending Debt Banner */}
          {(member.pendingDebt || 0) > 0 && (
            <div className="mt-3 p-3 rounded-xl bg-amber-500/15 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-left">
                <span className="text-xs font-extrabold text-amber-300 block">
                  💰 TIENE PAGO PENDIENTE: {formatCurrency(member.pendingDebt || 0)}
                </span>
                <span className="text-[11px] text-slate-300">
                  {member.pendingDebtReason || 'Entró pendiente de pago'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onSettleDebt(member)}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 text-dark-950 font-extrabold text-xs shadow-neon-green hover:brightness-110 shrink-0"
              >
                💵 Cobrar Ahora
              </button>
            </div>
          )}

          {/* Metrics Row */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
            <div className="p-2.5 rounded-xl bg-dark-950/80 border border-slate-800 text-left">
              <span className="text-[10px] text-slate-500 block uppercase font-bold">Tipo de Plan</span>
              <span className="text-xs font-bold text-white capitalize">
                {member.planType === 'diario' ? 'Pase por Día' : member.planType}
              </span>
            </div>

            {member.planType === 'tiquetera' ? (
              <div className="p-2.5 rounded-xl bg-dark-950/80 border border-slate-800 text-left">
                <span className="text-[10px] text-slate-500 block uppercase font-bold">Entradas Restantes</span>
                <span className="text-xs font-extrabold text-cyan-400">
                  {member.remainingCredits ?? 0} entradas
                </span>
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-dark-950/80 border border-slate-800 text-left">
                <span className="text-[10px] text-slate-500 block uppercase font-bold">Vigencia</span>
                <span
                  className={`text-xs font-extrabold ${
                    daysRemaining < 0
                      ? 'text-rose-400'
                      : daysRemaining <= 3
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {daysRemaining < 0
                    ? `Venció hace ${Math.abs(daysRemaining)}d`
                    : daysRemaining === 0
                    ? 'Vence hoy'
                    : `${daysRemaining} días vigentes`}
                </span>
              </div>
            )}

            <div className="p-2.5 rounded-xl bg-dark-950/80 border border-slate-800 text-left col-span-2 sm:col-span-1">
              <span className="text-[10px] text-slate-500 block uppercase font-bold">Hora</span>
              <span className="text-xs font-mono text-slate-300">
                {new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>

          {/* Action Buttons Bar */}
          <div className="mt-5 pt-4 border-t border-slate-800/90 flex flex-wrap items-center gap-2.5">
            {isAllowed && (
              <button
                type="button"
                onClick={() => onConfirmAttendance(member)}
                className="flex-1 min-w-[180px] py-3 px-5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-dark-950 font-black text-xs shadow-neon-green hover:brightness-110 active:scale-95 flex items-center justify-center gap-2 transition-all"
              >
                <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                <span>
                  {confirmedThisSelection || alreadyEnteredToday
                    ? '✓ Asistencia Confirmada'
                    : '✅ Confirmar Asistencia'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenPayLater(member)}
              className="flex-1 min-w-[175px] py-3 px-4 rounded-xl bg-amber-500/20 border border-amber-500/50 text-amber-300 hover:bg-amber-500/30 font-extrabold text-xs flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <HandCoins className="w-4 h-4 text-amber-400" />
              <span>🤝 Paga Después (Dejar Pasar)</span>
            </button>

            {member.status === 'congelado' && (
              <button
                type="button"
                onClick={() => onResumeMembership(member.id)}
                className="py-3 px-4 rounded-xl bg-cyan-500 text-dark-950 font-extrabold text-xs flex items-center justify-center gap-1.5 hover:brightness-110"
              >
                <Snowflake className="w-4 h-4" />
                <span>Reanudar Plan</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onRenewMember(member)}
              className="py-3 px-4 rounded-xl bg-dark-950 border border-slate-700 hover:border-emerald-500/50 text-slate-200 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              <Zap className="w-4 h-4 text-emerald-400" />
              <span>Renovar Plan</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
