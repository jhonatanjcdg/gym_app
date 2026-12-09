import React, { useState } from 'react';
import {
  Activity,
  Calendar,
  Clock,
  Dumbbell,
  Edit3,
  Heart,
  MessageCircle,
  Scale,
  Ticket,
} from 'lucide-react';
import { useGym } from '../../context/GymContext';
import { Member } from '../../types';
import { formatDate, generateWhatsAppRenewalLink } from '../../utils/formatters';
import { Modal } from '../common/Modal';
import { MemberEditForm } from './detail/MemberEditForm';
import { MemberAnthropometryTab } from './detail/MemberAnthropometryTab';
import { MemberRoutineTab } from './detail/MemberRoutineTab';
import { MemberHistoryTab } from './detail/MemberHistoryTab';

interface MemberDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  member: Member | null;
  onOpenRenew: (member: Member) => void;
}

export const MemberDetailModal: React.FC<MemberDetailModalProps> = ({
  isOpen,
  onClose,
  member: propMember,
  onOpenRenew,
}) => {
  const {
    members,
    updateMember,
    anthropometry,
    addAnthropometry,
    routines,
    checkIns,
    transactions,
    gymProfile,
  } = useGym();
  const [activeTab, setActiveTab] = useState<'antropometria' | 'rutina' | 'historial'>('antropometria');
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  const member = propMember ? members.find(m => m.id === propMember.id) || propMember : null;
  if (!member) return null;

  const memberAntro = anthropometry
    .filter(a => a.memberId === member.id)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const memberRoutine = routines.find(r => r.memberId === member.id);
  const memberCheckIns = checkIns.filter(
    c => c.memberId === member.id || (member.documentId && c.documentId === member.documentId)
  );
  const memberTrx = transactions.filter(
    t => t.memberId === member.id || t.memberName === member.name
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Ficha del Cliente"
      subtitle={`${member.name} • ${member.documentId ? `C.C. ${member.documentId}` : 'Sin cédula'}`}
      maxWidth="4xl"
    >
      <div className="space-y-6">
        {/* Profile Card Header */}
        <div className="p-5 rounded-2xl bg-gradient-to-r from-dark-950 via-dark-900 to-dark-850 border border-slate-800 flex flex-col sm:flex-row items-center sm:items-start gap-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border-2 border-emerald-500/40 flex items-center justify-center text-xl font-black text-emerald-400 shadow-neon-green shrink-0">
            {member.name
              .split(' ')
              .map(n => n[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()}
          </div>

          <div className="flex-1 text-center sm:text-left min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h3 className="text-xl font-black text-white">{member.name}</h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold border capitalize ${
                  member.status === 'activo'
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : member.status === 'por_vencer'
                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                    : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                }`}
              >
                {member.status.replace('_', ' ')}
              </span>
            </div>

            <div className="mt-1 flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-xs text-slate-400 font-mono">
              <span>ID: {member.id}</span>
              <span>•</span>
              <span>Cédula: {member.documentId || 'Sin cédula'}</span>
              <span>•</span>
              <span>Tel: {member.phone || 'Sin teléfono'}</span>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-dark-950 border border-slate-800 text-xs text-slate-300 flex items-center gap-1.5 font-medium">
                <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                Plan: <strong className="text-white capitalize">{member.planType}</strong>
              </span>

              {member.planType === 'tiquetera' && (
                <span className="px-2.5 py-1 rounded-lg bg-dark-950 border border-cyan-500/30 text-xs text-cyan-300 flex items-center gap-1.5 font-medium">
                  <Ticket className="w-3.5 h-3.5 text-cyan-400" />
                  Saldo:{' '}
                  <strong className="text-white">
                    {member.remainingCredits ?? 0} de {member.totalCredits ?? 0}
                  </strong>
                </span>
              )}

              <span className="px-2.5 py-1 rounded-lg bg-dark-950 border border-slate-800 text-xs text-slate-300 flex items-center gap-1.5 font-medium">
                <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                Inicio: <strong className="text-white">{formatDate(member.startDate)}</strong>
              </span>

              <span className="px-2.5 py-1 rounded-lg bg-dark-950 border border-slate-800 text-xs text-slate-300 flex items-center gap-1.5 font-medium">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                Vence: <strong className="text-white">{formatDate(member.endDate)}</strong>
              </span>

              {member.emergencyContact && (
                <span className="px-2.5 py-1 rounded-lg bg-dark-950 border border-slate-800 text-xs text-slate-400 flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-rose-400" />
                  Contacto: {member.emergencyContact.name} ({member.emergencyContact.phone})
                </span>
              )}
            </div>
          </div>

          <div className="flex sm:flex-col gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenRenew(member)}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-dark-950 font-bold text-xs shadow-neon-green hover:brightness-110 active:scale-95 transition-all"
            >
              ⚡ Renovar Plan
            </button>
            <button
              type="button"
              onClick={() => setIsEditingProfile(true)}
              className="px-3.5 py-2 rounded-xl bg-dark-950 border border-slate-700 text-slate-200 hover:border-cyan-500/50 hover:text-cyan-400 font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
              <span>Editar Datos</span>
            </button>
            <a
              href={generateWhatsAppRenewalLink(member, gymProfile.name || 'TITAN GYM')}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-dark-950 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/15 font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Inline Edit Member Form */}
        {isEditingProfile && (
          <MemberEditForm
            member={member}
            existingMembers={members}
            onSave={updates => {
              updateMember(member.id, updates);
              setIsEditingProfile(false);
            }}
            onCancel={() => setIsEditingProfile(false)}
          />
        )}

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-800 gap-2">
          {[
            { id: 'antropometria', label: 'Peso y Medidas', icon: <Scale className="w-4 h-4" /> },
            { id: 'rutina', label: 'Rutina Asignada', icon: <Dumbbell className="w-4 h-4" /> },
            { id: 'historial', label: 'Asistencias y Pagos', icon: <Activity className="w-4 h-4" /> },
          ].map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={`flex items-center gap-2 py-3 px-4 text-xs font-bold border-b-2 transition-all ${
                activeTab === t.id
                  ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {activeTab === 'antropometria' && (
          <MemberAnthropometryTab
            memberId={member.id}
            records={memberAntro}
            onAddMeasurement={addAnthropometry}
          />
        )}

        {activeTab === 'rutina' && <MemberRoutineTab routine={memberRoutine} />}

        {activeTab === 'historial' && (
          <MemberHistoryTab checkIns={memberCheckIns} transactions={memberTrx} />
        )}
      </div>
    </Modal>
  );
};
