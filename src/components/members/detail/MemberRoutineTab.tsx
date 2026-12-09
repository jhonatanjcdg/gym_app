import React from 'react';
import { Dumbbell } from 'lucide-react';
import { WorkoutRoutine } from '../../../types';
import { formatDate } from '../../../utils/formatters';

interface MemberRoutineTabProps {
  routine?: WorkoutRoutine;
}

export const MemberRoutineTab: React.FC<MemberRoutineTabProps> = ({ routine }) => {
  if (!routine) {
    return (
      <div className="p-8 rounded-2xl bg-dark-950 border border-slate-800 text-center space-y-3">
        <Dumbbell className="w-10 h-10 text-slate-600 mx-auto" />
        <h4 className="text-sm font-bold text-white">Sin rutina personalizada asignada</h4>
        <p className="text-xs text-slate-400 max-w-sm mx-auto">
          Este socio aún no tiene una rutina activa. Puedes asignarle un plan desde el módulo de "Gestor de Rutinas".
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-dark-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
            Objetivo: {routine.goal}
          </span>
          <h4 className="text-base font-extrabold text-white mt-0.5">{routine.name}</h4>
          <p className="text-xs text-slate-400 mt-1">
            Asignada por: <strong className="text-slate-200">{routine.assignedBy}</strong> ({formatDate(routine.assignedAt)})
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          {routine.days.length} Días de Entrenamiento
        </span>
      </div>

      <div className="space-y-4">
        {routine.days.map((day, idx) => (
          <div key={idx} className="bg-dark-950 rounded-2xl border border-slate-800 overflow-hidden">
            <div className="px-4 py-3 bg-dark-900 border-b border-slate-800 font-bold text-xs text-emerald-300 flex items-center justify-between">
              <span>{day.dayName}</span>
              <span className="text-[10px] text-slate-500 font-mono">{day.exercises.length} Ejercicios</span>
            </div>

            <div className="divide-y divide-slate-800/60">
              {day.exercises.map((ex, exIdx) => (
                <div
                  key={exIdx}
                  className="p-3.5 hover:bg-slate-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{ex.name}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-cyan-400 border border-slate-700">
                        {ex.muscleGroup}
                      </span>
                    </div>
                    {ex.notes && <p className="text-[11px] text-slate-400 mt-0.5">{ex.notes}</p>}
                  </div>

                  <div className="flex items-center gap-4 font-mono text-slate-300">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Series x Reps</span>
                      <span className="font-bold text-emerald-400">
                        {ex.sets} x {ex.reps}
                      </span>
                    </div>
                    {ex.suggestedWeightKg && (
                      <div>
                        <span className="text-[10px] text-slate-500 block">Peso Sugerido</span>
                        <span className="font-bold text-white">{ex.suggestedWeightKg} kg</span>
                      </div>
                    )}
                    {ex.restSeconds && (
                      <div>
                        <span className="text-[10px] text-slate-500 block">Descanso</span>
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
  );
};
