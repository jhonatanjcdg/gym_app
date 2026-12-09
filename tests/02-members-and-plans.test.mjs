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

describe('Members CRUD, Optional Cédula, Notebook Mode & Auto Check-In', () => {
  it('creates a paid-today Mensualidad, logs Caja income, and auto-confirms attendance', async () => {
    const h = await createGymTestHarness(vite);
    const today = dateUtils.getTodayLocalStr();
    const endDate = dateUtils.addDaysToDateStr(30, today);

    const member = h.actions.addMember(
      {
        name: 'Andrés Felipe Castro',
        documentId: '1012345678',
        phone: '3001112233',
        email: '',
        gender: 'M',
        planType: 'mensualidad',
        startDate: today,
        endDate,
      },
      { amount: 110000, paymentMethod: 'Efectivo', mode: 'paid_today' }
    );

    assert.equal(h.members.length, 1);
    assert.equal(member.status, 'activo');
    assert.equal(h.transactions.length, 1);
    assert.equal(h.transactions[0].amount, 110000);
    assert.equal(h.transactions[0].category, 'Membresía');
    assert.equal(h.transactions[0].rollback?.kind, 'new_member');
    assert.equal(h.transactions[0].rollback?.createdNewMember, true);

    // Auto-confirmed in attendance history!
    assert.equal(h.checkIns.length, 1);
    assert.equal(h.checkIns[0].memberId, member.id);
    assert.equal(h.checkIns[0].status, 'permitido');
    assert.equal(h.checkIns[0].rollback?.kind, 'new_member');
    assert.equal(h.checkIns[0].rollback?.createdNewMember, true);
    assert.equal(h.checkIns[0].rollback?.transactionId, h.transactions[0].id);
  });

  it('creates a new Tiquetera with autoCheckIn and immediately deducts 1 credit for today', async () => {
    const h = await createGymTestHarness(vite);
    const today = dateUtils.getTodayLocalStr();

    const member = h.actions.addMember(
      {
        name: 'Laura Salazar',
        documentId: '',
        phone: '',
        email: '',
        gender: 'F',
        planType: 'tiquetera',
        startDate: today,
        endDate: dateUtils.addDaysToDateStr(60, today),
        totalCredits: 12,
        remainingCredits: 12,
      },
      { amount: 120000, paymentMethod: 'Transferencia / Nequi / Daviplata', mode: 'paid_today', autoCheckIn: true }
    );

    assert.equal(member.remainingCredits, 11);
    assert.equal(member.totalCredits, 12);
    assert.equal(h.checkIns.length, 1);
    assert.equal(h.checkIns[0].remainingCredits, 11);
    assert.equal(h.transactions.length, 1);
    assert.equal(h.transactions[0].planStartDate, today);
    assert.equal(h.transactions[0].planEndDate, dateUtils.addDaysToDateStr(60, today));
    assert.equal(h.transactions[0].planCredits, 12);
    assert.equal(h.transactions[0].memberName, 'Laura Salazar');

    // Duplicate name (case/accent/space-insensitive) MUST be rejected
    const dup = h.actions.addMember({
      name: '  laura   salazár ',
      documentId: '123456',
      phone: '',
      email: '',
      gender: 'F',
      planType: 'tiquetera',
      startDate: today,
      endDate: dateUtils.addDaysToDateStr(60, today),
      totalCredits: 12,
      remainingCredits: 12,
    });
    assert.equal(dup.id, member.id);
    assert.equal(h.members.length, 1);
  });

  it('allows multiple clients without cédula while blocking duplicate non-empty cédulas', async () => {
    const h = await createGymTestHarness(vite);
    const today = dateUtils.getTodayLocalStr();
    const endDate = dateUtils.addDaysToDateStr(30, today);

    h.actions.addMember({
      name: 'Cliente Sin Cedula 1',
      documentId: '',
      phone: '',
      email: '',
      gender: 'M',
      planType: 'mensualidad',
      startDate: today,
      endDate,
    });
    h.actions.addMember({
      name: 'Cliente Sin Cedula 2',
      documentId: '   ',
      phone: '',
      email: '',
      gender: 'F',
      planType: 'mensualidad',
      startDate: today,
      endDate,
    });
    assert.equal(h.members.length, 2);

    // Register with cédula
    h.actions.addMember({
      name: 'Pedro Uno',
      documentId: '99887766',
      phone: '',
      email: '',
      gender: 'M',
      planType: 'mensualidad',
      startDate: today,
      endDate,
    });
    assert.equal(h.members.length, 3);

    // Duplicate cédula must be rejected
    h.clearToasts();
    h.actions.addMember({
      name: 'Pedro Duplicado',
      documentId: '99887766',
      phone: '',
      email: '',
      gender: 'M',
      planType: 'mensualidad',
      startDate: today,
      endDate,
    });
    assert.equal(h.members.length, 3);
    assert.ok(h.toasts.some(t => t.type === 'error' && t.title.includes('Cédula')));
  });

  it('supports Notebook Migration ("Del Cuaderno"): $0 in today cash & no auto check-in by default', async () => {
    const h = await createGymTestHarness(vite);
    const today = dateUtils.getTodayLocalStr();

    const member = h.actions.addMember(
      {
        name: 'Socio Del Cuaderno',
        documentId: '',
        phone: '',
        email: '',
        gender: 'M',
        planType: 'tiquetera',
        startDate: dateUtils.addDaysToDateStr(-10, today),
        endDate: dateUtils.addDaysToDateStr(20, today),
        totalCredits: 12,
        remainingCredits: 7,
      },
      { amount: 120000, paymentMethod: 'Efectivo', mode: 'already_paid_notebook' }
    );

    assert.equal(h.members.length, 1);
    assert.equal(member.remainingCredits, 7); // NOT deducted!
    assert.equal(h.transactions.length, 0); // $0 added to today's cash!
    assert.equal(h.checkIns.length, 0); // NOT checked in automatically!
  });

  it('supports Pay-Later on new client with partial abono + customizable debt settlement', async () => {
    const h = await createGymTestHarness(vite);
    const today = dateUtils.getTodayLocalStr();

    const member = h.actions.addMember(
      {
        name: 'Karen Bolaños',
        documentId: '',
        phone: '3105554433',
        email: '',
        gender: 'F',
        planType: 'mensualidad',
        startDate: today,
        endDate: dateUtils.addDaysToDateStr(30, today),
      },
      {
        amount: 110000,
        paymentMethod: 'Efectivo',
        mode: 'pay_later',
        paidNowAmount: 30000,
        pendingNote: 'Paga el viernes',
      }
    );

    assert.equal(h.transactions.length, 1);
    assert.equal(h.transactions[0].amount, 30000);
    assert.equal(member.pendingDebt, 80000);
    assert.equal(h.checkIns.length, 1);

    // Custom partial abono of $25.000
    h.actions.settleMemberDebt({
      memberId: member.id,
      amountPaid: 25000,
      paymentMethod: 'Transferencia / Nequi / Daviplata',
      note: 'Abono Nequi',
    });

    assert.equal(h.members[0].pendingDebt, 55000);
    assert.equal(h.transactions.length, 2);
    assert.equal(h.transactions[0].amount, 25000);

    // Settle remaining $55.000 completely
    h.actions.settleMemberDebt({
      memberId: member.id,
      amountPaid: 55000,
      paymentMethod: 'Efectivo',
    });

    assert.equal(h.members[0].pendingDebt, undefined);
    assert.equal(h.members[0].pendingDebtReason, undefined);
    assert.equal(h.transactions.length, 3);
    assert.equal(h.transactions[0].amount, 55000);
  });

  it('renews active plans without losing remaining days and handles freeze/resume & anthropometry', async () => {
    const today = dateUtils.getTodayLocalStr();
    const in10d = dateUtils.addDaysToDateStr(10, today);
    const h = await createGymTestHarness(vite, {
      members: [
        {
          id: 'MEM-ACTIVE',
          name: 'Carlos Activo',
          documentId: '11112222',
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
          id: 'MEM-EXPIRED',
          name: 'Ana Vencida',
          documentId: '33334444',
          phone: '',
          email: '',
          gender: 'F',
          planType: 'mensualidad',
          status: 'vencido',
          startDate: dateUtils.addDaysToDateStr(-40, today),
          endDate: dateUtils.addDaysToDateStr(-10, today),
          createdAt: dateUtils.addDaysToDateStr(-40, today),
        },
      ],
    });

    // Renew active member (+30d from in10d => +40d from today!)
    h.actions.renewMembership({
      memberId: 'MEM-ACTIVE',
      planType: 'mensualidad',
      durationDays: 30,
      amount: 110000,
      paymentMethod: 'Efectivo',
    });
    assert.equal(h.members.find(m => m.id === 'MEM-ACTIVE').endDate, dateUtils.addDaysToDateStr(40, today));

    // Renew expired member with payLater partial abono (+30d from today)
    h.actions.renewMembership({
      memberId: 'MEM-EXPIRED',
      planType: 'mensualidad',
      durationDays: 30,
      amount: 110000,
      paymentMethod: 'Efectivo',
      payLater: true,
      paidNowAmount: 40000,
      pendingNote: 'Resta 70k',
    });
    const renewedAna = h.members.find(m => m.id === 'MEM-EXPIRED');
    assert.equal(renewedAna.endDate, dateUtils.addDaysToDateStr(30, today));
    assert.equal(renewedAna.pendingDebt, 70000);
    assert.equal(renewedAna.status, 'activo');

    // Freeze & resume active member
    h.actions.freezeMembership('MEM-ACTIVE', 'Viaje de trabajo');
    assert.equal(h.members.find(m => m.id === 'MEM-ACTIVE').status, 'congelado');
    h.actions.resumeMembership('MEM-ACTIVE');
    assert.equal(h.members.find(m => m.id === 'MEM-ACTIVE').status, 'activo');
    assert.equal(h.members.find(m => m.id === 'MEM-ACTIVE').endDate, dateUtils.addDaysToDateStr(41, today));

    // Anthropometry
    const prevChanges = h.localChanges;
    h.actions.addAnthropometry({
      memberId: 'MEM-ACTIVE',
      date: today,
      weightKg: 75,
      heightCm: 175,
      bodyFatPct: 16,
      muscleMassKg: 38,
      waistCm: 80,
      chestCm: 100,
      hipsCm: 96,
      armCm: 36,
      thighCm: 56,
    });
    assert.equal(h.anthropometry.length, 1);
    assert.equal(h.anthropometry[0].bmi, 24.5);
    assert.ok(h.localChanges > prevChanges);
  });
});
