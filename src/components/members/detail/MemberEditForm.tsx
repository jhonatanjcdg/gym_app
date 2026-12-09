import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Member, PlanType } from '../../../types';
import { normalizeText } from '../../../utils/formatters';
import { NumberInput } from '../../common/NumberInput';

interface MemberEditFormProps {
  member: Member;
  existingMembers?: Member[];
  onSave: (updates: Partial<Member>) => void;
  onCancel: () => void;
}

export const MemberEditForm: React.FC<MemberEditFormProps> = ({
  member,
  existingMembers = [],
  onSave,
  onCancel,
}) => {
  const [editName, setEditName] = useState(member.name);
  const [editDoc, setEditDoc] = useState(member.documentId || '');
  const [editPhone, setEditPhone] = useState(member.phone || '');
  const [editEmail, setEditEmail] = useState(member.email || '');
  const [editBirthDate, setEditBirthDate] = useState(member.birthDate || '');
  const [editNotes, setEditNotes] = useState(member.notes || '');
  const [editPlanType, setEditPlanType] = useState<PlanType>(member.planType);
  const [editStartDate, setEditStartDate] = useState(member.startDate);
  const [editEndDate, setEditEndDate] = useState(member.endDate);
  const [editTotalCredits, setEditTotalCredits] = useState<number>(member.totalCredits ?? 12);
  const [editRemainingCredits, setEditRemainingCredits] = useState<number>(
    member.remainingCredits ?? 0
  );
  const [editError, setEditError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEditError(null);
    const cleanName = editName.trim();
    if (cleanName.length < 2) {
      setEditError('El nombre debe tener al menos 2 letras.');
      return;
    }
    const normalized = normalizeText(cleanName).replace(/\s+/g, ' ');
    const duplicate = existingMembers.find(
      m => m.id !== member.id && normalizeText(m.name).replace(/\s+/g, ' ') === normalized
    );
    if (duplicate) {
      setEditError(`Ya existe otro cliente registrado con el nombre "${duplicate.name}".`);
      return;
    }
    onSave({
      name: cleanName,
      documentId: editDoc.trim(),
      phone: editPhone.trim(),
      email: editEmail.trim(),
      birthDate: editBirthDate || undefined,
      notes: editNotes.trim() || undefined,
      planType: editPlanType,
      startDate: editStartDate || member.startDate,
      endDate: editEndDate || member.endDate,
      totalCredits: editPlanType === 'tiquetera' ? Math.max(1, editTotalCredits) : undefined,
      remainingCredits: editPlanType === 'tiquetera' ? Math.max(0, editRemainingCredits) : undefined,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-4 rounded-2xl bg-dark-950 border border-cyan-500/40 space-y-3 animate-in fade-in duration-200"
    >
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
          Editar Datos, Fechas y Entradas del Cliente
        </span>
      </div>

      {editError && (
        <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-bold text-rose-300">
          ⚠️ {editError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">Nombre Completo *</label>
          <input
            type="text"
            required
            value={editName}
            onChange={e => setEditName(e.target.value)}
            className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">Cédula (Opcional)</label>
          <input
            type="text"
            value={editDoc}
            onChange={e => setEditDoc(e.target.value)}
            placeholder="Sin cédula"
            className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white font-mono"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">Teléfono / WhatsApp</label>
          <input
            type="text"
            value={editPhone}
            onChange={e => setEditPhone(e.target.value)}
            placeholder="Opcional"
            className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">Correo Electrónico</label>
          <input
            type="email"
            value={editEmail}
            onChange={e => setEditEmail(e.target.value)}
            className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">Cumpleaños 🎂</label>
          <input
            type="date"
            value={editBirthDate}
            onChange={e => setEditBirthDate(e.target.value)}
            className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">Notas / Observaciones</label>
          <input
            type="text"
            value={editNotes}
            onChange={e => setEditNotes(e.target.value)}
            placeholder="Observaciones..."
            className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-emerald-400 mb-1">Tipo de Plan</label>
          <select
            value={editPlanType}
            onChange={e => setEditPlanType(e.target.value as PlanType)}
            className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white"
          >
            <option value="tiquetera">Tiquetera (Entradas)</option>
            <option value="diario">Pase por Día</option>
            <option value="mensualidad">Mensualidad</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Fecha de Inicio</label>
          <input
            type="date"
            value={editStartDate}
            onChange={e => setEditStartDate(e.target.value)}
            className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-white"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-emerald-400 mb-1">Fecha Límite / Vencimiento</label>
          <input
            type="date"
            value={editEndDate}
            onChange={e => setEditEndDate(e.target.value)}
            className="w-full bg-dark-900 border border-emerald-500/40 rounded-xl px-3 py-1.5 text-xs font-bold text-white"
          />
        </div>
        {editPlanType === 'tiquetera' && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-cyan-400 mb-1">Entradas Disp.</label>
              <NumberInput
                min={0}
                fallbackOnBlur={0}
                value={editRemainingCredits}
                onValueChange={setEditRemainingCredits}
                className="w-full bg-dark-900 border border-cyan-500/40 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Total Paquete</label>
              <NumberInput
                min={1}
                fallbackOnBlur={1}
                value={editTotalCredits}
                onValueChange={setEditTotalCredits}
                className="w-full bg-dark-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white"
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 rounded-xl text-xs text-slate-400 hover:text-white"
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="px-4 py-1.5 rounded-xl bg-cyan-500 text-dark-950 font-bold text-xs flex items-center gap-1.5"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Guardar Cambios</span>
        </button>
      </div>
    </form>
  );
};
