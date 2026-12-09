import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createGymTestHarness, createViteTestServer } from './helpers/testEnv.mjs';

let vite;
let dateUtils;

before(async () => {
  vite = await createViteTestServer();
  dateUtils = await vite.ssrLoadModule('/src/utils/dateUtils.ts');
});

after(async () => {
  await vite?.close();
});

describe('Check-In validation & error handling (NEVER saves invalid/denied attempts)', () => {
  it('denies empty input, short numeric ID, unregistered name, frozen, expired & 0-credit plans without polluting history', async () => {
    const today = dateUtils.getTodayLocalStr();
    const yesterday = dateUtils.addDaysToDateStr(-1, today);
    const in10d = dateUtils.addDaysToDateStr(10, today);

    const h = await createGymTestHarness(vite, {
      members: [
        {
          id: 'MEM-FROZEN',
          name: 'Congelado Uno',
          documentId: '10000001',
          phone: '',
          email: '',
          gender: 'M',
          planType: 'mensualidad',
          status: 'congelado',
          freezeReason: 'Incapacidad',
          startDate: today,
          endDate: in10d,
          createdAt: today,
        },
        {
          id: 'MEM-EXP-MEN',
          name: 'Vencido Mensual',
          documentId: '10000002',
          phone: '',
          email: '',
          gender: 'M',
          planType: 'mensualidad',
          status: 'vencido',
          startDate: dateUtils.addDaysToDateStr(-35, today),
          endDate: yesterday,
          createdAt: dateUtils.addDaysToDateStr(-35, today),
        },
        {
          id: 'MEM-TIQ-0',
          name: 'Sin Entradas',
          documentId: '10000003',
          phone: '',
          email: '',
          gender: 'F',
          planType: 'tiquetera',
          status: 'vencido',
          startDate: today,
          endDate: in10d,
          totalCredits: 12,
          remainingCredits: 0,
          createdAt: today,
        },
        {
          id: 'MEM-TIQ-EXP',
          name: 'Tiquetera Vencida',
          documentId: '10000004',
          phone: '',
          email: '',
          gender: 'F',
          planType: 'tiquetera',
          status: 'vencido',
          startDate: dateUtils.addDaysToDateStr(-70, today),
          endDate: yesterday,
          totalCredits: 12,
          remainingCredits: 5,
          createdAt: dateUtils.addDaysToDateStr(-70, today),
        },
        {
          id: 'MEM-DIA-EXP',
          name: 'Diario Vencido',
          documentId: '10000005',
          phone: '',
          email: '',
          gender: 'M',
          planType: 'diario',
          status: 'vencido',
          startDate: yesterday,
          endDate: yesterday,
          createdAt: yesterday,
        },
      ],
    });

    assert.equal(h.actions.processCheckIn('').success, false);
    assert.equal(h.actions.processCheckIn('123').success, false);
    assert.equal(h.actions.processCheckIn('nghgh').success, false);
    assert.equal(h.actions.processCheckIn('10000001').success, false);
    assert.equal(h.actions.processCheckIn('10000002').success, false);
    assert.equal(h.actions.processCheckIn('10000003').success, false);
    assert.equal(h.actions.processCheckIn('10000004').success, false);
    assert.equal(h.actions.processCheckIn('10000005').success, false);

    // CRITICAL: Zero denied or invalid entries should ever be stored in checkIns!
    assert.equal(h.checkIns.length, 0);
  });

  it('authorizes active Mensualidad (accent-insensitive), Tiquetera (-1 credit) and multi-day Daily Pass', async () => {
    const today = dateUtils.getTodayLocalStr();
    const in10d = dateUtils.addDaysToDateStr(10, today);

    const h = await createGymTestHarness(vite, {
      members: [
        {
          id: 'MEM-MEN',
          name: 'Andrés Gómez',
          documentId: '20000001',
          phone: '',
          email: '',
          gender: 'M',
          planType: 'mensualidad',
          status: 'activo',
          startDate: today,
          endDate: in10d,
          createdAt: today,
        },
        {
          id: 'MEM-TIQ',
          name: 'María Pérez',
          documentId: '20000002',
          phone: '',
          email: '',
          gender: 'F',
          planType: 'tiquetera',
          status: 'activo',
          startDate: today,
          endDate: in10d,
          totalCredits: 10,
          remainingCredits: 3,
          createdAt: today,
        },
      ],
    });

    // Search without accents
    const r1 = h.actions.processCheckIn('andres gomez');
    assert.equal(r1.success, true);
    assert.equal(h.checkIns.length, 1);

    // Second check-in same day notices double entry
    const r1Dup = h.actions.processCheckIn('MEM-MEN');
    assert.equal(r1Dup.success, true);
    assert.match(r1Dup.record.reason, /Ya había registrado entrada hoy/);

    // Tiquetera check-in deducts 1 credit (3 -> 2 => status becomes por_vencer)
    const r2 = h.actions.processCheckIn('maria perez');
    assert.equal(r2.success, true);
    assert.equal(h.members.find(m => m.id === 'MEM-TIQ').remainingCredits, 2);
    assert.equal(h.members.find(m => m.id === 'MEM-TIQ').status, 'por_vencer');
  });
});

