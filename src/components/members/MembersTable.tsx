import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  HandCoins,
  MessageCircle,
  Snowflake,
  Trash2,
  Zap,
} from 'lucide-react';
import { Member } from '../../types';
import {
  formatCurrency,
  formatDate,
  generateWhatsAppRenewalLink,
  getDaysRemaining,
} from '../../utils/formatters';

interface MembersTableProps {
  members: Member[];
  gymName: string;
  defaultDailyPrice: number;
  onSettleDebt: (member: Member) => void;
  onQuickPayLater: (member: Member) => void;
  onViewDetail: (member: Member) => void;
  onRenew: (member: Member) => void;
  onFreeze: (member: Member) => void;
  onRequestDelete: (member: Member) => void;
}

export const MembersTable: React.FC<MembersTableProps> = ({
  members,
  gymName,
  defaultDailyPrice,
  onSettleDebt,
  onQuickPayLater,
  onViewDetail,
  onRenew,
  onFreeze,
  onRequestDelete,
}) => (
  <div className="bg-dark-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="bg-dark-950/80 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
          <tr>
            <th className="py-3 px-4">Cliente</th>
            <th className="py-3 px-4">Cédula</th>
            <th className="py-3 px-4">Plan</th>
            <th className="py-3 px-4">Vencimiento / Entradas</th>
            <th className="py-3 px-4">Estado</th>
            <th className="py-3 px-4 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/60">
          {members.length > 0 ? (
            members.map(member => {
              const days = getDaysRemaining(member.endDate);
              const isTiquetera = member.planType === 'tiquetera';

              return (
                <tr key={member.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-emerald-400 shrink-0">
                        {member.name
                          .split(' ')
                          .map(n => n[0])
                          .slice(0, 2)
                          .join('')
                          .toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <span className="font-bold text-white block truncate">{member.name}</span>
                        <span className="text-[10px] text-slate-400 truncate block">
                          {member.phone || member.email || 'Sin contacto registrado'}
                        </span>
                        {(member.pendingDebt || 0) > 0 && (
                          <span className="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold text-[10px]">
                            💰 Debe {formatCurrency(member.pendingDebt || 0)}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-4 font-mono text-slate-300">
                    {member.documentId ? (
                      member.documentId
                    ) : (
                      <span className="text-slate-500 italic font-sans">Sin cédula</span>
                    )}
                  </td>

                  <td className="py-3 px-4 capitalize">
                    <span className="px-2 py-0.5 rounded-md bg-dark-950 border border-slate-800 text-slate-300 font-semibold text-[11px]">
                      {member.planType === 'diario' ? 'Pase por Día' : member.planType}
                    </span>
                  </td>

                  <td className="py-3 px-4 font-mono text-slate-300">
                    {isTiquetera ? (
                      <div>
                        <span className="font-bold text-cyan-400">{member.remainingCredits ?? 0}</span>
                        <span className="text-slate-500"> / {member.totalCredits ?? 0} entradas</span>
                        <span className="text-[10px] text-slate-500 block font-sans">
                          Vence: {formatDate(member.endDate)}
                        </span>
                      </div>
                    ) : member.planType === 'diario' ? (
                      <div>
                        <span className={`font-bold ${days >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {days > 0
                            ? `Quedan ${days} día${days === 1 ? '' : 's'}`
                            : days === 0
                            ? 'Válido hoy'
                            : `Venció hace ${Math.abs(days)}d`}
                        </span>
                        <span className="text-[10px] text-slate-500 block font-sans">
                          {formatDate(member.endDate)}
                        </span>
                      </div>
                    ) : (
                      <div>
                        <span className="text-white font-bold">{formatDate(member.endDate)}</span>
                        <span className="text-[10px] text-slate-500 block font-sans">
                          {days < 0
                            ? `Venció hace ${Math.abs(days)}d`
                            : days === 0
                            ? 'Vence hoy'
                            : `Quedan ${days} día${days === 1 ? '' : 's'}`}
                        </span>
                      </div>
                    )}
                  </td>

                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        member.status === 'activo'
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : member.status === 'por_vencer'
                          ? 'bg-amber-500/15 text-amber-400 border-amber-500/30 animate-pulse'
                          : member.status === 'congelado'
                          ? 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30'
                          : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                      }`}
                    >
                      {member.status === 'activo' && <CheckCircle2 className="w-3 h-3" />}
                      {member.status === 'por_vencer' && <Clock className="w-3 h-3" />}
                      {member.status === 'congelado' && <Snowflake className="w-3 h-3" />}
                      {member.status === 'vencido' && <AlertTriangle className="w-3 h-3" />}
                      {member.status === 'activo'
                        ? 'Al Día'
                        : member.status === 'por_vencer'
                        ? 'Por Vencer'
                        : member.status === 'congelado'
                        ? 'Congelado'
                        : 'Vencido'}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {(member.pendingDebt || 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => onSettleDebt(member)}
                          className="px-2 py-1 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 font-bold text-[10px] flex items-center gap-1"
                          title="Cobrar total o abono personalizado"
                        >
                          <HandCoins className="w-3.5 h-3.5" />
                          <span>Cobrar</span>
                        </button>
                      )}

                      {member.status === 'vencido' && (
                        <button
                          type="button"
                          onClick={() => onQuickPayLater(member)}
                          className="p-1.5 rounded-lg bg-dark-950 border border-amber-500/40 text-amber-400 hover:bg-amber-500/20"
                          title={`Dejar pasar hoy (Paga después - anota ${formatCurrency(defaultDailyPrice)} pendientes)`}
                        >
                          <HandCoins className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onViewDetail(member)}
                        className="p-1.5 rounded-lg bg-dark-950 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700"
                        title="Ver ficha, editar fechas/entradas y medidas"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onRenew(member)}
                        className="p-1.5 rounded-lg bg-dark-950 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20"
                        title="Renovar plan o recargar entradas"
                      >
                        <Zap className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onFreeze(member)}
                        className="p-1.5 rounded-lg bg-dark-950 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20"
                        title={
                          member.status === 'congelado'
                            ? 'Reanudar plan congelado'
                            : 'Congelar / pausar plan'
                        }
                      >
                        <Snowflake className="w-3.5 h-3.5" />
                      </button>

                      {member.phone && (
                        <a
                          href={generateWhatsAppRenewalLink(member, gymName)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg bg-dark-950 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20"
                          title="Enviar recordatorio por WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => onRequestDelete(member)}
                        className="p-1.5 rounded-lg bg-dark-950 border border-slate-800 text-slate-500 hover:text-rose-400 hover:border-rose-500/30"
                        title="Eliminar cliente"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                No se encontraron clientes con ese criterio de búsqueda.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </div>
);
