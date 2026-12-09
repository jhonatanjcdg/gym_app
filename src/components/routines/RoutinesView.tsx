import React, { useState } from 'react';
import { Dumbbell, Plus, Printer, Trash2, User } from 'lucide-react';
import { useGym } from '../../context/GymContext';
import { WorkoutRoutine } from '../../types';
import { formatDate } from '../../utils/formatters';
import { ConfirmModal } from '../common/ConfirmModal';
import { RoutineBuilderModal } from './RoutineBuilderModal';

export const RoutinesView: React.FC = () => {
  const { routines, members, saveRoutine, deleteRoutine, showToast } = useGym();
  const [selectedRoutine, setSelectedRoutine] = useState<WorkoutRoutine | null>(routines[0] || null);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [routineToDelete, setRoutineToDelete] = useState<WorkoutRoutine | null>(null);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-dark-900 border border-slate-800 p-5 rounded-2xl shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-neon-green">
            <Dumbbell className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-white tracking-tight">Rutinas de Entrenamiento</h2>
              <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                {routines.length} asignadas
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Prescripción deportiva personalizada: series, repeticiones, cargas y tiempos de descanso.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsBuilderOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-dark-950 font-bold text-xs shadow-neon-green hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>+ Crear & Asignar Rutina</span>
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
            Planes de Entrenamiento
          </h3>

          <div className="space-y-2">
            {routines.map(routine => {
              const isSelected = selectedRoutine?.id === routine.id;
              return (
                <div
                  key={routine.id}
                  onClick={() => setSelectedRoutine(routine)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-emerald-500/10 border-emerald-500/50 shadow-neon-green'
                      : 'bg-dark-900 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                      {routine.goal}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {routine.days.length} días
                    </span>
                  </div>

                  <h4 className="text-xs font-black text-white">{routine.name}</h4>
                  <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                    <User className="w-3 h-3 text-slate-500" />
                    <span>
                      Socio: <strong className="text-slate-200">{routine.memberName || 'Asignado'}</strong>
                    </span>
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8">
          {selectedRoutine ? (
            <div className="bg-dark-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      {selectedRoutine.goal}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      Asignado: {formatDate(selectedRoutine.assignedAt)}
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-white mt-1">{selectedRoutine.name}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Entrenador: <strong className="text-slate-200">{selectedRoutine.assignedBy}</strong> • Socio:{' '}
                    <strong className="text-emerald-400">{selectedRoutine.memberName}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-2 rounded-xl bg-dark-950 border border-slate-700 text-slate-300 hover:text-white text-xs font-bold transition-all flex items-center gap-2"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimir Rutina</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoutineToDelete(selectedRoutine)}
                    className="p-2 rounded-xl bg-dark-950 border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/30 transition-all"
                    title="Eliminar rutina"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-5">
                {selectedRoutine.days.map((day, dIdx) => (
                  <div key={dIdx} className="bg-dark-950 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
                    <div className="bg-dark-850 px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                      <h4 className="text-xs font-black text-emerald-400 tracking-wide uppercase">
                        {day.dayName}
                      </h4>
                      <span className="text-[10px] font-mono text-slate-400">
                        {day.exercises.length} Ejercicios
                      </span>
                    </div>

                    <div className="divide-y divide-slate-800/60">
                      {day.exercises.map((ex, eIdx) => (
                        <div
                          key={eIdx}
                          className="p-4 hover:bg-slate-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-white">{ex.name}</span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-cyan-400 border border-slate-700">
                                {ex.muscleGroup}
                              </span>
                            </div>
                            {ex.notes && <p className="text-xs text-slate-400 mt-1 italic">{ex.notes}</p>}
                          </div>

                          <div className="flex items-center gap-5 text-xs font-mono">
                            <div className="text-center">
                              <span className="text-[10px] text-slate-500 block uppercase">Series x Reps</span>
                              <span className="font-extrabold text-emerald-400 text-sm">
                                {ex.sets} x {ex.reps}
                              </span>
                            </div>
                            {ex.suggestedWeightKg && (
                              <div className="text-center">
                                <span className="text-[10px] text-slate-500 block uppercase">Peso</span>
                                <span className="font-bold text-white">{ex.suggestedWeightKg} kg</span>
                              </div>
                            )}
                            {ex.restSeconds && (
                              <div className="text-center">
                                <span className="text-[10px] text-slate-500 block uppercase">Pausa</span>
                                <span className="text-slate-400">{ex.restSeconds}s</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-500 text-xs bg-dark-900 border border-slate-800 rounded-2xl">
              Selecciona una rutina para visualizar sus detalles.
            </div>
          )}
        </div>
      </div>

      <RoutineBuilderModal
        isOpen={isBuilderOpen}
        onClose={() => setIsBuilderOpen(false)}
        members={members}
        onValidationError={(title, msg) => showToast('error', title, msg)}
        onSaveRoutine={newRoutine => {
          saveRoutine(newRoutine);
          setSelectedRoutine(newRoutine);
        }}
      />

      <ConfirmModal
        isOpen={!!routineToDelete}
        onClose={() => setRoutineToDelete(null)}
        title="Eliminar Rutina"
        subtitle={routineToDelete?.name}
        message={
          <>
            ¿Seguro que deseas eliminar la rutina <strong>{routineToDelete?.name}</strong>?
          </>
        }
        confirmLabel="Sí, Eliminar"
        onConfirm={() => {
          if (!routineToDelete) return;
          const remaining = routines.filter(r => r.id !== routineToDelete.id);
          deleteRoutine(routineToDelete.id);
          setSelectedRoutine(remaining[0] || null);
        }}
      />
    </div>
  );
};