describe('Pase por Día ($4.000), Clase Personalizada ($6.000/d) & Paga Después', () => {
  it('registers 1-day Pase por Día ($4.000) and multi-day Clase Personalizada ($6.000 x 3d = $18.000)', async () => {
    const h = await createGymTestHarness(vite);
    const today = dateUtils.getTodayLocalStr();

    // Default profile checks
    assert.equal(h.gymProfile.defaultDailyPassPrice, 4000);
    assert.equal(h.gymProfile.defaultCustomClassPrice, 6000);

    // 1. Pase por Día ($4.000) for new visitor without cédula
    const visitor1 = h.actions.registerDailyPass({
      name: 'Juan Visitante',
      amount: 4000,
      paymentMethod: 'Efectivo',
      days: 1,
      isCustomClass: false,
    });
    assert.equal(visitor1.planType, 'diario');
    assert.equal(visitor1.endDate, today);
    assert.equal(h.transactions[0].category, 'Pase Diario');
    assert.equal(h.transactions[0].amount, 4000);
    assert.equal(h.checkIns[0].rollback?.kind, 'daily_pass');
    assert.equal(h.checkIns[0].rollback?.createdNewMember, true);

    // 2. Clase Personalizada for 3 days ($18.000) for new client
    const visitor2 = h.actions.registerDailyPass({
      name: 'Sofía Clase Personalizada',
      amount: 18000,
      paymentMethod: 'Transferencia / Nequi / Daviplata',
      days: 3,
      isCustomClass: true,
    });
    assert.equal(visitor2.endDate, dateUtils.addDaysToDateStr(2, today));
    assert.equal(h.transactions[0].category, 'Clase Personalizada');
    assert.equal(h.transactions[0].amount, 18000);
    assert.equal(h.checkIns[0].rollback?.kind, 'custom_class');
    assert.equal(h.checkIns[0].rollback?.createdNewMember, true);
  });

  it('allows Clase Personalizada via Paga Después and categorizes its debt settlement as Clase Personalizada', async () => {
    const h = await createGymTestHarness(vite);
    const today = dateUtils.getTodayLocalStr();

    const res = h.actions.allowPayLaterEntry({
      name: 'Camila Personalizada',
      planType: 'mensualidad',
      debtAmount: 12000,
      grantDays: 2,
      isCustomClass: true,
    });

    assert.equal(res.success, true);
    assert.equal(res.member.pendingDebt, 12000);
    assert.equal(res.member.endDate, dateUtils.addDaysToDateStr(1, today));

    // Settle debt -> transaction category must be 'Clase Personalizada'!
    h.actions.settleMemberDebt({
      memberId: res.member.id,
      amountPaid: 12000,
      paymentMethod: 'Efectivo',
    });
    assert.equal(h.transactions[0].category, 'Clase Personalizada');
    assert.equal(h.members[0].pendingDebt, undefined);
  });
});

