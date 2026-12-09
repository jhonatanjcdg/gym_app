import React, { useState } from 'react';
import { Plus, TrendingDown, TrendingUp } from 'lucide-react';
import { AnthropometryRecord } from '../../../types';
import { calculateBMI, formatDate, getTodayLocalStr } from '../../../utils/formatters';
import { NumberInput } from '../../common/NumberInput';

interface MemberAnthropometryTabProps {
  memberId: string;
  records: AnthropometryRecord[];
  onAddMeasurement: (data: Omit<AnthropometryRecord, 'id' | 'bmi' | 'bmiCategory'>) => void;
}

export const MemberAnthropometryTab: React.FC<MemberAnthropometryTabProps> = ({
  memberId,
  records,
  onAddMeasurement,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [newWeight, setNewWeight] = useState<number>(75);
  const [newHeight, setNewHeight] = useState<number>(175);
  const [newBodyFat, setNewBodyFat] = useState<number>(18);
  const [newMuscle, setNewMuscle] = useState<number>(36);
  const [newWaist, setNewWaist] = useState<number>(82);
  const [newChest, setNewChest] = useState<number>(100);
  const [newHips, setNewHips] = useState<number>(98);
  const [newArm, setNewArm] = useState<number>(35);
  const [newThigh, setNewThigh] = useState<number>(56);
  const [newNotes, setNewNotes] = useState<string>('');

  const latest = records[records.length - 1];
  const liveBmi = calculateBMI(newWeight, newHeight);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onAddMeasurement({
      memberId,
      date: getTodayLocalStr(),
      weightKg: newWeight,
      heightCm: newHeight,
      bodyFatPct: newBodyFat,
      muscleMassKg: newMuscle,
      waistCm: newWaist,
      chestCm: newChest,
      hipsCm: newHips,
      armCm: newArm,
      thighCm: newThigh,
      notes: newNotes,
    });
    setShowForm(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold text-white tracking-wide">
            Evolución Física & Composición Corporal
          </h4>
          <p className="text-xs text-slate-400">
            Histórico de peso, grasa corporal, masa muscular y medidas corporales
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold hover:bg-emerald-500/25 transition-all flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{showForm ? 'Cancelar' : '+ Nueva Medición'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="p-5 rounded-2xl bg-dark-950 border border-emerald-500/40 space-y-4 animate-in fade-in duration-200 shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
              Registrar Control Antropométrico
            </span>
            <div className="text-xs font-mono text-slate-300">
              IMC Calculado: <span className="font-bold text-white">{liveBmi.bmi}</span> ({liveBmi.category})
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Peso (kg) *</label>
              <NumberInput
                min={0}
                allowDecimal
                required
                value={newWeight}
                onValueChange={setNewWeight}
                fallbackOnBlur={0}
                className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Estatura (cm) *</label>
              <NumberInput
                min={0}
                allowDecimal
                required
                value={newHeight}
                onValueChange={setNewHeight}
                fallbackOnBlur={0}
                className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">% Grasa</label>
              <NumberInput
                min={0}
                allowDecimal
                value={newBodyFat}
                onValueChange={setNewBodyFat}
                fallbackOnBlur={0}
                className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Masa Muscular (kg)</label>
              <NumberInput
                min={0}
                allowDecimal
                value={newMuscle}
                onValueChange={setNewMuscle}
                fallbackOnBlur={0}
                className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 pt-2">
            {[
              { label: 'Cintura (cm)', value: newWaist, setter: setNewWaist },
              { label: 'Pecho (cm)', value: newChest, setter: setNewChest },
              { label: 'Cadera (cm)', value: newHips, setter: setNewHips },
              { label: 'Brazo (cm)', value: newArm, setter: setNewArm },
              { label: 'Muslo (cm)', value: newThigh, setter: setNewThigh },
            ].map(field => (
              <div key={field.label}>
                <label className="block text-[10px] text-slate-400 mb-1">{field.label}</label>
                <NumberInput
                  min={0}
                  allowDecimal
                  value={field.value}
                  onValueChange={field.setter}
                  fallbackOnBlur={0}
                  className="w-full bg-dark-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              Notas / Observaciones del Evaluador
            </label>
            <input
              type="text"
              placeholder="Ej. Reducción notable en porcentaje graso."
              value={newNotes}
              onChange={e => setNewNotes(e.target.value)}
              className="w-full bg-dark-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-xl bg-emerald-500 text-dark-950 font-bold text-xs shadow-neon-green"
            >
              Guardar Ficha
            </button>
          </div>
        </form>
      )}

      {/* Latest KPI Highlights */}
      {latest ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-dark-950 border border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Peso Actual</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-black text-white">{latest.weightKg}</span>
              <span className="text-xs text-slate-400 font-bold">kg</span>
            </div>
            <span className="text-[10px] text-emerald-400 flex items-center gap-0.5 mt-0.5">
              <TrendingDown className="w-3 h-3" /> Progreso positivo
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-dark-950 border border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">% Grasa Corporal</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-black text-cyan-400">{latest.bodyFatPct}%</span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium">Bajo control</span>
          </div>

          <div className="p-3.5 rounded-xl bg-dark-950 border border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Masa Muscular</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-black text-emerald-400">{latest.muscleMassKg}</span>
              <span className="text-xs text-slate-400 font-bold">kg</span>
            </div>
            <span className="text-[10px] text-emerald-400 flex items-center gap-0.5 mt-0.5">
              <TrendingUp className="w-3 h-3" /> Hipertrofia
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-dark-950 border border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Índice IMC</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-black text-white">{latest.bmi}</span>
            </div>
            <span className="text-[10px] text-emerald-300 font-semibold">{latest.bmiCategory}</span>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-dark-950 border border-slate-800 text-center text-xs text-slate-400">
          No hay mediciones antropométricas previas registradas para este socio.
        </div>
      )}

      {/* Measurements Table History */}
      {records.length > 0 && (
        <div className="bg-dark-950 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 text-xs font-bold text-white">
            Histórico de Mediciones Antropométricas
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-dark-900/60 text-slate-400 text-[10px] uppercase font-mono">
                <tr>
                  <th className="py-2.5 px-3">Fecha</th>
                  <th className="py-2.5 px-3">Peso</th>
                  <th className="py-2.5 px-3">% Grasa</th>
                  <th className="py-2.5 px-3">Músculo</th>
                  <th className="py-2.5 px-3">Cintura</th>
                  <th className="py-2.5 px-3">Pecho</th>
                  <th className="py-2.5 px-3">Brazo</th>
                  <th className="py-2.5 px-3">IMC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {records.map(rec => (
                  <tr key={rec.id} className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-3 font-sans text-white font-medium">{formatDate(rec.date)}</td>
                    <td className="py-2.5 px-3 font-bold text-white">{rec.weightKg} kg</td>
                    <td className="py-2.5 px-3 text-cyan-400">{rec.bodyFatPct}%</td>
                    <td className="py-2.5 px-3 text-emerald-400">{rec.muscleMassKg} kg</td>
                    <td className="py-2.5 px-3 text-slate-300">{rec.waistCm} cm</td>
                    <td className="py-2.5 px-3 text-slate-300">{rec.chestCm} cm</td>
                    <td className="py-2.5 px-3 text-slate-300">{rec.armCm} cm</td>
                    <td className="py-2.5 px-3">
                      <span className="font-bold text-white">{rec.bmi}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
