import React from 'react';
import { AlertTriangle, ExternalLink, MessageCircle, Zap } from 'lucide-react';
import { Member } from '../../types';
import { formatDate, generateWhatsAppRenewalLink, getDaysRemaining } from '../../utils/formatters';

interface RenewalAlertsTableProps {
  expiringMembers: Member[];
  gymName: string;
  onRenewMember: (member: Member) => void;
}

export const RenewalAlertsTable: React.FC<RenewalAlertsTableProps> = ({
  expiringMembers,
  gymName,
  onRenewMember,
}) => (
  <div className="bg-dark-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
      <div className="flex items-center gap-2">
        <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
          <AlertTriangle className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-white tracking-wide">
            Alertas de Renovación & Recordatorios WhatsApp
          </h3>
          <p className="text-[11px] text-slate-400">
            Socios vencidos o próximos a vencer en los siguientes 7 días
          </p>
        </div>
      </div>

      <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30 font-bold">
        {expiringMembers.length} socios en alerta
      </span>
    </div>

    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="bg-dark-950/80 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
          <tr>
            <th className="py-3 px-3">Cliente</th>
            <th className="py-3 px-3">Plan</th>
            <th className="py-3 px-3">Estado / Entradas</th>
            <th className="py-3 px-3">Fecha Vencimiento</th>
            <th className="py-3 px-3 text-right">Acción Rápida</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/60">
          {expiringMembers.slice(0, 6).map(member => {
            const days = getDaysRemaining(member.endDate);
            const isExpired = member.status === 'vencido' || days < 0;
            const isTiquetera = member.planType === 'tiquetera';
            const waLink = generateWhatsAppRenewalLink(member, gymName);

            return (
              <tr key={member.id} className="hover:bg-slate-800/40 transition-colors">
                <td className="py-3 px-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-amber-400 shrink-0">
                      {member.name
                        .split(' ')
                        .map(n => n[0])
                        .slice(0, 2)
                        .join('')
                        .toUpperCase()}
                    </div>
                    <div>
                      <span className="font-bold text-white block">{member.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{member.phone}</span>
                    </div>
                  </div>
                </td>

                <td className="py-3 px-3 capitalize text-slate-300 font-medium">{member.planType}</td>

                <td className="py-3 px-3">
                  {isTiquetera ? (
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        (member.remainingCredits ?? 0) <= 0
                          ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                          : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                      }`}
                    >
                      {(member.remainingCredits ?? 0) <= 0
                        ? 'Agotada (0 entradas)'
                        : `${member.remainingCredits} entradas restantes`}
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        isExpired
                          ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                          : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                      }`}
                    >
                      {isExpired
                        ? `Vencido hace ${Math.abs(days)}d`
                        : days === 0
                        ? 'Vence hoy'
                        : `Vence en ${days}d`}
                    </span>
                  )}
                </td>

                <td className="py-3 px-3 font-mono text-slate-400">{formatDate(member.endDate)}</td>

                <td className="py-3 px-3 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <a
                      href={waLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 transition-all text-xs font-bold shadow-sm"
                      title="Enviar mensaje personalizado por WhatsApp"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                      <ExternalLink className="w-3 h-3 opacity-60" />
                    </a>

                    <button
                      type="button"
                      onClick={() => onRenewMember(member)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-dark-950 border border-slate-700 text-slate-200 hover:border-emerald-500/50 hover:text-white transition-all text-xs font-bold"
                    >
                      <Zap className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Renovar</span>
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </div>
);
