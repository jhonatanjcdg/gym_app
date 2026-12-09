import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  MessageCircle,
  Search,
  Snowflake,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { useGym } from '../../context/GymContext';
import { Member, MemberStatus, PlanType } from '../../types';
import { getDaysRemaining, matchesSearch } from '../../utils/formatters';
import { exportMembersPdf } from '../../utils/pdfExport';
import { Modal } from '../common/Modal';
import { MemberDetailModal } from './MemberDetailModal';
import { RenewModal } from './RenewModal';
import { AddMemberModal } from './AddMemberModal';
import { FreezeMemberModal } from './FreezeMemberModal';
import { WhatsAppRemindersModal } from './WhatsAppRemindersModal';
import { SettleDebtModal } from './SettleDebtModal';
import { MembersTable } from './MembersTable';

export const MembersView: React.FC = () => {
  const { members, deleteMember, gymProfile, allowPayLaterEntry } = useGym();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPlanTab, setSelectedPlanTab] = useState<'all' | PlanType | 'alertas' | 'deuda'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | MemberStatus>('all');
  const [daysFilter, setDaysFilter] = useState<
    'all' | 'today' | '1_3' | '4_7' | '8_15' | 'gt_15' | 'expired'
  >('all');

  const [selectedMemberDetail, setSelectedMemberDetail] = useState<Member | null>(null);
  const [selectedMemberRenew, setSelectedMemberRenew] = useState<Member | null>(null);
  const [selectedMemberFreeze, setSelectedMemberFreeze] = useState<Member | null>(null);
  const [selectedMemberDebt, setSelectedMemberDebt] = useState<Member | null>(null);
  const [memberToDelete, setMemberToDelete] = useState<Member | null>(null);
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [isWhatsAppRemindersOpen, setIsWhatsAppRemindersOpen] = useState(false);

  const filteredMembers = members.filter(member => {
    if (searchTerm.trim()) {
      const matched =
        matchesSearch(member.name, searchTerm) ||
        matchesSearch(member.documentId, searchTerm) ||
        matchesSearch(member.phone, searchTerm) ||
        matchesSearch(member.email, searchTerm);
      if (!matched) return false;
    }

    if (selectedPlanTab === 'deuda') {
      if (!member.pendingDebt || member.pendingDebt <= 0) return false;
    } else if (selectedPlanTab === 'alertas') {
      if (member.status !== 'por_vencer' && member.status !== 'vencido') return false;
    } else if (selectedPlanTab !== 'all' && member.planType !== selectedPlanTab) {
      return false;
    }

    if (statusFilter !== 'all' && member.status !== statusFilter) return false;

    if (daysFilter !== 'all') {
      const days = getDaysRemaining(member.endDate);
      if (daysFilter === 'today' && days !== 0) return false;
      if (daysFilter === '1_3' && !(days >= 1 && days <= 3)) return false;
      if (daysFilter === '4_7' && !(days >= 4 && days <= 7)) return false;
      if (daysFilter === '8_15' && !(days >= 8 && days <= 15)) return false;
      if (daysFilter === 'gt_15' && !(days > 15)) return false;
      if (daysFilter === 'expired' && !(days < 0 || member.status === 'vencido')) return false;
    }

    return true;
  });

  const totalCount = members.length;
  const activeCount = members.filter(m => m.status === 'activo').length;
  const expiringCount = members.filter(m => m.status === 'por_vencer').length;
  const expiredCount = members.filter(m => m.status === 'vencido').length;
  const frozenCount = members.filter(m => m.status === 'congelado').length;
  const defaultDailyPrice = gymProfile.defaultDailyPassPrice ?? 4000;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-dark-900 border border-slate-800 p-5 rounded-2xl shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-neon-green">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-white tracking-tight">Clientes y Planes</h2>
              <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                {members.length} registrados
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Control de mensualidades, tiqueteras por entradas, pases por día y saldos pendientes.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => exportMembersPdf(members)}
            className="px-3.5 py-2.5 rounded-xl bg-dark-950 border border-slate-700 hover:border-slate-600 text-slate-300 font-bold text-xs transition-all flex items-center justify-center gap-2"
            title="Exportar lista de clientes a PDF"
          >
            <FileText className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">Exportar PDF</span>
          </button>

          <button
            type="button"
            onClick={() => setIsWhatsAppRemindersOpen(true)}
            className="px-3.5 py-2.5 rounded-xl bg-dark-950 border border-green-600/40 hover:border-green-500/60 text-green-400 font-bold text-xs transition-all flex items-center justify-center gap-2"
            title="Enviar recordatorios por WhatsApp"
          >
            <MessageCircle className="w-4 h-4 text-green-400" />
            <span className="hidden sm:inline">Avisos WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddMemberOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-dark-950 font-bold text-xs shadow-neon-green hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Registrar Nuevo Cliente</span>
          </button>
        </div>
      </div>

      {/* KPI Chips */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-3.5 rounded-xl bg-dark-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Total Clientes</span>
            <span className="text-xl font-black text-white">{totalCount}</span>
          </div>
          <Users className="w-5 h-5 text-slate-500" />
        </div>

        <div className="p-3.5 rounded-xl bg-dark-900 border border-emerald-500/30 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase text-emerald-400 block">Al Día</span>
            <span className="text-xl font-black text-emerald-400">{activeCount}</span>
          </div>
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
        </div>

        <div className="p-3.5 rounded-xl bg-dark-900 border border-amber-500/30 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase text-amber-400 block">Por Vencer (≤3d)</span>
            <span className="text-xl font-black text-amber-400">{expiringCount}</span>
          </div>
          <Clock className="w-5 h-5 text-amber-400 animate-pulse" />
        </div>

        <div className="p-3.5 rounded-xl bg-dark-900 border border-rose-500/30 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase text-rose-400 block">Vencidos</span>
            <span className="text-xl font-black text-rose-400">{expiredCount}</span>
          </div>
          <XCircle className="w-5 h-5 text-rose-400" />
        </div>

        <div className="p-3.5 rounded-xl bg-dark-900 border border-cyan-500/30 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase text-cyan-400 block">Congelados</span>
            <span className="text-xl font-black text-cyan-400">{frozenCount}</span>
          </div>
          <Snowflake className="w-5 h-5 text-cyan-400" />
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-dark-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
          {[
            { id: 'all', label: 'Todos los Planes' },
            { id: 'mensualidad', label: '📅 Mensualidades' },
            { id: 'tiquetera', label: '🎟️ Tiqueteras' },
            { id: 'diario', label: '⚡ Pases por Día' },
            { id: 'alertas', label: '⚠️ Por Vencer / Vencidos' },
            {
              id: 'deuda',
              label: `💰 Pagan Después (${members.filter(m => (m.pendingDebt || 0) > 0).length})`,
            },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedPlanTab(tab.id as typeof selectedPlanTab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedPlanTab === tab.id
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                  : 'bg-dark-950 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
            <input
              type="text"
              placeholder="Buscar cliente por nombre (con o sin tilde), cédula, teléfono..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full bg-dark-950 border border-slate-800 focus:border-emerald-500 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as typeof statusFilter)}
              className="bg-dark-950 border border-slate-800 text-xs text-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500 flex-1 sm:flex-none"
            >
              <option value="all">Todos los Estados</option>
              <option value="activo">Solo Al Día</option>
              <option value="por_vencer">Solo Por Vencer</option>
              <option value="vencido">Solo Vencidos</option>
              <option value="congelado">Solo Congelados</option>
            </select>

            <select
              value={daysFilter}
              onChange={e => setDaysFilter(e.target.value as typeof daysFilter)}
              className="bg-dark-950 border border-slate-800 text-xs text-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500 flex-1 sm:flex-none"
              title="Filtrar clientes por días vigentes"
            >
              <option value="all">Filtrar por Días (Todos)</option>
              <option value="today">Vence Hoy (0 días)</option>
              <option value="1_3">Quedan 1 a 3 días</option>
              <option value="4_7">Quedan 4 a 7 días</option>
              <option value="8_15">Quedan 8 a 15 días</option>
              <option value="gt_15">Más de 15 días</option>
              <option value="expired">Ya Vencidos</option>
            </select>
          </div>
        </div>
      </div>

      {/* Clients Table */}
      <MembersTable
        members={filteredMembers}
        gymName={gymProfile.name || 'TITAN GYM'}
        defaultDailyPrice={defaultDailyPrice}
        onSettleDebt={setSelectedMemberDebt}
        onQuickPayLater={member =>
          allowPayLaterEntry({
            memberId: member.id,
            planType: 'diario',
            debtAmount: defaultDailyPrice,
            grantDays: 1,
            note: 'Dejado pasar desde Clientes (Paga después)',
          })
        }
        onViewDetail={setSelectedMemberDetail}
        onRenew={setSelectedMemberRenew}
        onFreeze={setSelectedMemberFreeze}
        onRequestDelete={setMemberToDelete}
      />

      {/* Modals */}
      <MemberDetailModal
        isOpen={!!selectedMemberDetail}
        onClose={() => setSelectedMemberDetail(null)}
        member={selectedMemberDetail}
        onOpenRenew={m => {
          setSelectedMemberDetail(null);
          setSelectedMemberRenew(m);
        }}
      />

      <RenewModal
        isOpen={!!selectedMemberRenew}
        onClose={() => setSelectedMemberRenew(null)}
        member={selectedMemberRenew}
      />

      <FreezeMemberModal
        isOpen={!!selectedMemberFreeze}
        onClose={() => setSelectedMemberFreeze(null)}
        member={selectedMemberFreeze}
      />

      <WhatsAppRemindersModal
        isOpen={isWhatsAppRemindersOpen}
        onClose={() => setIsWhatsAppRemindersOpen(false)}
      />

      <SettleDebtModal
        isOpen={!!selectedMemberDebt}
        onClose={() => setSelectedMemberDebt(null)}
        member={selectedMemberDebt}
      />

      <AddMemberModal isOpen={isAddMemberOpen} onClose={() => setIsAddMemberOpen(false)} />

      {/* Delete Member Confirmation Modal (safe in Electron without window.confirm) */}
      {memberToDelete && (
        <Modal
          isOpen={!!memberToDelete}
          onClose={() => setMemberToDelete(null)}
          title="Eliminar Cliente"
          subtitle={memberToDelete.name}
          maxWidth="sm"
        >
          <div className="space-y-4">
            <p className="text-xs text-slate-300">
              ¿Seguro que deseas eliminar a <strong>{memberToDelete.name}</strong> de la base de datos de clientes?
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setMemberToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteMember(memberToDelete.id);
                  setMemberToDelete(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Sí, Eliminar</span>
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
