import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  CustomDateSelection,
  DateFilterPreset,
  formatDate,
  getTodayLocalStr,
} from '../../utils/formatters';

type CalendarMode = 'custom' | 'range' | 'multi';

interface CalendarDatePickerProps {
  dateFilter: DateFilterPreset;
  onDateFilterChange: (filter: DateFilterPreset) => void;
  selection: CustomDateSelection;
  onSelectionChange: (selection: CustomDateSelection) => void;
  /** Optional set of YYYY-MM-DD dates that contain records (shows subtle indicator dot) */
  activeDates?: Set<string>;
  compact?: boolean;
}

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const WEEKDAY_LABELS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

function toDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export const CalendarDatePicker: React.FC<CalendarDatePickerProps> = ({
  dateFilter,
  onDateFilterChange,
  selection,
  onSelectionChange,
  activeDates,
  compact = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<CalendarMode>(
    dateFilter === 'range' || dateFilter === 'multi' ? dateFilter : 'custom'
  );
  const containerRef = useRef<HTMLDivElement>(null);

  const todayStr = getTodayLocalStr();
  const [todayY, todayM] = todayStr.split('-').map(Number);
  const [viewYear, setViewYear] = useState<number>(todayY);
  const [viewMonth, setViewMonth] = useState<number>(todayM - 1);

  const isCalendarActive =
    dateFilter === 'custom' || dateFilter === 'range' || dateFilter === 'multi';

  // Sync calendar mode when external filter changes to range/multi/custom
  useEffect(() => {
    if (dateFilter === 'custom' || dateFilter === 'range' || dateFilter === 'multi') {
      setMode(dateFilter);
    }
  }, [dateFilter]);

  // Close popover on click outside or Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    // Monday-first offset: Sun (0) -> 6, Mon (1) -> 0, ...
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<{ key: string; day: number } | null> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({ key: toDateKey(viewYear, viewMonth, day), day });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(y => y - 1);
    } else {
      setViewMonth(m => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(y => y + 1);
    } else {
      setViewMonth(m => m + 1);
    }
  };

  const handleJumpToday = () => {
    const [y, m] = getTodayLocalStr().split('-').map(Number);
    setViewYear(y);
    setViewMonth(m - 1);
  };

  const handleModeSwitch = (nextMode: CalendarMode) => {
    setMode(nextMode);
    if (nextMode === 'custom') {
      const target = selection.singleDate || selection.rangeStart || todayStr;
      onSelectionChange({ ...selection, singleDate: target });
      onDateFilterChange('custom');
    } else if (nextMode === 'range') {
      onDateFilterChange('range');
    } else {
      onDateFilterChange('multi');
    }
  };

  const handleDayClick = (dayKey: string) => {
    if (mode === 'custom') {
      onSelectionChange({ ...selection, singleDate: dayKey });
      onDateFilterChange('custom');
      setIsOpen(false);
      return;
    }

    if (mode === 'range') {
      const { rangeStart, rangeEnd } = selection;
      if (!rangeStart || (rangeStart && rangeEnd)) {
        onSelectionChange({ ...selection, rangeStart: dayKey, rangeEnd: undefined });
        onDateFilterChange('range');
      } else {
        const [start, end] = dayKey >= rangeStart ? [rangeStart, dayKey] : [dayKey, rangeStart];
        onSelectionChange({ ...selection, rangeStart: start, rangeEnd: end });
        onDateFilterChange('range');
      }
      return;
    }

    // mode === 'multi'
    const current = selection.selectedDates || [];
    const exists = current.includes(dayKey);
    const updated = exists
      ? current.filter(d => d !== dayKey)
      : [...current, dayKey].sort();
    onSelectionChange({ ...selection, selectedDates: updated });
    if (updated.length > 0) {
      onDateFilterChange('multi');
    } else {
      onDateFilterChange('today');
    }
  };

  const handleClear = () => {
    onSelectionChange({
      singleDate: todayStr,
      rangeStart: undefined,
      rangeEnd: undefined,
      selectedDates: [],
    });
    onDateFilterChange('today');
    setIsOpen(false);
  };

  const triggerLabel = useMemo(() => {
    if (!isCalendarActive) return 'Calendario';
    if (dateFilter === 'custom' && selection.singleDate) {
      return formatDate(selection.singleDate);
    }
    if (dateFilter === 'range') {
      if (selection.rangeStart && selection.rangeEnd) {
        return selection.rangeStart === selection.rangeEnd
          ? formatDate(selection.rangeStart)
          : `${formatDate(selection.rangeStart)} – ${formatDate(selection.rangeEnd)}`;
      }
      if (selection.rangeStart) return `Desde ${formatDate(selection.rangeStart)}`;
      return 'Elegir rango';
    }
    if (dateFilter === 'multi') {
      const count = selection.selectedDates?.length || 0;
      if (count === 0) return 'Elegir días';
      if (count === 1) return formatDate(selection.selectedDates![0]);
      return `${count} días elegidos`;
    }
    return 'Calendario';
  }, [isCalendarActive, dateFilter, selection]);

  const normalizedRange = useMemo(() => {
    if (!selection.rangeStart) return null;
    if (!selection.rangeEnd) return { start: selection.rangeStart, end: selection.rangeStart };
    return selection.rangeStart <= selection.rangeEnd
      ? { start: selection.rangeStart, end: selection.rangeEnd }
      : { start: selection.rangeEnd, end: selection.rangeStart };
  }, [selection.rangeStart, selection.rangeEnd]);

  return (
    <div ref={containerRef} className="relative ml-auto">
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className={`flex items-center gap-1.5 border font-bold transition-all ${
          compact ? 'px-2.5 py-1 rounded-lg text-[11px]' : 'px-3 py-1.5 rounded-xl text-xs'
        } ${
          isCalendarActive
            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm'
            : 'bg-dark-950 text-slate-300 border-slate-800 hover:border-emerald-500/40 hover:text-white'
        }`}
        title="Elegir uno o varios días desde el calendario"
      >
        <Calendar className={compact ? 'w-3.5 h-3.5 text-emerald-400' : 'w-4 h-4 text-emerald-400'} />
        <span className="truncate max-w-[180px]">{triggerLabel}</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 z-40 w-[300px] sm:w-[320px] bg-dark-900 border border-slate-700/90 rounded-2xl shadow-2xl p-3.5 space-y-3">
          {/* Header & Close */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-white flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              Filtrar por Calendario
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="Cerrar calendario"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mode Tabs: Un día | Rango | Varios días */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-dark-950 border border-slate-800">
            {[
              { id: 'custom' as CalendarMode, label: 'Un día' },
              { id: 'range' as CalendarMode, label: 'Rango' },
              { id: 'multi' as CalendarMode, label: 'Varios días' },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleModeSwitch(tab.id)}
                className={`py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  mode === tab.id
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Helper hint */}
          <p className="text-[11px] text-slate-400 leading-tight">
            {mode === 'custom'
              ? 'Haz clic en un día del calendario para ver solo esa fecha.'
              : mode === 'range'
              ? 'Selecciona el día inicial y luego el día final del rango.'
              : 'Haz clic en todos los días que quieras incluir en el filtro.'}
          </p>

          {/* Month Navigation */}
          <div className="flex items-center justify-between px-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg bg-dark-950 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700"
              aria-label="Mes anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="text-xs font-extrabold text-white">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>

            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg bg-dark-950 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700"
              aria-label="Mes siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAY_LABELS.map(label => (
              <span key={label} className="text-[10px] font-bold uppercase text-slate-500 py-1">
                {label}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="h-8" />;
              }

              const { key, day } = cell;
              const isToday = key === todayStr;
              const hasActivity = activeDates ? activeDates.has(key) : false;

              let isSelected = false;
              let isInRange = false;

              if (mode === 'custom') {
                isSelected = dateFilter === 'custom' && selection.singleDate === key;
              } else if (mode === 'range' && normalizedRange) {
                isSelected = key === normalizedRange.start || key === normalizedRange.end;
                isInRange = key > normalizedRange.start && key < normalizedRange.end;
              } else if (mode === 'multi') {
                isSelected = (selection.selectedDates || []).includes(key);
              }

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleDayClick(key)}
                  className={`relative h-8 rounded-lg text-xs font-bold flex flex-col items-center justify-center transition-all ${
                    isSelected
                      ? 'bg-emerald-500 text-dark-950 shadow-sm font-black'
                      : isInRange
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : isToday
                      ? 'bg-dark-950 text-cyan-300 border border-cyan-500/50 hover:bg-slate-800'
                      : 'bg-dark-950/60 text-slate-200 hover:bg-slate-800 border border-transparent'
                  }`}
                >
                  <span className="leading-none">{day}</span>
                  {hasActivity && (
                    <span
                      className={`w-1 h-1 rounded-full mt-0.5 ${
                        isSelected ? 'bg-dark-950' : 'bg-emerald-400'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={handleJumpToday}
              className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 transition-colors"
            >
              Ir a hoy
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClear}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                Limpiar
              </button>
              {mode !== 'custom' && (
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1 rounded-lg bg-emerald-500 text-dark-950 text-[11px] font-extrabold hover:brightness-110 transition-all"
                >
                  Listo
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
