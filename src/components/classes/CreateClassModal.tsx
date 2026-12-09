import React, { useState, useEffect } from 'react';
import { GroupClass } from '../../types';
import { Modal } from '../common/Modal';
import { NumberInput } from '../common/NumberInput';

export const CLASS_DAYS_OF_WEEK = [
  { day: 1, label: 'Lunes' },
  { day: 2, label: 'Martes' },
  { day: 3, label: 'Miércoles' },
  { day: 4, label: 'Jueves' },
  { day: 5, label: 'Viernes' },
  { day: 6, label: 'Sábado' },
] as const;

const CATEGORY_COLORS: Record<GroupClass['category'], string> = {
  CrossFit: '#f97316',
  Spinning: '#06b6d4',
  Funcional: '#10b981',
  Yoga: '#a855f7',
  Boxeo: '#f43f5e',
  Pilates: '#eab308',
};

interface CreateClassModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultDay: number;
  onCreate: (data: Omit<GroupClass, 'id' | 'enrolledMemberIds'>) => void;
  onValidationError: (title: string, msg: string) => void;
}

export const CreateClassModal: React.FC<CreateClassModalProps> = ({
  isOpen,
  onClose,
  defaultDay,
  onCreate,
  onValidationError,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<GroupClass['category']>('Funcional');
  const [trainer, setTrainer] = useState('');
  const [day, setDay] = useState<number>(defaultDay);
  const [startTime, setStartTime] = useState('07:00');
  const [endTime, setEndTime] = useState('08:00');
  const [capacity, setCapacity] = useState<number>(20);
  const [room, setRoom] = useState('Salón Principal');

  useEffect(() => {
    if (isOpen) {
      setDay(defaultDay);
    }
  }, [isOpen, defaultDay]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || trainer.trim().length < 2) {
      onValidationError('Datos Incompletos', 'Ingresa el nombre de la clase y el nombre del entrenador.');
      return;
    }
    if (endTime <= startTime) {
      onValidationError('Horario Inválido', 'La hora de finalización debe ser posterior a la hora de inicio.');
      return;
    }
    if (capacity < 1) {
      onValidationError('Cupo Inválido', 'El cupo máximo debe ser de al menos 1 persona.');
      return;
    }

    const dayObj = CLASS_DAYS_OF_WEEK.find(d => d.day === day) || CLASS_DAYS_OF_WEEK[0];

    onCreate({
      name: name.trim(),
      category,
      trainer: trainer.trim(),
      dayOfWeek: day,
      dayName: dayObj.label,
      startTime,
      endTime,
      capacity,
      room: room.trim() || 'Salón Grupal',
      color: CATEGORY_COLORS[category] || '#10b981',
    });

    setName('');
    setTrainer('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="+ Programar Nueva Clase Grupal"
      subtitle="Añade una sesión a la agenda semanal del gimnasio"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Nombre de la Clase *</label>
            <input
              type="text"
              required
              placeholder="Ej. CrossFit WOD / Spinning"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Categoría</label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value as GroupClass['category'])}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            >
              <option value="Funcional">Funcional</option>
              <option value="CrossFit">CrossFit</option>
              <option value="Spinning">Spinning</option>
              <option value="Boxeo">Boxeo</option>
              <option value="Pilates">Pilates / Aeróbicos</option>
              <option value="Yoga">Yoga / Stretching</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Entrenador / Coach *</label>
            <input
              type="text"
              required
              placeholder="Ej. Coach Juliana Ríos"
              value={trainer}
              onChange={e => setTrainer(e.target.value)}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Día de la Semana</label>
            <select
              value={day}
              onChange={e => setDay(Number(e.target.value))}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            >
              {CLASS_DAYS_OF_WEEK.map(d => (
                <option key={d.day} value={d.day}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Hora Inicio</label>
            <input
              type="time"
              value={startTime}
              onChange={e => setStartTime(e.target.value)}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Hora Fin</label>
            <input
              type="time"
              value={endTime}
              onChange={e => setEndTime(e.target.value)}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Cupo Máximo</label>
            <NumberInput
              min={1}
              max={100}
              value={capacity}
              onValueChange={setCapacity}
              fallbackOnBlur={15}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Salón / Zona del Gimnasio</label>
          <input
            type="text"
            value={room}
            onChange={e => setRoom(e.target.value)}
            placeholder="Ej. Salón Multifuncional 1"
            className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
          />
        </div>

        <div className="pt-3 flex justify-end gap-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-400 text-dark-950 font-extrabold text-xs shadow-neon-cyan"
          >
            Guardar Clase
          </button>
        </div>
      </form>
    </Modal>
  );
};
