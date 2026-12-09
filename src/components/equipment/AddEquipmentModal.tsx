import React, { useState } from 'react';
import { Wrench, Calendar, Tag, ShieldCheck, FileText } from 'lucide-react';
import { Modal } from '../common/Modal';
import { useGym } from '../../context/GymContext';
import { GymEquipment } from '../../types';

interface AddEquipmentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AddEquipmentModal: React.FC<AddEquipmentModalProps> = ({ isOpen, onClose }) => {
  const { addEquipment, showToast } = useGym();

  const [name, setName] = useState('');
  const [category, setCategory] = useState<GymEquipment['category']>('Cardio');
  const [serialNumber, setSerialNumber] = useState('');
  const [status, setStatus] = useState<GymEquipment['status']>('Operativo');
  const [lastMaintenanceDate, setLastMaintenanceDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [nextMaintenanceDate, setNextMaintenanceDate] = useState(() => {
    const next = new Date();
    next.setDate(next.getDate() + 30);
    return next.toISOString().split('T')[0];
  });
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      showToast('error', 'Nombre Inválido', 'Ingresa un nombre válido para el equipo o máquina.');
      return;
    }
    if (nextMaintenanceDate < lastMaintenanceDate) {
      showToast('error', 'Fechas Inválidas', 'La próxima inspección no puede ser anterior a la última revisión.');
      return;
    }

    addEquipment({
      name: name.trim(),
      category,
      serialNumber: serialNumber.trim() || `EQ-${Math.floor(100 + Math.random() * 900)}`,
      status,
      lastMaintenanceDate,
      nextMaintenanceDate,
      notes: notes.trim() || undefined,
    });

    // Reset and close
    setName('');
    setSerialNumber('');
    setNotes('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Registrar Nuevo Equipo o Máquina"
      subtitle="Agrega una máquina al inventario y programa sus mantenimientos preventivos"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
            Nombre del Equipo / Máquina *
          </label>
          <div className="relative">
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Ej. Caminadora Curva Pro X8, Polea Alta, Prensa 45°..."
              className="w-full bg-dark-950 border border-slate-700 focus:border-orange-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
            />
            <Wrench className="w-4 h-4 text-slate-500 absolute right-3.5 top-3" />
          </div>
        </div>

        {/* Category & Status */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Categoría
            </label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value as GymEquipment['category'])}
              className="w-full bg-dark-950 border border-slate-700 focus:border-orange-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
            >
              <option value="Cardio">Cardio</option>
              <option value="Fuerza">Fuerza</option>
              <option value="Peso Libre">Peso Libre</option>
              <option value="Accesorios">Accesorios</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Estado Inicial
            </label>
            <select
              value={status}
              onChange={e => setStatus(e.target.value as GymEquipment['status'])}
              className="w-full bg-dark-950 border border-slate-700 focus:border-orange-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
            >
              <option value="Operativo">🟢 Operativo (100%)</option>
              <option value="En mantenimiento">🟡 En Mantenimiento</option>
              <option value="Fuera de servicio">🔴 Fuera de Servicio</option>
            </select>
          </div>
        </div>

        {/* Serial Number */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
            Código de Inventario o Serial (Opcional)
          </label>
          <div className="relative">
            <input
              type="text"
              value={serialNumber}
              onChange={e => setSerialNumber(e.target.value)}
              placeholder="Ej. CAR-009 o SN-981240"
              className="w-full bg-dark-950 border border-slate-700 focus:border-orange-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none"
            />
            <Tag className="w-4 h-4 text-slate-500 absolute right-3.5 top-3" />
          </div>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Última Revisión Técnica
            </label>
            <div className="relative">
              <input
                type="date"
                value={lastMaintenanceDate}
                onChange={e => setLastMaintenanceDate(e.target.value)}
                className="w-full bg-dark-950 border border-slate-700 focus:border-orange-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Próxima Inspección Programada
            </label>
            <div className="relative">
              <input
                type="date"
                value={nextMaintenanceDate}
                onChange={e => setNextMaintenanceDate(e.target.value)}
                className="w-full bg-dark-950 border border-slate-700 focus:border-orange-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
            Observaciones o Ficha Técnica
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Ej. Requiere lubricar guayas cada 15 días, garantía vigente hasta diciembre..."
            className="w-full bg-dark-950 border border-slate-700 focus:border-orange-500 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
          />
        </div>

        {/* Actions */}
        <div className="pt-2 flex justify-end gap-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-dark-950 font-bold text-xs shadow-neon-orange transition-all"
          >
            Guardar Equipo
          </button>
        </div>
      </form>
    </Modal>
  );
};
