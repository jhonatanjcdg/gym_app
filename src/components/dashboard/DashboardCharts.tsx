import React from 'react';
import { BarChart3, PieChart, TrendingUp } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

interface MonthlyFlowItem {
  month: string;
  income: number;
  expense: number;
}

interface PeakHourItem {
  hour: string;
  count: number;
  isPeak: boolean;
}

interface DashboardChartsProps {
  monthlyData: MonthlyFlowItem[];
  pctMensualidad: number;
  pctTiquetera: number;
  pctDiario: number;
  mensualidadesCount: number;
  tiqueterasCount: number;
  diariosCount: number;
  peakHours: PeakHourItem[];
}

export const DashboardCharts: React.FC<DashboardChartsProps> = ({
  monthlyData,
  pctMensualidad,
  pctTiquetera,
  pctDiario,
  mensualidadesCount,
  tiqueterasCount,
  diariosCount,
  peakHours,
}) => {
  const maxPeakCount = Math.max(...peakHours.map(p => p.count), 1);

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Income vs Expenses */}
        <div className="lg:col-span-7 bg-dark-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide">
                  Flujo Financiero Trimestral
                </h3>
                <p className="text-[11px] text-slate-400">Comparativa Ingresos vs Gastos Operativos</p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-semibold">
              <div className="flex items-center gap-1.5 text-emerald-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span>
                <span>Ingresos</span>
              </div>
              <div className="flex items-center gap-1.5 text-rose-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500"></span>
                <span>Gastos</span>
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-2">
            {monthlyData.map(item => {
              const maxVal = Math.max(3000000, item.income, item.expense);
              const incomePct = Math.min(100, Math.round((item.income / maxVal) * 100));
              const expensePct = Math.min(100, Math.round((item.expense / maxVal) * 100));

              return (
                <div
                  key={item.month}
                  className="space-y-1.5 bg-dark-950/60 p-3 rounded-xl border border-slate-800/60"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-200">{item.month}</span>
                    <span className="font-mono text-emerald-400 font-bold">
                      Neto: {formatCurrency(item.income - item.expense)}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Ingresos: {formatCurrency(item.income)}</span>
                      <span>{incomePct}%</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-dark-900 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 shadow-neon-green transition-all duration-500"
                        style={{ width: `${incomePct}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Gastos: {formatCurrency(item.expense)}</span>
                      <span>{expensePct}%</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-dark-900 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-rose-500 to-pink-500 transition-all duration-500"
                        style={{ width: `${expensePct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Plan Distribution */}
        <div className="lg:col-span-5 bg-dark-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <PieChart className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide">Distribución de Modelos</h3>
              <p className="text-[11px] text-slate-400">Porcentaje de socios según su plan</p>
            </div>
          </div>

          <div className="py-4 flex flex-col items-center justify-center">
            <div className="w-full h-5 rounded-full bg-dark-950 overflow-hidden flex border border-slate-800 shadow-inner">
              <div
                style={{ width: `${pctMensualidad}%` }}
                className="h-full bg-emerald-500 shadow-neon-green transition-all"
                title={`Mensualidad: ${pctMensualidad}%`}
              />
              <div
                style={{ width: `${pctTiquetera}%` }}
                className="h-full bg-cyan-400 shadow-neon-cyan transition-all"
                title={`Tiquetera: ${pctTiquetera}%`}
              />
              <div
                style={{ width: `${pctDiario}%` }}
                className="h-full bg-orange-500 shadow-neon-orange transition-all"
                title={`Pase Diario: ${pctDiario}%`}
              />
            </div>

            <div className="w-full grid grid-cols-3 gap-2 mt-5">
              <div className="p-3 rounded-xl bg-dark-950 border border-emerald-500/30 text-center">
                <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block mb-1" />
                <div className="text-xs font-bold text-slate-200">Mensualidad</div>
                <div className="text-lg font-black text-emerald-400">{pctMensualidad}%</div>
                <div className="text-[10px] text-slate-500">{mensualidadesCount} socios</div>
              </div>

              <div className="p-3 rounded-xl bg-dark-950 border border-cyan-500/30 text-center">
                <span className="w-2 h-2 rounded-full bg-cyan-400 inline-block mb-1" />
                <div className="text-xs font-bold text-slate-200">Tiquetera</div>
                <div className="text-lg font-black text-cyan-400">{pctTiquetera}%</div>
                <div className="text-[10px] text-slate-500">{tiqueterasCount} socios</div>
              </div>

              <div className="p-3 rounded-xl bg-dark-950 border border-orange-500/30 text-center">
                <span className="w-2 h-2 rounded-full bg-orange-400 inline-block mb-1" />
                <div className="text-xs font-bold text-slate-200">Pase por Día</div>
                <div className="text-lg font-black text-orange-400">{pctDiario}%</div>
                <div className="text-[10px] text-slate-500">{diariosCount} pases</div>
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
            <span className="text-[11px] text-emerald-300 font-semibold">
              💡 La retención de suscripciones mensuales creció un +12% este trimestre.
            </span>
          </div>
        </div>
      </div>

      {/* Peak Attendance Hours Bar Chart */}
      <div className="bg-dark-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-orange-500/10 text-orange-400 border border-orange-500/20">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide">
                Horas Pico de Asistencia al Gimnasio
              </h3>
              <p className="text-[11px] text-slate-400">
                Afluencia media por franja horaria (Registro de asistencia diaria)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 text-orange-400 font-bold">
              <span className="w-2 h-2 rounded-full bg-orange-500"></span>
              Horas Pico
            </span>
            <span className="flex items-center gap-1.5 text-slate-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-slate-700"></span>
              Horas Normales
            </span>
          </div>
        </div>

        <div className="h-44 pt-4 flex items-end justify-between gap-1 sm:gap-2">
          {peakHours.map(item => {
            const heightPct = Math.round((item.count / maxPeakCount) * 100);
            return (
              <div key={item.hour} className="flex-1 flex flex-col items-center gap-1.5 group">
                <span className="text-[10px] font-mono text-slate-400 group-hover:text-white transition-colors opacity-0 group-hover:opacity-100">
                  {item.count}
                </span>

                <div className="w-full bg-dark-950 rounded-t-lg h-28 flex items-end p-0.5">
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full rounded-t-md transition-all duration-500 ${
                      item.isPeak
                        ? 'bg-gradient-to-t from-orange-600 to-amber-400 shadow-neon-orange'
                        : 'bg-slate-700 hover:bg-slate-600'
                    }`}
                  />
                </div>

                <span className="text-[10px] text-slate-500 font-mono rotate-[-45deg] sm:rotate-0 mt-1">
                  {item.hour.slice(0, 2)}h
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
};
