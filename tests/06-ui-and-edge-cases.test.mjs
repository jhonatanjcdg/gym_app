import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  createGymTestHarness,
  createViteTestServer,
  installBrowserGlobals,
} from './helpers/testEnv.mjs';

let vite;
let GymProvider;
let DashboardView;
let CheckInTerminal;
let MembersView;
let FinancesView;
let PosView;
let RoutinesView;
let ClassesView;
let EquipmentView;
let AddMemberModal;
let RenewModal;
let DailyPassModal;
let SettleDebtModal;
let MemberDetailModal;
let CloudSyncModal;
let GymProfileModal;
let CashCloseModal;
let ConfirmModal;
let NumberInput;
let LoginScreen;
let seedData;
let excelUtils;
let dateUtils;

before(async () => {
  installBrowserGlobals();
  vite = await createViteTestServer();

  ({ GymProvider } = await vite.ssrLoadModule('/src/context/GymContext.tsx'));
  ({ DashboardView } = await vite.ssrLoadModule('/src/components/dashboard/DashboardView.tsx'));
  ({ CheckInTerminal } = await vite.ssrLoadModule('/src/components/checkin/CheckInTerminal.tsx'));
  ({ MembersView } = await vite.ssrLoadModule('/src/components/members/MembersView.tsx'));
  ({ FinancesView } = await vite.ssrLoadModule('/src/components/finances/FinancesView.tsx'));
  ({ PosView } = await vite.ssrLoadModule('/src/components/pos/PosView.tsx'));
  ({ RoutinesView } = await vite.ssrLoadModule('/src/components/routines/RoutinesView.tsx'));
  ({ ClassesView } = await vite.ssrLoadModule('/src/components/classes/ClassesView.tsx'));
  ({ EquipmentView } = await vite.ssrLoadModule('/src/components/equipment/EquipmentView.tsx'));
  ({ AddMemberModal } = await vite.ssrLoadModule('/src/components/members/AddMemberModal.tsx'));
  ({ RenewModal } = await vite.ssrLoadModule('/src/components/members/RenewModal.tsx'));
  ({ DailyPassModal } = await vite.ssrLoadModule('/src/components/daily-pass/DailyPassModal.tsx'));
  ({ SettleDebtModal } = await vite.ssrLoadModule('/src/components/members/SettleDebtModal.tsx'));
  ({ MemberDetailModal } = await vite.ssrLoadModule('/src/components/members/MemberDetailModal.tsx'));
  ({ CloudSyncModal } = await vite.ssrLoadModule('/src/components/sync/CloudSyncModal.tsx'));
  ({ GymProfileModal } = await vite.ssrLoadModule('/src/components/settings/GymProfileModal.tsx'));
  ({ CashCloseModal } = await vite.ssrLoadModule('/src/components/finances/CashCloseModal.tsx'));
  ({ ConfirmModal } = await vite.ssrLoadModule('/src/components/common/ConfirmModal.tsx'));
  ({ NumberInput } = await vite.ssrLoadModule('/src/components/common/NumberInput.tsx'));
  ({ LoginScreen } = await vite.ssrLoadModule('/src/components/auth/LoginScreen.tsx'));
  seedData = await vite.ssrLoadModule('/src/data/seedData.ts');
  excelUtils = await vite.ssrLoadModule('/src/utils/excel.ts');
  dateUtils = await vite.ssrLoadModule('/src/utils/dateUtils.ts');
});

after(async () => {
  await vite?.close();
});

const renderInsideGym = element =>
  renderToStaticMarkup(React.createElement(GymProvider, null, element));

