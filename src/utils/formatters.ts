import type { Member, MemberStatus, PlanType } from '../types';
import {
  addDaysToDateStr,
  formatDate,
  formatDateTime,
  getDateFilterLabel,
  getDaysRemaining,
  getTodayLocalStr,
  matchesDateFilter,
  toLocalDateKey,
  type CustomDateSelection,
  type DateFilterPreset,
} from './dateUtils.ts';

// Re-export date utilities so all existing imports continue working seamlessly
export {
  addDaysToDateStr,
  formatDate,
  formatDateTime,
  getDateFilterLabel,
  getDaysRemaining,
  getTodayLocalStr,
  matchesDateFilter,
  toLocalDateKey,
};
export type { CustomDateSelection, DateFilterPreset };

/**
 * Normalize text by removing Spanish accents/diacritics and lowercasing.
 * Example: "Andrés Gómez" -> "andres gomez"
 */
export const normalizeText = (text: string): string => {
  return (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
};

/**
 * Accent-insensitive substring search (handles multi-word queries too).
 * Example: matchesSearch("Andrés Felipe Castro", "andres castro") -> true
 */
export const matchesSearch = (target: string | undefined, query: string): boolean => {
  const cleanQuery = normalizeText(query);
  if (!cleanQuery) return true;
  const cleanTarget = normalizeText(target || '');
  const terms = cleanQuery.split(/\s+/).filter(Boolean);
  return terms.every(term => cleanTarget.includes(term));
};

/**
 * Format currency into readable COP / local format.
 */
export const formatCurrency = (amount: number, currencySymbol: string = '$'): string => {
  return `${currencySymbol} ${Math.round(amount || 0).toLocaleString('es-CO')}`;
};

/**
 * Compute dynamic member status (always synchronized with local calendar days & credits):
 * - Congelado: preserved as 'congelado'
 * - Diario: 'activo' if today or future, 'vencido' if past
 * - Tiquetera: 'vencido' if credits <= 0 or expired; 'por_vencer' if credits <= 2 or days <= 3; 'activo' otherwise
 * - Mensualidad: 'vencido' if daysRemaining < 0; 'por_vencer' if 0 <= daysRemaining <= 3; 'activo' otherwise
 */
export const calculateMemberStatus = (member: {
  planType: PlanType;
  endDate: string;
  remainingCredits?: number;
  status?: MemberStatus;
}): { status: MemberStatus; daysRemaining: number; label: string } => {
  const daysRemaining = getDaysRemaining(member.endDate);

  if (member.status === 'congelado') {
    return { status: 'congelado', daysRemaining, label: 'Plan Congelado' };
  }

  if (member.planType === 'diario') {
    if (daysRemaining > 0) {
      return { status: 'activo', daysRemaining, label: `Vigente (${daysRemaining}d)` };
    }
    if (daysRemaining === 0) {
      return { status: 'activo', daysRemaining: 0, label: 'Válido Hoy' };
    }
    return { status: 'vencido', daysRemaining, label: 'Día Vencido' };
  }

  if (member.planType === 'tiquetera') {
    const credits = member.remainingCredits ?? 0;
    if (credits <= 0) {
      return { status: 'vencido', daysRemaining, label: 'Sin Entradas (0)' };
    }
    if (daysRemaining < 0) {
      return { status: 'vencido', daysRemaining, label: 'Tiquetera Vencida' };
    }
    if (credits <= 2) {
      return { status: 'por_vencer', daysRemaining, label: `Quedan ${credits} entradas` };
    }
    if (daysRemaining <= 3) {
      return {
        status: 'por_vencer',
        daysRemaining,
        label: daysRemaining === 0 ? 'Vence hoy' : `Vence en ${daysRemaining}d`,
      };
    }
    return { status: 'activo', daysRemaining, label: `Activo (${credits} entradas)` };
  }

  // Mensualidad
  if (daysRemaining < 0) {
    return { status: 'vencido', daysRemaining, label: `Venció hace ${Math.abs(daysRemaining)}d` };
  }
  if (daysRemaining <= 3) {
    return {
      status: 'por_vencer',
      daysRemaining,
      label: daysRemaining === 0 ? 'Vence hoy' : `Vence en ${daysRemaining}d`,
    };
  }
  return { status: 'activo', daysRemaining, label: `Activo (${daysRemaining}d)` };
};

/**
 * Calculate BMI (IMC) and category.
 */
export const calculateBMI = (
  weightKg: number,
  heightCm: number
): { bmi: number; category: string; color: string } => {
  if (!weightKg || !heightCm) return { bmi: 0, category: 'Desconocido', color: 'text-slate-400' };
  const heightM = heightCm / 100;
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(1));

  if (bmi < 18.5) return { bmi, category: 'Bajo peso', color: 'text-amber-400' };
  if (bmi < 25.0) return { bmi, category: 'Peso normal', color: 'text-emerald-400' };
  if (bmi < 30.0) return { bmi, category: 'Sobrepeso', color: 'text-amber-400' };
  if (bmi < 35.0) return { bmi, category: 'Obesidad Grado I', color: 'text-orange-400' };
  return { bmi, category: 'Obesidad Grado II+', color: 'text-rose-500' };
};

/**
 * Generate a prefilled WhatsApp link for renewal / pending debt reminders.
 */
export const generateWhatsAppRenewalLink = (member: Member, gymName: string = 'TITAN GYM'): string => {
  const cleanPhone = (member.phone || '').replace(/[^0-9]/g, '');
  const phoneWithCountry = cleanPhone.startsWith('57') ? cleanPhone : cleanPhone ? `57${cleanPhone}` : '';
  const days = getDaysRemaining(member.endDate);

  let reasonText = '';
  if (member.pendingDebt && member.pendingDebt > 0) {
    reasonText = `tienes un saldo pendiente de ${formatCurrency(member.pendingDebt)} (${member.pendingDebtReason || 'pago pendiente'})`;
  } else if (member.planType === 'tiquetera') {
    reasonText = `te quedan ${member.remainingCredits ?? 0} entradas disponibles en tu tiquetera`;
  } else if (days < 0) {
    reasonText = `tu plan venció hace ${Math.abs(days)} día(s)`;
  } else if (days === 0) {
    reasonText = `tu plan vence hoy`;
  } else {
    reasonText = `tu plan está próximo a vencer en ${days} días (${formatDate(member.endDate)})`;
  }

  const message = `¡Hola ${member.name}! 👋 Te saludamos desde *${gymName}*. Te recordamos que ${reasonText}. 🏋️‍♂️💪\n\nTe esperamos en recepción o escríbenos para renovar tu plan.`;

  return `https://wa.me/${phoneWithCountry}?text=${encodeURIComponent(message)}`;
};

/**
 * Export array of data to CSV file download.
 */
export const exportToCSV = (filename: string, rows: Record<string, unknown>[]) => {
  if (!rows || !rows.length) return;
  const separator = ',';
  const keys = Object.keys(rows[0]);
  const csvContent =
    keys.join(separator) +
    '\n' +
    rows
      .map(row =>
        keys
          .map(k => {
            const cell = row[k] === null || row[k] === undefined ? '' : row[k];
            let cellStr = cell instanceof Date ? cell.toLocaleString() : String(cell);
            cellStr = cellStr.replace(/"/g, '""');
            if (cellStr.search(/("|,|\n)/g) >= 0) cellStr = `"${cellStr}"`;
            return cellStr;
          })
          .join(separator)
      )
      .join('\n');

  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};
