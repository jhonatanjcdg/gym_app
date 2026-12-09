import React, { useState } from 'react';
import { MessageCircle, Search, Filter, Calendar, CheckCircle2, Send, ExternalLink } from 'lucide-react';
import { Modal } from '../common/Modal';
import { useGym } from '../../context/GymContext';
import { Member } from '../../types';
import { getDaysRemaining, formatDate, matchesSearch } from '../../utils/formatters';

interface WhatsAppRemindersModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WhatsAppRemindersModal: React.FC<WhatsAppRemindersModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { members, gymProfile } = useGym();
  const [filterType, setFilterType] = useState<'all' | 'por_vencer' | 'vencido'>('all');
  const [search, setSearch] = useState('');

  // Filter members that need renewal reminders
  const reminderMembers = members.filter(m => {
    if (m.status !== 'por_vencer' && m.status !== 'vencido') return false;
    if (filterType !== 'all' && m.status !== filterType) return false;
    if (search.trim()) {
      return (
        matchesSearch(m.name, search) ||
        matchesSearch(m.documentId, search) ||
        matchesSearch(m.phone, search)
      );
    }
    return true;
  });

  const generateMessage = (member: Member) => {
    const days = getDaysRemaining(member.endDate);
    const gymName = gymProfile.name || 'TITAN PULSE GYM';

    if (member.status === 'vencido' || days < 0) {
      return `¡Hola ${member.name}! 👋 Te saludamos desde ${gymName}. Notamos que tu membresía venció el ${formatDate(member.endDate)}. ¡No pierdas tu ritmo y tus resultados! Escríbenos o visítanos en recepción para renovar tu plan hoy mismo. 💪🔥`;
    }

    return `¡Hola ${member.name}! 👋 Te saludamos desde ${gymName}. Te recordamos que tu membresía vence el próximo ${formatDate(member.endDate)} (en ${days} días). Puedes renovar con anticipación en recepción o por transferencia para seguir entrenando sin interrupciones. ¡Te esperamos! 🏋️‍♂️`;
  };

  const handleOpenWhatsApp = (member: Member) => {
    const rawPhone = member.phone.replace(/[^0-9]/g, '');
    const phoneWithCountry = rawPhone.startsWith('57') ? rawPhone : `57${rawPhone}`;
    const text = encodeURIComponent(generateMessage(member));
    const url = `https://wa.me/${phoneWithCountry}?text=${text}`;
    window.open(url, '_blank');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Centro de Recordatorios de Cobro por WhatsApp"
      subtitle="Envía mensajes cordiales y directos de renovación a socios próximos a vencer o vencidos"
      maxWidth="3xl"
    >
      <div className="space-y-4">
        {/* Filters bar */}
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar socio por nombre, cédula o teléfono..."
              className="w-full bg-dark-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={filterType}
              onChange={e => setFilterType(e.target.value as any)}
              className="bg-dark-950 border border-slate-800 text-xs text-slate-300 rounded-xl px-3 py-2 focus:outline-none w-full sm:w-auto"
            >
              <option value="all">Todos ({reminderMembers.length})</option>
              <option value="por_vencer">Solo Por Vencer</option>
              <option value="vencido">Solo Vencidos</option>
            </select>
          </div>
        </div>

        {/* Member cards list */}
        <div className="max-h-96 overflow-y-auto space-y-2.5 pr-1">
          {reminderMembers.length > 0 ? (
            reminderMembers.map(member => {
              const days = getDaysRemaining(member.endDate);
              const isExpired = member.status === 'vencido';

              return (
                <div
                  key={member.id}
                  className="p-3.5 rounded-2xl bg-dark-900 border border-slate-800 hover:border-slate-700 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white truncate">{member.name}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          isExpired
                            ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                            : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                        }`}
                      >
                        {isExpired ? 'Vencido' : `Vence en ${days} días`}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono">
                      <span>{member.documentId ? `C.C: ${member.documentId}` : 'Sin cédula'}</span>
                      <span>•</span>
                      <span>Tel: {member.phone || 'Sin teléfono'}</span>
                      <span>•</span>
                      <span>Vence: {formatDate(member.endDate)}</span>
                    </div>

                    <p className="text-[11px] text-slate-400 italic line-clamp-1 pt-0.5">
                      "{generateMessage(member)}"
                    </p>
                  </div>

                  <button
                    onClick={() => handleOpenWhatsApp(member)}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-dark-950 font-bold text-xs shadow-neon-green transition-all flex items-center justify-center gap-1.5 shrink-0 active:scale-95"
                  >
                    <MessageCircle className="w-4 h-4 fill-dark-950" />
                    <span>Enviar WhatsApp</span>
                    <ExternalLink className="w-3 h-3 ml-0.5" />
                  </button>
                </div>
              );
            })
          ) : (
            <div className="py-12 text-center text-slate-500 text-xs">
              🎉 ¡Excelente! No hay socios pendientes de recordatorio con los filtros seleccionados.
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