describe('Full UI Smoke Render — All Refactored Views & Modals (Zero Runtime Crashes)', () => {
  it('renders every main module view cleanly with seed data', () => {
    installBrowserGlobals();
    const noop = () => {};

    const dashboardHtml = renderInsideGym(
      React.createElement(DashboardView, {
        onNavigateToCheckin: noop,
        onNavigateToMembers: noop,
        onNavigateToPos: noop,
        onOpenDailyPass: noop,
      })
    );
    assert.ok(dashboardHtml.includes('Inicio y Resumen del Gimnasio'));
    assert.ok(dashboardHtml.includes('Ingresos de Hoy'));

    const checkInHtml = renderInsideGym(React.createElement(CheckInTerminal));
    assert.ok(checkInHtml.includes('Asistencia y Entradas'));
    assert.ok(checkInHtml.includes('Historial de Entradas Confirmadas'));
    assert.ok(checkInHtml.includes('Dejar Pasar (Paga Después)'));

    const membersHtml = renderInsideGym(React.createElement(MembersView));
    assert.ok(membersHtml.includes('Clientes y Planes'));
    assert.ok(membersHtml.includes('Filtrar por Días'));

    const financesHtml = renderInsideGym(React.createElement(FinancesView));
    assert.ok(financesHtml.includes('Caja y Dinero'));
    assert.ok(financesHtml.includes('Clase Personalizada'));
    assert.ok(financesHtml.includes('Últimos 7 días'));

    const posHtml = renderInsideGym(React.createElement(PosView));
    assert.ok(posHtml.includes('Tienda y Ventas'));
    assert.ok(posHtml.includes('Cuenta de Venta'));

    const routinesHtml = renderInsideGym(React.createElement(RoutinesView));
    assert.ok(routinesHtml.includes('Rutinas de Entrenamiento'));

    const classesHtml = renderInsideGym(React.createElement(ClassesView));
    assert.ok(classesHtml.includes('Agenda de Clases Grupales'));

    const equipHtml = renderInsideGym(React.createElement(EquipmentView));
    assert.ok(equipHtml.includes('Mantenimiento'));
  });

  it('renders every refactored modal cleanly (open state)', () => {
    installBrowserGlobals();
    const noop = () => {};
    const sampleMember = {
      ...seedData.SEED_MEMBERS[0],
      pendingDebt: 24000,
      pendingDebtReason: 'Clase Personalizada pendiente',
    };

    const addHtml = renderInsideGym(
      React.createElement(AddMemberModal, { isOpen: true, onClose: noop })
    );
    assert.ok(addHtml.includes('Registrar Nuevo Cliente'));
    assert.ok(addHtml.includes('Confirmar entrada de hoy automáticamente'));
    assert.ok(addHtml.includes('Del Cuaderno'));

    const renewHtml = renderInsideGym(
      React.createElement(RenewModal, { isOpen: true, onClose: noop, member: sampleMember })
    );
    assert.ok(renewHtml.includes('Renovar'));

    const dailyHtml = renderInsideGym(
      React.createElement(DailyPassModal, { isOpen: true, onClose: noop })
    );
    assert.ok(dailyHtml.includes('Pase por Día'));
    assert.ok(dailyHtml.includes('Clase Personalizada'));
    assert.ok(dailyHtml.includes('4.000'));
    assert.ok(dailyHtml.includes('6.000'));

    const settleHtml = renderInsideGym(
      React.createElement(SettleDebtModal, { isOpen: true, onClose: noop, member: sampleMember })
    );
    assert.ok(settleHtml.includes('Cobrar Saldo Pendiente'));
    assert.ok(settleHtml.includes('24.000'));

    const detailHtml = renderInsideGym(
      React.createElement(MemberDetailModal, {
        isOpen: true,
        onClose: noop,
        member: sampleMember,
        onOpenRenew: noop,
      })
    );
    assert.ok(detailHtml.includes('Ficha del Cliente'));
    assert.ok(detailHtml.includes('Peso y Medidas'));

    const syncHtml = renderInsideGym(
      React.createElement(CloudSyncModal, { isOpen: true, onClose: noop })
    );
    assert.ok(syncHtml.includes('Respaldos y Seguridad'));
    assert.ok(syncHtml.includes('100% Offline'));

    const profileHtml = renderInsideGym(
      React.createElement(GymProfileModal, { isOpen: true, onClose: noop })
    );
    assert.ok(profileHtml.includes('Clase Personalizada'));
    assert.ok(profileHtml.includes('Quitar Botones de Producción y Prueba'));

    const closeHtml = renderInsideGym(
      React.createElement(CashCloseModal, { isOpen: true, onClose: noop })
    );
    assert.ok(closeHtml.includes('Cierre de Turno'));

    const confirmHtml = renderToStaticMarkup(
      React.createElement(ConfirmModal, {
        isOpen: true,
        onClose: noop,
        onConfirm: noop,
        title: 'Confirmar Prueba',
        message: 'Mensaje de verificación',
      })
    );
    assert.ok(confirmHtml.includes('Confirmar Prueba'));

    const loginHtml = renderInsideGym(React.createElement(LoginScreen));
    assert.ok(loginHtml.length > 50);

    const numInputHtml = renderToStaticMarkup(
      React.createElement(NumberInput, {
        value: 5,
        onValueChange: noop,
        min: 1,
      })
    );
    assert.ok(numInputHtml.includes('type="text"'));
    assert.ok(numInputHtml.includes('inputMode="numeric"') || numInputHtml.includes('inputmode="numeric"'));
    assert.ok(numInputHtml.includes('value="5"'));
  });

  it('renders cleanly even with an empty production database (0 members, 0 checkIns, 0 transactions)', () => {
    const { localStorage } = installBrowserGlobals();
    localStorage.setItem('titan_pulse_gym_production_cleared', 'true');
    localStorage.setItem('titan_pulse_gym_members', '[]');
    localStorage.setItem('titan_pulse_gym_checkins', '[]');
    localStorage.setItem('titan_pulse_gym_transactions', '[]');
    localStorage.setItem('titan_pulse_gym_products', '[]');
    localStorage.setItem('titan_pulse_gym_routines', '[]');
    localStorage.setItem('titan_pulse_gym_classes', '[]');
    localStorage.setItem('titan_pulse_gym_equipment', '[]');

    const noop = () => {};
    assert.ok(
      renderInsideGym(
        React.createElement(DashboardView, {
          onNavigateToCheckin: noop,
          onNavigateToMembers: noop,
          onNavigateToPos: noop,
          onOpenDailyPass: noop,
        })
      ).includes('Inicio y Resumen del Gimnasio')
    );
    assert.ok(renderInsideGym(React.createElement(CheckInTerminal)).includes('Selecciona un Cliente'));
    assert.ok(renderInsideGym(React.createElement(MembersView)).includes('0 registrados'));
    assert.ok(renderInsideGym(React.createElement(FinancesView)).includes('Caja y Dinero'));
    assert.ok(renderInsideGym(React.createElement(PosView)).includes('0 productos'));
  });
});

