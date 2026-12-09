import React, { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ExerciseItem, Member, RoutineDay, WorkoutRoutine } from '../../types';
import { getTodayLocalStr } from '../../utils/formatters';
import { makeUniqueId } from '../../utils/idUtils';
import { Modal } from '../common/Modal';

interface RoutineBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: Member[];
  onSaveRoutine: (routine: WorkoutRoutine) => void;
  onValidationError: (title: string, msg: string) => void;
}

const DEFAULT_ROUTINE_DAYS: RoutineDay[] = [
  {
    dayName: 'Día 1: Pecho & Tríceps',
    exercises: [
      {
        name: 'Press de Banca Plano con Barra',
        muscleGroup: 'Pecho',
        sets: 4,
        reps: '8-10',
        suggestedWeightKg: '70',
        restSeconds: 90,
      },
      {
        name: 'Press Inclinado con Mancuernas',
        muscleGroup: 'Pecho',
        sets: 3,
        reps: '10-12',
        suggestedWeightKg: '22',
        restSeconds: 60,
      },
      {
        name: 'Fondos en Paralelas / Máquina',
        muscleGroup: 'Brazos',
        sets: 3,
        reps: '12',
        restSeconds: 60,
      },
    ],
  },
  {
    dayName: 'Día 2: Espalda & Bíceps',
    exercises: [
      {
        name: 'Jalón al Pecho en Polea',
        muscleGroup: 'Espalda',
        sets: 4,
        reps: '10-12',
        suggestedWeightKg: '55',
        restSeconds: 75,
      },
      {
        name: 'Remo con Mancuerna Unilateral',
        muscleGroup: 'Espalda',
        sets: 3,
        reps: '10',
        suggestedWeightKg: '26',
        restSeconds: 60,
      },
      {
        name: 'Curl de Bíceps con Barra Z',
        muscleGroup: 'Brazos',
        sets: 4,
        reps: '12',
        suggestedWeightKg: '25',
        restSeconds: 60,
      },
    ],
  },
];

