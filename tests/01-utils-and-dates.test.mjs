import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createViteTestServer, installBrowserGlobals } from './helpers/testEnv.mjs';

let vite;
let dateUtils;
let formatters;
let storage;
let idUtils;
let cryptoUtils;

before(async () => {
  installBrowserGlobals();
  vite = await createViteTestServer();
  dateUtils = await vite.ssrLoadModule('/src/utils/dateUtils.ts');
  formatters = await vite.ssrLoadModule('/src/utils/formatters.ts');
  storage = await vite.ssrLoadModule('/src/utils/storage.ts');
  idUtils = await vite.ssrLoadModule('/src/utils/idUtils.ts');
  cryptoUtils = await vite.ssrLoadModule('/src/utils/crypto.ts');
});

after(async () => {
  await vite?.close();
});

describe('Date utilities & local-timezone filters', () => {
  it('computes exact local day offsets and remaining days', () => {
    const today = dateUtils.getTodayLocalStr();
    const yesterday = dateUtils.addDaysToDateStr(-1, today);
    const tomorrow = dateUtils.addDaysToDateStr(1, today);
    const in30 = dateUtils.addDaysToDateStr(30, today);

    assert.match(today, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(dateUtils.getDaysRemaining(today), 0);
    assert.equal(dateUtils.getDaysRemaining(yesterday), -1);
    assert.equal(dateUtils.getDaysRemaining(tomorrow), 1);
    assert.equal(dateUtils.getDaysRemaining(in30), 30);
    assert.equal(dateUtils.getDaysRemaining(''), 0);
    assert.equal(dateUtils.getDaysRemaining('invalid-date'), 0);
  });

  it('converts late-evening timestamps using local calendar day (not UTC rollover)', () => {
    const localLateEvening = new Date(2026, 10, 29, 23, 45, 0); // 11:45 PM local time
    assert.equal(dateUtils.toLocalDateKey(localLateEvening.toISOString()), '2026-11-29');
    assert.equal(dateUtils.toLocalDateKey('2026-11-29'), '2026-11-29');
    assert.equal(dateUtils.toLocalDateKey(''), '');
  });

  it('evaluates matchesDateFilter accurately for all 6 presets', () => {
    const today = dateUtils.getTodayLocalStr();
    const yesterday = dateUtils.addDaysToDateStr(-1, today);
    const fiveDaysAgo = dateUtils.addDaysToDateStr(-5, today);
    const twentyDaysAgo = dateUtils.addDaysToDateStr(-20, today);

    assert.equal(dateUtils.matchesDateFilter(new Date().toISOString(), 'today'), true);
    assert.equal(dateUtils.matchesDateFilter(yesterday, 'today'), false);

    assert.equal(dateUtils.matchesDateFilter(yesterday, 'yesterday'), true);
    assert.equal(dateUtils.matchesDateFilter(today, 'yesterday'), false);

    assert.equal(dateUtils.matchesDateFilter(today, 'last7'), true);
    assert.equal(dateUtils.matchesDateFilter(fiveDaysAgo, 'last7'), true);
    assert.equal(dateUtils.matchesDateFilter(twentyDaysAgo, 'last7'), false);

    assert.equal(dateUtils.matchesDateFilter(today, 'this_month'), true);
    assert.equal(dateUtils.matchesDateFilter('2020-01-01', 'this_month'), false);

    assert.equal(dateUtils.matchesDateFilter('2020-01-01', 'all'), true);

    assert.equal(dateUtils.matchesDateFilter(yesterday, 'custom', yesterday), true);
    assert.equal(dateUtils.matchesDateFilter(today, 'custom', yesterday), false);
    assert.equal(dateUtils.matchesDateFilter(today, 'custom', ''), true);

    // Calendar Range mode (inclusive, auto-orders reversed start/end)
    assert.equal(
      dateUtils.matchesDateFilter(fiveDaysAgo, 'range', { rangeStart: twentyDaysAgo, rangeEnd: yesterday }),
      true
    );
    assert.equal(
      dateUtils.matchesDateFilter(today, 'range', { rangeStart: twentyDaysAgo, rangeEnd: yesterday }),
      false
    );
    assert.equal(
      dateUtils.matchesDateFilter(fiveDaysAgo, 'range', { rangeStart: yesterday, rangeEnd: twentyDaysAgo }),
      true
    );

    // Calendar Multi-day mode (arbitrary non-consecutive days)
    assert.equal(
      dateUtils.matchesDateFilter(fiveDaysAgo, 'multi', { selectedDates: [twentyDaysAgo, fiveDaysAgo, today] }),
      true
    );
    assert.equal(
      dateUtils.matchesDateFilter(yesterday, 'multi', { selectedDates: [twentyDaysAgo, fiveDaysAgo, today] }),
      false
    );
  });

  it('formats dates and currency safely', () => {
    assert.equal(dateUtils.formatDate(''), 'N/A');
    assert.equal(dateUtils.formatDateTime(''), 'N/A');
    assert.ok(dateUtils.formatDate('2026-11-29').includes('2026'));
    assert.ok(formatters.formatCurrency(4000).includes('4'));
    assert.ok(formatters.formatCurrency(0).includes('0'));
  });
});

describe('Accent-insensitive search & member status engine', () => {
  it('matches Spanish names regardless of accents, casing, or word order', () => {
    assert.equal(formatters.matchesSearch('Andrés Felipe Gómez', 'andres'), true);
    assert.equal(formatters.matchesSearch('Andrés Felipe Gómez', 'andres gomez'), true);
    assert.equal(formatters.matchesSearch('María José Peña', 'MARIA PENA'), true);
    assert.equal(formatters.matchesSearch('Óscar Ñáñez', 'oscar nanez'), true);
    assert.equal(formatters.matchesSearch('Carlos Mendoza', '   '), true);
    assert.equal(formatters.matchesSearch('Carlos Mendoza', 'andres'), false);
    assert.equal(formatters.matchesSearch(undefined, 'andres'), false);
  });

  it('never labels an expired mensualidad as "por_vencer"', () => {
    const today = dateUtils.getTodayLocalStr();
    const expired5d = dateUtils.addDaysToDateStr(-5, today);
    const in2d = dateUtils.addDaysToDateStr(2, today);
    const in15d = dateUtils.addDaysToDateStr(15, today);

    const resExpired = formatters.calculateMemberStatus({ planType: 'mensualidad', endDate: expired5d });
    assert.equal(resExpired.status, 'vencido');
    assert.equal(resExpired.daysRemaining, -5);
    assert.match(resExpired.label, /Venció hace 5d/);

    const resToday = formatters.calculateMemberStatus({ planType: 'mensualidad', endDate: today });
    assert.equal(resToday.status, 'por_vencer');
    assert.equal(resToday.label, 'Vence hoy');

    const resSoon = formatters.calculateMemberStatus({ planType: 'mensualidad', endDate: in2d });
    assert.equal(resSoon.status, 'por_vencer');

    const resActive = formatters.calculateMemberStatus({ planType: 'mensualidad', endDate: in15d });
    assert.equal(resActive.status, 'activo');
  });

  it('computes tiquetera, daily/multi-day, and frozen statuses accurately', () => {
    const today = dateUtils.getTodayLocalStr();
    const yesterday = dateUtils.addDaysToDateStr(-1, today);
    const in10d = dateUtils.addDaysToDateStr(10, today);

    assert.equal(
      formatters.calculateMemberStatus({ planType: 'tiquetera', endDate: in10d, remainingCredits: 0 }).status,
      'vencido'
    );
    assert.equal(
      formatters.calculateMemberStatus({ planType: 'tiquetera', endDate: yesterday, remainingCredits: 5 }).status,
      'vencido'
    );
    assert.equal(
      formatters.calculateMemberStatus({ planType: 'tiquetera', endDate: in10d, remainingCredits: 2 }).status,
      'por_vencer'
    );
    assert.equal(
      formatters.calculateMemberStatus({ planType: 'tiquetera', endDate: in10d, remainingCredits: 8 }).status,
      'activo'
    );

    // Daily pass single-day vs multi-day
    const dailyToday = formatters.calculateMemberStatus({ planType: 'diario', endDate: today });
    assert.equal(dailyToday.status, 'activo');
    assert.equal(dailyToday.daysRemaining, 0);

    const dailyMulti = formatters.calculateMemberStatus({ planType: 'diario', endDate: in10d });
    assert.equal(dailyMulti.status, 'activo');
    assert.equal(dailyMulti.daysRemaining, 10);

    const dailyExpired = formatters.calculateMemberStatus({ planType: 'diario', endDate: yesterday });
    assert.equal(dailyExpired.status, 'vencido');

    // Frozen preserves congelado status
    assert.equal(
      formatters.calculateMemberStatus({ planType: 'mensualidad', endDate: in10d, status: 'congelado' }).status,
      'congelado'
    );
  });

  it('calculates BMI categories and WhatsApp reminder links', () => {
    assert.equal(formatters.calculateBMI(50, 175).category, 'Bajo peso');
    assert.equal(formatters.calculateBMI(72, 175).category, 'Peso normal');
    assert.equal(formatters.calculateBMI(85, 175).category, 'Sobrepeso');
    assert.equal(formatters.calculateBMI(100, 175).category, 'Obesidad Grado I');
    assert.equal(formatters.calculateBMI(120, 175).category, 'Obesidad Grado II+');
    assert.equal(formatters.calculateBMI(0, 175).bmi, 0);

    const waDebt = formatters.generateWhatsAppRenewalLink(
      {
        id: 'M1',
        name: 'Laura',
        documentId: '',
        phone: '3001234567',
        email: '',
        gender: 'F',
        planType: 'mensualidad',
        status: 'activo',
        startDate: dateUtils.getTodayLocalStr(),
        endDate: dateUtils.addDaysToDateStr(10),
        createdAt: dateUtils.getTodayLocalStr(),
        pendingDebt: 15000,
        pendingDebtReason: 'Abono pendiente',
      },
      'MI GYM'
    );
    assert.ok(waDebt.startsWith('https://wa.me/573001234567?text='));
    assert.ok(decodeURIComponent(waDebt).includes('15.000'));
    assert.ok(decodeURIComponent(waDebt).includes('MI GYM'));
  });
});

describe('Storage, IDs & SHA-256 Auth Crypto', () => {
  it('handles JSON persistence, corruption fallbacks, and transforms safely', () => {
    installBrowserGlobals();
    storage.safeStorageSet('test_key', JSON.stringify([1, 2, 3]));
    assert.deepEqual(
      storage.loadJsonFromStorage('test_key', [], arr => arr.filter(n => n > 1)),
      [2, 3]
    );

    // Corrupted JSON falls back cleanly
    storage.safeStorageSet('corrupt_key', '{not valid json');
    assert.deepEqual(storage.loadJsonFromStorage('corrupt_key', ['fallback']), ['fallback']);

    storage.safeStorageRemove('test_key');
    assert.equal(storage.safeStorageGet('test_key'), null);
  });

  it('generates distinct IDs and prefixed receipt numbers', () => {
    const ids = new Set(Array.from({ length: 50 }, () => idUtils.makeUniqueId('MEM')));
    assert.equal(ids.size, 50);
    assert.match(idUtils.makeReceiptNumber('REC'), /^REC-\d{6}$/);
  });

  it('hashes and verifies SHA-256 passwords accurately', async () => {
    const validDefault = await cryptoUtils.verifyPassword('admin123', cryptoUtils.DEFAULT_PASSWORD_HASH);
    assert.equal(validDefault, true);

    const wrongDefault = await cryptoUtils.verifyPassword('wrongpass', cryptoUtils.DEFAULT_PASSWORD_HASH);
    assert.equal(wrongDefault, false);

    const customHash = await cryptoUtils.hashPassword('MiClaveGym2026!');
    assert.equal(await cryptoUtils.verifyPassword('MiClaveGym2026!', customHash), true);
    assert.equal(await cryptoUtils.verifyPassword('otra', customHash), false);
  });
});