describe('Edge Cases: Legacy Rollbacks, Invalid Freezes, Seed Data Purity & JSON Backup Validation', () => {
  it('handles legacy check-in rollbacks created before rollback metadata existed', async () => {
    const today = dateUtils.getTodayLocalStr();
    const h = await createGymTestHarness(vite, {
      members: [
        {
          id: 'MEM-LEG-TIQ',
          name: 'Legacy Tiquetera',
          documentId: '44445555',
          phone: '',
          email: '',
          gender: 'M',
          planType: 'tiquetera',
          status: 'activo',
          startDate: today,
          endDate: dateUtils.addDaysToDateStr(30, today),
          totalCredits: 10,
          remainingCredits: 4,
          createdAt: today,
        },
        {
          id: 'MEM-LEG-DEBT',
          name: 'Legacy Fiado',
          documentId: '66667777',
          phone: '',
          email: '',
          gender: 'F',
          planType: 'diario',
          status: 'activo',
          startDate: today,
          endDate: today,
          pendingDebt: 20000,
          pendingDebtReason: 'Fiado antiguo',
          createdAt: today,
        },
      ],
      checkIns: [
        {
          id: 'CHK-LEG-1',
          memberId: 'MEM-LEG-TIQ',
          memberName: 'Legacy Tiquetera',
          documentId: '44445555',
          planType: 'tiquetera',
          timestamp: new Date().toISOString(),
          status: 'permitido',
          reason: 'Entrada registrada.',
        },
        {
          id: 'CHK-LEG-2',
          memberId: 'MEM-LEG-DEBT',
          memberName: 'Legacy Fiado',
          documentId: '66667777',
          planType: 'diario',
          timestamp: new Date().toISOString(),
          status: 'permitido',
          reason: '🤝 INGRESO AUTORIZADO (PAGA DESPUÉS): Saldo pendiente $20.000',
        },
      ],
    });

    // Legacy tiquetera rollback restores +1 credit (4 -> 5)
    h.actions.deleteCheckIn('CHK-LEG-1');
    assert.equal(h.members.find(m => m.id === 'MEM-LEG-TIQ').remainingCredits, 5);

    // Legacy pay-later rollback clears parsed $20.000 debt
    h.actions.deleteCheckIn('CHK-LEG-2');
    assert.equal(h.members.find(m => m.id === 'MEM-LEG-DEBT').pendingDebt, undefined);
  });

  it('prevents freezing expired plans and daily passes', async () => {
    const today = dateUtils.getTodayLocalStr();
    const h = await createGymTestHarness(vite, {
      members: [
        {
          id: 'MEM-EXP',
          name: 'Vencido',
          documentId: '',
          phone: '',
          email: '',
          gender: 'M',
          planType: 'mensualidad',
          status: 'vencido',
          startDate: dateUtils.addDaysToDateStr(-40, today),
          endDate: dateUtils.addDaysToDateStr(-5, today),
          createdAt: dateUtils.addDaysToDateStr(-40, today),
        },
        {
          id: 'MEM-DAY',
          name: 'Diario Hoy',
          documentId: '',
          phone: '',
          email: '',
          gender: 'F',
          planType: 'diario',
          status: 'activo',
          startDate: today,
          endDate: today,
          createdAt: today,
        },
      ],
    });

    h.actions.freezeMembership('MEM-EXP');
    assert.equal(h.members.find(m => m.id === 'MEM-EXP').status, 'vencido');

    h.actions.freezeMembership('MEM-DAY');
    assert.equal(h.members.find(m => m.id === 'MEM-DAY').status, 'activo');
  });

  it('guarantees seed data has ZERO external internet URLs (100% offline compliance)', () => {
    const raw = JSON.stringify({
      members: seedData.SEED_MEMBERS,
      products: seedData.SEED_PRODUCTS,
      classes: seedData.SEED_CLASSES,
      equipment: seedData.SEED_EQUIPMENT,
    });
    assert.equal(raw.includes('http://'), false);
    assert.equal(raw.includes('https://'), false);
  });

  it('validates JSON backup parsing (accepts valid backup, rejects invalid structure)', async () => {
    const validFile = new File(
      [JSON.stringify({ members: [], transactions: [], checkIns: [], version: '1.1.0' })],
      'backup.json',
      { type: 'application/json' }
    );
    const parsed = await excelUtils.parseJsonBackup(validFile);
    assert.ok(Array.isArray(parsed.members));
    assert.ok(Array.isArray(parsed.transactions));

    const badFile = new File([JSON.stringify({ hello: 'world' })], 'bad.json', {
      type: 'application/json',
    });
    await assert.rejects(() => excelUtils.parseJsonBackup(badFile));
  });

  it('sanitizes legacy denied/unregistered checkIns automatically on startup load', async () => {
    const { localStorage } = installBrowserGlobals();
    localStorage.setItem(
      'titan_pulse_gym_checkins',
      JSON.stringify([
        { id: 'C1', memberId: 'UNKNOWN', memberName: 'No Reg', documentId: 'abc', planType: 'mensualidad', timestamp: new Date().toISOString(), status: 'denegado' },
        { id: 'C2', memberId: 'INVALID', memberName: 'Invalido', documentId: '12', planType: 'mensualidad', timestamp: new Date().toISOString(), status: 'denegado' },
        { id: 'C3', memberId: 'MEM-1', memberName: 'Vencido', documentId: '1234', planType: 'mensualidad', timestamp: new Date().toISOString(), status: 'denegado' },
        { id: 'C4', memberId: 'MEM-2', memberName: 'Autorizado', documentId: '5678', planType: 'mensualidad', timestamp: new Date().toISOString(), status: 'permitido' },
      ])
    );

    const { useGymDataState } = await vite.ssrLoadModule('/src/context/gym/useGymDataState.ts');
    let captured;
    function Capture() {
      captured = useGymDataState();
      return null;
    }
    renderToStaticMarkup(React.createElement(Capture));
    assert.equal(captured.checkIns.length, 1);
    assert.equal(captured.checkIns[0].id, 'C4');
  });

  it('generates valid 80mm thermal receipts for membership, POS sale, transaction and cash close', async () => {
    installBrowserGlobals();
    const writtenHtml = [];
    globalThis.document.createElement = () => ({
      style: {},
      setAttribute: () => {},
      click: () => {},
      contentWindow: {
        focus: () => {},
        print: () => {},
        document: {
          open: () => {},
          write: html => writtenHtml.push(html),
          close: () => {},
        },
      },
    });

    const receipts = await vite.ssrLoadModule('/src/utils/thermalReceipt.ts');
    const { DEFAULT_GYM_PROFILE } = await vite.ssrLoadModule('/src/config/storageKeys.ts');
    const member = seedData.SEED_MEMBERS[0];

    receipts.printMembershipTicket({
      member,
      transaction: {
        id: 'TRX-1',
        receiptNumber: 'CLS-123456',
        date: new Date().toISOString(),
        type: 'ingreso',
        category: 'Clase Personalizada',
        amount: 18000,
        paymentMethod: 'Efectivo',
        description: 'Clase Personalizada (3 días)',
      },
      gymConfig: DEFAULT_GYM_PROFILE,
    });

    receipts.printPosSaleTicket({
      items: [{ product: seedData.SEED_PRODUCTS[0], quantity: 2 }],
      total: seedData.SEED_PRODUCTS[0].price * 2,
      paymentMethod: 'Efectivo',
      receiptNumber: 'POS-999999',
      customerName: member.name,
      gymConfig: DEFAULT_GYM_PROFILE,
    });

    receipts.printCashCloseTicket({
      record: {
        id: 'CIERRE-1',
        date: new Date().toISOString(),
        cashierName: 'Turno 1',
        initialBase: 100000,
        incomeCash: 50000,
        incomeTransf: 20000,
        incomeCard: 0,
        totalExpenses: 10000,
        expectedCashInDrawer: 140000,
        countedCashInDrawer: 140000,
        difference: 0,
      },
      gymConfig: DEFAULT_GYM_PROFILE,
    });

    assert.equal(writtenHtml.length, 3);
    assert.ok(writtenHtml[0].includes('CLS-123456'));
    assert.ok(writtenHtml[0].includes('TITAN PULSE GYM'));
    assert.ok(writtenHtml[1].includes('POS-999999'));
    assert.ok(writtenHtml[2].includes('140.000'));
  });
});
