/**
 * Local-timezone calendar date helpers.
 * All date comparisons in the app use the user's local calendar day (YYYY-MM-DD)
 * so transactions and check-ins made after 7:00 PM in UTC-5 always stay on today's date.
 */

export type DateFilterPreset =
  | 'today'
  | 'yesterday'
  | 'last7'
  | 'this_month'
  | 'all'
  | 'custom'
  | 'range'
  | 'multi';

export interface CustomDateSelection {
  singleDate?: string;
  rangeStart?: string;
  rangeEnd?: string;
  selectedDates?: string[];
}

/**
 * Convert an ISO timestamp or YYYY-MM-DD string into a local calendar key (YYYY-MM-DD).
 */
export const toLocalDateKey = (isoOrDateStr: string): string => {
  if (!isoOrDateStr) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDateStr)) return isoOrDateStr;
  const d = new Date(isoOrDateStr);
  if (isNaN(d.getTime())) return isoOrDateStr.slice(0, 10);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

/**
 * Return local YYYY-MM-DD date offset by N days from today (or from a base YYYY-MM-DD).
 */
export const addDaysToDateStr = (days: number, baseDateStr?: string): string => {
  let base: Date;
  if (baseDateStr) {
    const dateOnly = baseDateStr.includes('T') ? baseDateStr.split('T')[0] : baseDateStr;
    const [y, m, d] = dateOnly.split('-').map(Number);
    base = y && m && d ? new Date(y, m - 1, d) : new Date();
  } else {
    const now = new Date();
    base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  base.setDate(base.getDate() + days);
  const yyyy = base.getFullYear();
  const mm = String(base.getMonth() + 1).padStart(2, '0');
  const dd = String(base.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

/**
 * Get today's local date as YYYY-MM-DD.
 */
export const getTodayLocalStr = (): string => addDaysToDateStr(0);

/**
 * Calculate exact calendar-day difference between endDate and today (local midnight).
 * - Today -> 0 ("Vence hoy")
 * - Yesterday -> -1 ("Venció hace 1d")
 * - Tomorrow -> +1 ("Queda 1d")
 */
export const getDaysRemaining = (endDateStr: string): number => {
  if (!endDateStr) return 0;
  const dateOnly = endDateStr.includes('T') ? endDateStr.split('T')[0] : endDateStr;
  const parts = dateOnly.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return 0;

  const [y, m, d] = parts;
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

/**
 * Format ISO or YYYY-MM-DD date into friendly Spanish date (e.g. "29 nov 2026").
 */
export const formatDate = (dateStr: string): string => {
  if (!dateStr) return 'N/A';
  try {
    const dateOnly = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
    const [y, m, d] = dateOnly.split('-').map(Number);
    const dt = y && m && d ? new Date(y, m - 1, d, 12, 0, 0) : new Date(dateStr);
    if (isNaN(dt.getTime())) return dateStr;
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(dt);
  } catch {
    return dateStr;
  }
};

/**
 * Format timestamp with date & time (e.g. "29 nov, 05:30 p. m.").
 */
export const formatDateTime = (isoStr: string): string => {
  if (!isoStr) return 'N/A';
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(d);
  } catch {
    return isoStr;
  }
};

/**
 * Check if an ISO timestamp matches a selected DateFilterPreset + optional custom date or selection.
 */
export const matchesDateFilter = (
  isoOrDateStr: string,
  filter: DateFilterPreset,
  customDateOrSelection?: string | CustomDateSelection
): boolean => {
  if (filter === 'all') return true;
  const key = toLocalDateKey(isoOrDateStr);
  const today = getTodayLocalStr();

  if (filter === 'today') return key === today;
  if (filter === 'yesterday') return key === addDaysToDateStr(-1, today);
  if (filter === 'last7') return key >= addDaysToDateStr(-6, today) && key <= today;
  if (filter === 'this_month') return key.slice(0, 7) === today.slice(0, 7);

  const selection: CustomDateSelection =
    typeof customDateOrSelection === 'string'
      ? { singleDate: customDateOrSelection }
      : customDateOrSelection || {};

  if (filter === 'custom') {
    return selection.singleDate ? key === selection.singleDate : true;
  }

  if (filter === 'range') {
    const start = selection.rangeStart;
    const end = selection.rangeEnd;
    if (!start && !end) return true;
    if (start && !end) return key === start;
    if (!start && end) return key === end;
    const [minDate, maxDate] = start! <= end! ? [start!, end!] : [end!, start!];
    return key >= minDate && key <= maxDate;
  }

  if (filter === 'multi') {
    const dates = selection.selectedDates || [];
    if (dates.length === 0) return true;
    return dates.includes(key);
  }

  return true;
};

/**
 * Human-readable Spanish label for the active date filter.
 */
export const getDateFilterLabel = (
  filter: DateFilterPreset,
  selection?: CustomDateSelection
): string => {
  const todayStr = getTodayLocalStr();
  if (filter === 'today') return `Hoy (${formatDate(todayStr)})`;
  if (filter === 'yesterday') return `Ayer (${formatDate(addDaysToDateStr(-1, todayStr))})`;
  if (filter === 'last7') return 'Últimos 7 días';
  if (filter === 'this_month') return 'Este Mes';
  if (filter === 'custom' && selection?.singleDate) {
    return `Día ${formatDate(selection.singleDate)}`;
  }
  if (filter === 'range') {
    if (selection?.rangeStart && selection?.rangeEnd) {
      const [s, e] =
        selection.rangeStart <= selection.rangeEnd
          ? [selection.rangeStart, selection.rangeEnd]
          : [selection.rangeEnd, selection.rangeStart];
      return s === e ? `Día ${formatDate(s)}` : `${formatDate(s)} – ${formatDate(e)}`;
    }
    if (selection?.rangeStart) return `Desde ${formatDate(selection.rangeStart)}`;
    return 'Rango de días';
  }
  if (filter === 'multi') {
    const count = selection?.selectedDates?.length || 0;
    if (count === 0) return 'Varios días';
    if (count === 1) return `Día ${formatDate(selection!.selectedDates![0])}`;
    return `${count} días seleccionados`;
  }
  return 'Todos los Días';
};
