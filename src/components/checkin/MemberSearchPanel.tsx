import React from 'react';
import { AlertTriangle, HandCoins, RotateCw, Search, Users } from 'lucide-react';
import { Member } from '../../types';
import { formatCurrency, getDaysRemaining, matchesSearch } from '../../utils/formatters';

interface MemberSearchPanelProps {
  inputRef: React.RefObject<HTMLInputElement | null>;
  docInput: string;
  onDocInputChange: (value: string) => void;
  searchErrorMsg: string | null;
  onClearSearch: () => void;
  onSearchOrSelect: () => void;
  members: Member[];
  activeMemberId?: string;
  onSelectMember: (member: Member) => void;
  onOpenPayLater: () => void;
}

export const MemberSearchPanel: React.FC<MemberSearchPanelProps> = ({
  inputRef,
  docInput,
  onDocInputChange,
  searchErrorMsg,
  onClearSearch,
  onSearchOrSelect,
  members,
  activeMemberId,
  onSelectMember,
  onOpenPayLater,
}) => {
  const matchingSuggestions =
    docInput.trim().length >= 1
      ? members
          .filter(m => matchesSearch(m.name, docInput) || matchesSearch(m.documentId, docInput))
          .slice(0, 6)
      : [];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onSearchOrSelect();
    }
  };

  return (
    <div className="lg:col-span-5 space-y-5">
      <div className="bg-dark-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />

        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
          Buscar Cliente por Nombre o Cédula
        </label>

        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            value={docInput}
            onChange={e => onDocInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ej. Andres, Gomez o número de cédula..."
            className="w-full bg-dark-950 border-2 border-slate-700 focus:border-emerald-500 rounded-2xl px-4 py-3.5 pl-11 text-base font-bold text-white placeholder-slate-500 focus:outline-none transition-all shadow-inner"
          />
          <Search className="w-5 h-5 text-slate-500 absolute left-3.5 top-4" />
        </div>

        {searchErrorMsg && (
          <div className="mt-2.5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-300">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold">{searchErrorMsg}</p>
            </div>
          </div>
        )}

        {/* Live Accent-Insensitive Autocomplete */}
        {matchingSuggestions.length > 0 && (
          <div className="mt-2 rounded-xl bg-dark-950 border border-emerald-500/40 divide-y divide-slate-800/80 overflow-hidden shadow-lg">
            <div className="px-3 py-1.5 bg-emerald-500/10 text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
              Haz clic en el cliente para seleccionarlo
            </div>
            {matchingSuggestions.map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMember(m)}
                className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-slate-800/70 transition-colors text-left"
              >
                <div>
                  <span className="text-xs font-bold text-white block">
                    {m.name}
                    {(m.pendingDebt || 0) > 0 && (
                      <span className="ml-1.5 text-[10px] text-amber-400 font-mono">
                        (Debe {formatCurrency(m.pendingDebt || 0)})
                      </span>
                    )}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {m.documentId ? `C.C. ${m.documentId}` : 'Sin cédula'} •{' '}
                    {m.planType === 'diario' ? 'Pase por Día' : m.planType}
                  </span>
                </div>

                <span
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                    m.status === 'activo'
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                      : m.status === 'por_vencer'
                      ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                      : m.status === 'congelado'
                      ? 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30'
                      : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                  }`}
                >
                  Seleccionar →
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onSearchOrSelect}
            className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:brightness-110 text-dark-950 font-extrabold text-sm shadow-neon-green transition-all flex items-center justify-center gap-2 active:scale-95"
          >
            <Search className="w-4 h-4" />
            Seleccionar Cliente [Enter]
          </button>
          {(docInput || searchErrorMsg) && (
            <button
              type="button"
              onClick={onClearSearch}
              className="px-3 py-3 rounded-xl bg-dark-950 border border-slate-800 text-slate-400 hover:text-white"
              title="Limpiar"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenPayLater}
          className="mt-2.5 w-full py-2.5 px-4 rounded-xl bg-dark-950 border border-amber-500/30 hover:border-amber-500/60 text-amber-300 font-bold text-xs transition-all flex items-center justify-center gap-2"
        >
          <HandCoins className="w-4 h-4 text-amber-400" />
          <span>🤝 Dejar Pasar / Paga Después (Buscar o Nuevo)</span>
        </button>
      </div>

      {/* Quick Directory of Clients */}
      <div className="bg-dark-900/90 border border-slate-800 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200 uppercase tracking-wide">
            <Users className="w-4 h-4 text-emerald-400" />
            <span>Lista Rápida de Clientes</span>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
            {members.length} clientes
          </span>
        </div>
        <p className="text-[11px] text-slate-400 mb-3">
          Haz clic en un cliente para cargarlo en el panel de confirmación:
        </p>

        <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
          {members.length > 0 ? (
            members.map(m => {
              const isSelected = activeMemberId === m.id;
              const days = getDaysRemaining(m.endDate);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMember(m)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition-all ${
                    isSelected
                      ? 'bg-emerald-500/15 border-emerald-500/60 shadow-sm'
                      : 'bg-dark-950 hover:bg-slate-800/80 border-slate-800'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <span className="text-xs font-bold text-white block truncate">
                      {m.name}
                      {(m.pendingDebt || 0) > 0 && (
                        <span className="ml-1.5 text-[10px] text-amber-400 font-mono">
                          • Debe {formatCurrency(m.pendingDebt || 0)}
                        </span>
                      )}
                    </span>
                    <span className="block text-[10px] text-slate-400 font-mono">
                      {m.documentId ? `C.C. ${m.documentId}` : 'Sin cédula'} •{' '}
                      {m.planType === 'diario' ? 'PASE DÍA' : m.planType.toUpperCase()}
                    </span>
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded border shrink-0 ${
                      m.status === 'activo'
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                        : m.status === 'por_vencer'
                        ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                        : m.status === 'congelado'
                        ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
                        : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                    }`}
                  >
                    {m.status === 'activo'
                      ? m.planType === 'tiquetera'
                        ? `${m.remainingCredits ?? 0} ent.`
                        : days === 0
                        ? 'Hoy'
                        : `${days}d`
                      : m.status === 'por_vencer'
                      ? m.planType === 'tiquetera'
                        ? `${m.remainingCredits ?? 0} ent.`
                        : days === 0
                        ? 'Vence hoy'
                        : `Vence en ${days}d`
                      : m.status === 'congelado'
                      ? 'Congelado'
                      : 'Vencido'}
                  </span>
                </button>
              );
            })
          ) : (
            <div className="py-6 text-center text-xs text-slate-500">
              No hay clientes registrados aún. Registra tu primer cliente en "Clientes y Planes".
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
