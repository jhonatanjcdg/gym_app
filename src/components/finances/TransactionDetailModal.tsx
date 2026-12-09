import React from 'react';
import {
  Calendar,
  Clock,
  CreditCard,
  FileText,
  Printer,
  ShoppingBag,
  Ticket,
  User,
} from 'lucide-react';
import { GymProfileConfig, Member, Transaction } from '../../types';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  getDaysRemaining,
} from '../../utils/formatters';
import { printTransactionReceipt } from '../../utils/thermalReceipt';
import { Modal } from '../common/Modal';

interface TransactionDetailModalProps {
  transaction: Transaction | null;
  member?: Member;
  gymProfile: GymProfileConfig;
  onClose: () => void;
}

export const TransactionDetailModal: React.FC<TransactionDetailModalProps> = ({
  transaction,
  member,
  gymProfile,
  onClose,
}) => {
  if (!transaction) return null;

  const isIncome = transaction.type === 'ingreso';
  const buyerName = transaction.memberName || member?.name || (isIncome ? 'Cliente / Venta General' : 'Gasto Operativo');
  const buyerDoc = transaction.memberDocumentId || member?.documentId;
  const buyerPhone = member?.phone;
  const startDate = transaction.planStartDate || member?.startDate;
  const endDate = transaction.planEndDate || member?.endDate;
  const planType = transaction.planType || member?.planType;
  const credits = transaction.planCredits ?? (planType === 'tiquetera' ? member?.totalCredits : undefined);
  const daysRemaining = endDate ? getDaysRemaining(endDate) : null;

  const planLabel =
    planType === 'tiquetera'
      ? 'Tiquetera (Entradas)'
      : planType === 'mensualidad'
      ? 'Mensualidad / Días'
      : planType === 'diario'
      ? 'Pase por Día'
      : null;

  return (
    <Modal
      isOpen={Boolean(transaction)}
      onClose={onClose}
      title="🧾 Registro Detallado de Compra"
      subtitle={`Comprobante ${transaction.receiptNumber} • ${formatDateTime(transaction.date)}`}
      maxWidth="lg"
    >
      <div className="space-y-4">
        {/* Amount & Category Banner */}
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
            isIncome
              ? 'bg-emerald-500/10 border-emerald-500/30'
              : 'bg-rose-500/10 border-rose-500/30'
          }`}
        >
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              {isIncome ? 'Ingreso Registrado' : 'Gasto Operativo'} • {transaction.category}
            </span>
            <span className="text-sm font-bold text-white mt-0.5 block">
              {transaction.description}
            </span>
          </div>
          <div className="text-right shrink-0">
            <span
              className={`text-xl font-black font-mono ${
                isIncome ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {isIncome ? '+' : '-'} {formatCurrency(transaction.amount, gymProfile.currencySymbol)}
            </span>
            <span className="text-[11px] text-slate-400 block">{transaction.paymentMethod}</span>
          </div>
        </div>

        {/* Who made the purchase */}
        <div className="p-3.5 rounded-xl bg-dark-950 border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-400 uppercase tracking-wider">
            <User className="w-4 h-4" />
            <span>Quién hizo la compra</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Cliente / Titular</span>
              <span className="font-bold text-white">{buyerName}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Cédula / Documento</span>
              <span className="font-mono text-slate-200">{buyerDoc || 'Sin cédula'}</span>
            </div>
            {buyerPhone && (
              <div>
                <span className="text-slate-400 block text-[11px]">Teléfono / WhatsApp</span>
                <span className="font-mono text-slate-200">{buyerPhone}</span>
              </div>
            )}
            <div>
              <span className="text-slate-400 block text-[11px]">Registrado en</span>
              <span className="text-slate-200 font-semibold">
                {transaction.registeredBy || gymProfile.name}
              </span>
            </div>
          </div>
        </div>

        {/* Validity Window (Desde cuándo hasta cuándo vence) */}
        {(startDate || endDate || planLabel || credits) && (
          <div className="p-3.5 rounded-xl bg-dark-950 border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
              <Calendar className="w-4 h-4" />
              <span>Vigencia de la Compra / Plan</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {planLabel && (
                <div>
                  <span className="text-slate-400 block text-[11px]">Tipo de Plan</span>
                  <span className="font-bold text-white">{planLabel}</span>
                </div>
              )}
              {credits !== undefined && (
                <div>
                  <span className="text-slate-400 block text-[11px]">Entradas del Paquete</span>
                  <span className="font-bold text-cyan-400 flex items-center gap-1">
                    <Ticket className="w-3.5 h-3.5" />
                    {credits} entradas
                    {member?.remainingCredits !== undefined
                      ? ` (${member.remainingCredits} disponibles ahora)`
                      : ''}
                  </span>
                </div>
              )}
              {startDate && (
                <div>
                  <span className="text-slate-400 block text-[11px]">Desde (Fecha de Inicio)</span>
                  <span className="font-bold text-white">{formatDate(startDate)}</span>
                </div>
              )}
              {endDate && (
                <div>
                  <span className="text-slate-400 block text-[11px]">Hasta (Fecha Límite / Vence)</span>
                  <span className="font-bold text-amber-400 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    {formatDate(endDate)}
                    {daysRemaining !== null && (
                      <span className="text-[10px] font-mono text-slate-400">
                        ({daysRemaining > 0
                          ? `quedan ${daysRemaining}d`
                          : daysRemaining === 0
                          ? 'vence hoy'
                          : `venció hace ${Math.abs(daysRemaining)}d`})
                      </span>
                    )}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Store Items Summary if POS sale */}
        {transaction.itemsSummary && (
          <div className="p-3.5 rounded-xl bg-dark-950 border border-slate-800 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
              <ShoppingBag className="w-4 h-4" />
              <span>Productos Comprados</span>
            </div>
            <p className="text-xs text-slate-200">{transaction.itemsSummary}</p>
          </div>
        )}

        {/* Payment & Receipt Metadata */}
        <div className="p-3.5 rounded-xl bg-dark-950 border border-slate-800 grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
          <div>
            <span className="text-slate-400 block text-[11px]">Fecha y Hora Compra</span>
            <span className="font-mono text-slate-200">{formatDateTime(transaction.date)}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Método de Pago</span>
            <span className="font-semibold text-white flex items-center gap-1">
              <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
              {transaction.paymentMethod}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">N° Comprobante</span>
            <span className="font-mono font-bold text-white flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-cyan-400" />
              {transaction.receiptNumber}
            </span>
          </div>
        </div>

        {/* Pending Debt Alert if client still owes money */}
        {member && (member.pendingDebt || 0) > 0 && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-center justify-between">
            <span>Saldo pendiente actual del cliente:</span>
            <strong className="font-mono text-sm">
              {formatCurrency(member.pendingDebt || 0, gymProfile.currencySymbol)}
            </strong>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={() => printTransactionReceipt({ transaction, gymConfig: gymProfile })}
            className="px-4 py-2 rounded-xl bg-dark-950 border border-slate-700 text-slate-200 hover:border-emerald-500/50 hover:text-emerald-400 font-bold text-xs flex items-center gap-1.5 transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir Recibo</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-dark-950 font-extrabold text-xs hover:brightness-110 transition-all"
          >
            Cerrar
          </button>
        </div>
      </div>
    </Modal>
  );
};