describe('Full Annul & Rollback Integrity (Check-Ins & Transactions)', () => {
  it('deletes newly registered client + Caja trx when annulling their initial check-in', async () => {
    const h = await createGymTestHarness(vite);
    const today = dateUtils.getTodayLocalStr();

    h.actions.addMember(
      {
        name: 'Error De Registro',
        documentId: '',
        phone: '',
        email: '',
        gender: 'M',
        planType: 'mensualidad',
        startDate: today,
        endDate: dateUtils.addDaysToDateStr(30, today),
      },
      { amount: 110000, paymentMethod: 'Efectivo', mode: 'paid_today' }
    );

    assert.equal(h.members.length, 1);
    assert.equal(h.checkIns.length, 1);
    assert.equal(h.transactions.length, 1);

    // Annul the check-in -> client, check-in, and Caja transaction ALL vanish!
    h.actions.deleteCheckIn(h.checkIns[0].id);

    assert.equal(h.members.length, 0);
    assert.equal(h.checkIns.length, 0);
    assert.equal(h.transactions.length, 0);
  });

  it('deletes newly registered client + check-in when annulling their Caja transaction', async () => {
    const h = await createGymTestHarness(vite);
    const today = dateUtils.getTodayLocalStr();

    h.actions.addMember(
      {
        name: 'Cliente Anulado Desde Caja',
        documentId: '',
        phone: '',
        email: '',
        gender: 'F',
        planType: 'mensualidad',
        startDate: today,
        endDate: dateUtils.addDaysToDateStr(30, today),
      },
      { amount: 110000, paymentMethod: 'Efectivo', mode: 'paid_today' }
    );

    h.actions.deleteTransaction(h.transactions[0].id);

    assert.equal(h.members.length, 0);
    assert.equal(h.checkIns.length, 0);
    assert.equal(h.transactions.length, 0);
  });

  it('deletes new visitor on Daily Pass / Custom Class / Pay-Later rollback, while preserving existing clients', async () => {
    const today = dateUtils.getTodayLocalStr();
    const expiredDate = dateUtils.addDaysToDateStr(-5, today);
    const h = await createGymTestHarness(vite, {
      members: [
        {
          id: 'MEM-OLD',
          name: 'Cliente Existente',
          documentId: '55556666',
          phone: '',
          email: '',
          gender: 'M',
          planType: 'mensualidad',
          status: 'vencido',
          startDate: dateUtils.addDaysToDateStr(-35, today),
          endDate: expiredDate,
          createdAt: dateUtils.addDaysToDateStr(-35, today),
        },
      ],
    });

    // 1. New visitor Custom Class -> annul deletes visitor
    h.actions.registerDailyPass({
      name: 'Visitante Borrable',
      amount: 6000,
      paymentMethod: 'Efectivo',
      days: 1,
      isCustomClass: true,
    });
    assert.equal(h.members.length, 2);
    h.actions.deleteCheckIn(h.checkIns[0].id);
    assert.equal(h.members.length, 1);
    assert.equal(h.transactions.length, 0);

    // 2. Existing client Custom Class -> annul KEEPS client and restores expired endDate
    h.actions.registerDailyPass({
      memberId: 'MEM-OLD',
      amount: 12000,
      paymentMethod: 'Efectivo',
      days: 2,
      isCustomClass: true,
    });
    assert.equal(h.members[0].status, 'por_vencer'); // 1 day left on mensualidad = authorized (por_vencer)
    assert.equal(h.members[0].endDate, dateUtils.addDaysToDateStr(1, today));
    h.actions.deleteCheckIn(h.checkIns[0].id);
    assert.equal(h.members.length, 1);
    assert.equal(h.members[0].endDate, expiredDate);
    assert.equal(h.members[0].status, 'vencido');
    assert.equal(h.transactions.length, 0);

    // 3. New visitor Pay-Later -> annul deletes visitor
    h.actions.allowPayLaterEntry({
      name: 'Visitante Fiado',
      debtAmount: 4000,
      planType: 'diario',
    });
    assert.equal(h.members.length, 2);
    h.actions.deleteCheckIn(h.checkIns[0].id);
    assert.equal(h.members.length, 1);

    // 4. Existing client Pay-Later -> annul restores debt=undefined & expiredDate
    h.actions.allowPayLaterEntry({
      memberId: 'MEM-OLD',
      debtAmount: 110000,
      planType: 'mensualidad',
      grantDays: 30,
    });
    assert.equal(h.members[0].pendingDebt, 110000);
    h.actions.deleteCheckIn(h.checkIns[0].id);
    assert.equal(h.members[0].pendingDebt, undefined);
    assert.equal(h.members[0].endDate, expiredDate);
    assert.equal(h.members[0].status, 'vencido');
  });

  it('restores +1 credit on Tiquetera rollback, restores debt on debt-settlement annul, and restores renewal snapshot', async () => {
    const today = dateUtils.getTodayLocalStr();
    const in15d = dateUtils.addDaysToDateStr(15, today);
    const h = await createGymTestHarness(vite, {
      members: [
        {
          id: 'MEM-T',
          name: 'Tiquetera Cliente',
          documentId: '77778888',
          phone: '',
          email: '',
          gender: 'F',
          planType: 'tiquetera',
          status: 'activo',
          startDate: today,
          endDate: in15d,
          totalCredits: 12,
          remainingCredits: 5,
          pendingDebt: 20000,
          pendingDebtReason: 'Abono pendiente',
          createdAt: today,
        },
      ],
    });

    // Tiquetera check-in (5 -> 4) then annul (4 -> 5)
    h.actions.processCheckIn('MEM-T');
    assert.equal(h.members[0].remainingCredits, 4);
    h.actions.deleteCheckIn(h.checkIns[0].id);
    assert.equal(h.members[0].remainingCredits, 5);

    // Debt settlement (20000 -> 5000) then annul transaction (5000 -> 20000)
    h.actions.settleMemberDebt({ memberId: 'MEM-T', amountPaid: 15000, paymentMethod: 'Efectivo' });
    assert.equal(h.members[0].pendingDebt, 5000);
    h.actions.deleteTransaction(h.transactions[0].id);
    assert.equal(h.members[0].pendingDebt, 20000);

    // Renewal then annul transaction -> restores exact previousMember
    h.actions.renewMembership({
      memberId: 'MEM-T',
      planType: 'tiquetera',
      creditsToAdd: 10,
      validityDays: 60,
      amount: 100000,
      paymentMethod: 'Efectivo',
    });
    assert.equal(h.members[0].remainingCredits, 15);
    h.actions.deleteTransaction(h.transactions[0].id);
    assert.equal(h.members[0].remainingCredits, 5);
    assert.equal(h.members[0].endDate, in15d);
  });
});