export const RoutineBuilderModal: React.FC<RoutineBuilderModalProps> = ({
  isOpen,
  onClose,
  members,
  onSaveRoutine,
  onValidationError,
}) => {
  const [targetMemberId, setTargetMemberId] = useState(members[0]?.id || '');
  const [routineName, setRoutineName] = useState('');
  const [goal, setGoal] = useState<WorkoutRoutine['goal']>('Hipertrofia');
  const [coachName] = useState('Coach Alexander Pérez');
  const [days, setDays] = useState<RoutineDay[]>(DEFAULT_ROUTINE_DAYS);

  useEffect(() => {
    if (isOpen && !targetMemberId && members[0]) {
      setTargetMemberId(members[0].id);
    }
  }, [isOpen, members, targetMemberId]);

  const addDay = () => {
    setDays(prev => [
      ...prev,
      {
        dayName: `Día ${prev.length + 1}: Piernas & Abdomen`,
        exercises: [
          {
            name: 'Sentadilla Libre con Barra',
            muscleGroup: 'Piernas',
            sets: 4,
            reps: '8-10',
            suggestedWeightKg: '80',
            restSeconds: 120,
          },
        ],
      },
    ]);
  };

  const removeDay = (dayIndex: number) => {
    setDays(prev => prev.filter((_, idx) => idx !== dayIndex));
  };

  const addExercise = (dayIndex: number) => {
    setDays(prev =>
      prev.map((day, idx) =>
        idx === dayIndex
          ? {
              ...day,
              exercises: [
                ...day.exercises,
                {
                  name: 'Nuevo Ejercicio',
                  muscleGroup: 'Pecho',
                  sets: 3,
                  reps: '10-12',
                  suggestedWeightKg: '20',
                  restSeconds: 60,
                },
              ],
            }
          : day
      )
    );
  };

  const removeExercise = (dayIndex: number, exIndex: number) => {
    setDays(prev =>
      prev.map((day, idx) =>
        idx === dayIndex
          ? { ...day, exercises: day.exercises.filter((_, eIdx) => eIdx !== exIndex) }
          : day
      )
    );
  };

  const updateExercise = <K extends keyof ExerciseItem>(
    dayIndex: number,
    exIndex: number,
    field: K,
    value: ExerciseItem[K]
  ) => {
    setDays(prev =>
      prev.map((day, idx) =>
        idx === dayIndex
          ? {
              ...day,
              exercises: day.exercises.map((ex, eIdx) =>
                eIdx === exIndex ? { ...ex, [field]: value } : ex
              ),
            }
          : day
      )
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetMember = members.find(m => m.id === targetMemberId) || members[0];
    if (!targetMember) {
      onValidationError(
        'Sin Socio Seleccionado',
        'Primero debes inscribir al menos un socio en el módulo de Socios.'
      );
      return;
    }

    const newRoutine: WorkoutRoutine = {
      id: makeUniqueId('ROU'),
      memberId: targetMember.id,
      memberName: targetMember.name,
      name: routineName.trim() || `Plan Personalizado - ${goal}`,
      goal,
      assignedBy: coachName.trim(),
      assignedAt: getTodayLocalStr(),
      days,
    };

    onSaveRoutine(newRoutine);
    setRoutineName('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Creador & Asignador de Rutinas"
      subtitle="Construye un plan por días con series, repeticiones y cargas prescritas"
      maxWidth="4xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Asignar al Cliente *</label>
            <select
              value={targetMemberId}
              onChange={e => setTargetMemberId(e.target.value)}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            >
              {members.map(m => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.documentId || 'Sin cédula'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Nombre de la Rutina *</label>
            <input
              type="text"
              required
              placeholder="Ej. Hipertrofia Push/Pull/Legs"
              value={routineName}
              onChange={e => setRoutineName(e.target.value)}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Objetivo Deportivo</label>
            <select
              value={goal}
              onChange={e => setGoal(e.target.value as WorkoutRoutine['goal'])}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            >
              <option value="Hipertrofia">Hipertrofia Muscular</option>
              <option value="Pérdida de Grasa">Pérdida de Grasa & Quema</option>
              <option value="Fuerza">Fuerza Máxima</option>
              <option value="Resistencia">Resistencia & Acondicionamiento</option>
              <option value="Salud y Postura">Salud & Postura</option>
            </select>
          </div>
        </div>

        {/* Days Builder */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
              Estructura de Días y Ejercicios
            </span>
            <button
              type="button"
              onClick={addDay}
              className="px-3 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold hover:bg-emerald-500/25 transition-all flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Agregar Día</span>
            </button>
          </div>

          {days.map((day, dIdx) => (
            <div key={dIdx} className="p-4 bg-dark-950 border border-slate-800 rounded-2xl space-y-3">
              <div className="flex items-center justify-between gap-3">
                <input
                  type="text"
                  value={day.dayName}
                  onChange={e => {
                    const newName = e.target.value;
                    setDays(prev =>
                      prev.map((d, idx) => (idx === dIdx ? { ...d, dayName: newName } : d))
                    );
                  }}
                  className="bg-dark-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs font-bold text-white flex-1 max-w-sm"
                />

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => addExercise(dIdx)}
                    className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Ejercicio</span>
                  </button>
                  {days.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeDay(dIdx)}
                      className="text-slate-500 hover:text-rose-400 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                {day.exercises.map((ex, eIdx) => (
                  <div
                    key={eIdx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-dark-900/60 p-2.5 rounded-xl border border-slate-800 text-xs"
                  >
                    <div className="sm:col-span-4">
                      <input
                        type="text"
                        placeholder="Nombre del ejercicio"
                        value={ex.name}
                        onChange={e => updateExercise(dIdx, eIdx, 'name', e.target.value)}
                        className="w-full bg-dark-950 border border-slate-700 rounded-lg px-2 py-1 text-white text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <select
                        value={ex.muscleGroup}
                        onChange={e =>
                          updateExercise(
                            dIdx,
                            eIdx,
                            'muscleGroup',
                            e.target.value as ExerciseItem['muscleGroup']
                          )
                        }
                        className="w-full bg-dark-950 border border-slate-700 rounded-lg px-2 py-1 text-white text-[11px]"
                      >
                        <option value="Pecho">Pecho</option>
                        <option value="Espalda">Espalda</option>
                        <option value="Piernas">Piernas</option>
                        <option value="Hombros">Hombros</option>
                        <option value="Brazos">Brazos</option>
                        <option value="Core">Core</option>
                        <option value="Cardio">Cardio</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        placeholder="Sets x Reps (4x10)"
                        value={ex.reps}
                        onChange={e => updateExercise(dIdx, eIdx, 'reps', e.target.value)}
                        className="w-full bg-dark-950 border border-slate-700 rounded-lg px-2 py-1 text-white text-xs font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        placeholder="Peso (kg)"
                        value={ex.suggestedWeightKg || ''}
                        onChange={e => updateExercise(dIdx, eIdx, 'suggestedWeightKg', e.target.value)}
                        className="w-full bg-dark-950 border border-slate-700 rounded-lg px-2 py-1 text-white text-xs font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => removeExercise(dIdx, eIdx)}
                        className="text-slate-500 hover:text-rose-400 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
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
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-dark-950 font-bold text-xs shadow-neon-green"
          >
            Guardar y Asignar Rutina
          </button>
        </div>
      </form>
    </Modal>
  );
};
