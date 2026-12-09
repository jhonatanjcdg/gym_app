import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  createGymTestHarness,
  createViteTestServer,
  installBrowserGlobals,
  runHookOnce,
} from './helpers/testEnv.mjs';

let vite;
let storageKeys;
let useGymProfileMod;
let useThemeAndAudioMod;
let useAuthMod;
let cloudSyncMod;

before(async () => {
  installBrowserGlobals();
  vite = await createViteTestServer();
  storageKeys = await vite.ssrLoadModule('/src/config/storageKeys.ts');
  useGymProfileMod = await vite.ssrLoadModule('/src/context/gym/useGymProfile.ts');
  useThemeAndAudioMod = await vite.ssrLoadModule('/src/context/gym/useThemeAndAudio.ts');
  useAuthMod = await vite.ssrLoadModule('/src/context/gym/useAuth.ts');
  cloudSyncMod = await vite.ssrLoadModule('/src/services/cloudSync.ts');
});

after(async () => {
  await vite?.close();
});

describe('POS Store, Finances, Routines, Classes & Equipment', () => {
  it('deducts inventory stock on POS sale and restores exact stock when transaction is annulled', async () => {
    const h = await createGymTestHarness(vite, {
      products: [
        {
          id: 'PRD-1',
          name: 'Agua 600ml',
          category: 'Bebidas',
          price: 3000,
          cost: 1500,
          stock: 10,
          minStock: 3,
          sku: 'AG-01',
        },
        {
          id: 'PRD-2',
          name: 'Proteína Scoop',
          category: 'Suplementos',
          price: 8000,
          cost: 4000,
          stock: 5,
          minStock: 2,
          sku: 'PR-01',
        },
      ],
    });

    h.actions.sellProducts(
      [
        { product: h.products[0], quantity: 2 },
        { product: h.products[1], quantity: 1 },
      ],
      'Efectivo',
      'Carlos'
    );

    assert.equal(h.products.find(p => p.id === 'PRD-1').stock, 8);
    assert.equal(h.products.find(p => p.id === 'PRD-2').stock, 4);
    assert.equal(h.transactions.length, 1);
    assert.equal(h.transactions[0].amount, 14000);
    assert.equal(h.transactions[0].category, 'Tienda');

    // Annul POS sale -> stock restored cleanly!
    h.actions.deleteTransaction(h.transactions[0].id);
    assert.equal(h.products.find(p => p.id === 'PRD-1').stock, 10);
    assert.equal(h.products.find(p => p.id === 'PRD-2').stock, 5);
    assert.equal(h.transactions.length, 0);
  });

  it('rejects <= 0 custom transactions and logs valid income/expenses', async () => {
    const h = await createGymTestHarness(vite);

    h.actions.addTransaction({
      date: new Date().toISOString(),
      type: 'gasto',
      category: 'Mantenimiento',
      amount: 0,
      paymentMethod: 'Efectivo',
      description: 'Inválido',
    });
    assert.equal(h.transactions.length, 0);

    h.actions.addTransaction({
      date: new Date().toISOString(),
      type: 'gasto',
      category: 'Mantenimiento',
      amount: 45000,
      paymentMethod: 'Efectivo',
      description: 'Lubricación caminadoras',
    });
    assert.equal(h.transactions.length, 1);
    assert.match(h.transactions[0].receiptNumber, /^GAS-/);
  });

  it('enforces group class capacity, enroll/unenroll, routines CRUD & equipment CRUD', async () => {
    const h = await createGymTestHarness(vite);

    // Group class with capacity 2
    h.actions.addGroupClass({
      name: 'CrossFit 6AM',
      category: 'CrossFit',
      trainer: 'Coach Leo',
      dayOfWeek: 1,
      dayName: 'Lunes',
      startTime: '06:00',
      endTime: '07:00',
      room: 'Box 1',
      capacity: 2,
      color: '#f97316',
    });
    const clsId = h.classes[0].id;

    assert.equal(h.actions.toggleEnrollClass(clsId, 'M1'), true);
    assert.equal(h.actions.toggleEnrollClass(clsId, 'M2'), true);
    // Over capacity blocked!
    assert.equal(h.actions.toggleEnrollClass(clsId, 'M3'), false);
    assert.equal(h.classes[0].enrolledMemberIds.length, 2);
    // Unenroll M1 frees slot for M3
    assert.equal(h.actions.toggleEnrollClass(clsId, 'M1'), false);
    assert.equal(h.actions.toggleEnrollClass(clsId, 'M3'), true);
    assert.deepEqual(h.classes[0].enrolledMemberIds, ['M2', 'M3']);

    // Routines create -> update -> delete
    h.actions.saveRoutine({
      id: 'ROU-1',
      memberId: 'M1',
      memberName: 'Ana',
      name: 'Fuerza Base',
      goal: 'Fuerza',
      days: [{ dayName: 'Día 1', exercises: [] }],
      assignedBy: 'Coach',
      assignedAt: '2026-11-29',
    });
    assert.equal(h.routines.length, 1);
    h.actions.saveRoutine({ ...h.routines[0], name: 'Fuerza Avanzada' });
    assert.equal(h.routines.length, 1);
    assert.equal(h.routines[0].name, 'Fuerza Avanzada');
    h.actions.deleteRoutine('ROU-1');
    assert.equal(h.routines.length, 0);

    // Equipment CRUD
    h.actions.addEquipment({
      name: 'Caminadora Pro',
      category: 'Cardio',
      status: 'Operativo',
      serialNumber: 'SN-100',
      lastMaintenanceDate: '2026-10-01',
      nextMaintenanceDate: '2026-12-01',
    });
    const eqId = h.equipment[0].id;
    h.actions.updateEquipment(eqId, { status: 'En mantenimiento' });
    assert.equal(h.equipment[0].status, 'En mantenimiento');
    h.actions.deleteEquipment(eqId);
    assert.equal(h.equipment.length, 0);
  });
});

describe('Settings Persistence, Price Migration, Auth & Offline Sync', () => {
  it('migrates legacy unmodified $20.000 daily pass -> $4.000 & $6.000 while preserving custom prices', () => {
    const { localStorage } = installBrowserGlobals();

    // Case A: legacy default $20.000 without priceDefaultsVersion
    localStorage.setItem(
      storageKeys.STORAGE_KEYS.gymProfile,
      JSON.stringify({ name: 'GYM VIEJO', defaultDailyPassPrice: 20000 })
    );
    const resLegacy = runHookOnce(() => useGymProfileMod.useGymProfile(() => {}));
    assert.equal(resLegacy.gymProfile.defaultDailyPassPrice, 4000);
    assert.equal(resLegacy.gymProfile.defaultCustomClassPrice, 6000);
    assert.equal(resLegacy.gymProfile.priceDefaultsVersion, 2);

    // Case B: owner already set custom $7.500 daily pass -> must NOT be overwritten
    localStorage.setItem(
      storageKeys.STORAGE_KEYS.gymProfile,
      JSON.stringify({ name: 'GYM CUSTOM', defaultDailyPassPrice: 7500 })
    );
    const resCustom = runHookOnce(() => useGymProfileMod.useGymProfile(() => {}));
    assert.equal(resCustom.gymProfile.defaultDailyPassPrice, 7500);
    assert.equal(resCustom.gymProfile.defaultCustomClassPrice, 6000);
  });

  it('persists disabled sound & light theme across app restarts', () => {
    const { localStorage } = installBrowserGlobals();

    // Simulate user disabling sound and switching to light theme
    localStorage.setItem(storageKeys.STORAGE_KEYS.soundEnabled, 'false');
    localStorage.setItem(storageKeys.STORAGE_KEYS.theme, 'light');

    const restored = runHookOnce(() => useThemeAndAudioMod.useThemeAndAudio());
    assert.equal(restored.soundEnabled, false);
    assert.equal(restored.theme, 'light');
  });

  it('verifies default password login and rejects invalid password in useAuth', async () => {
    installBrowserGlobals();
    const auth = runHookOnce(() => useAuthMod.useAuth());
    assert.equal(auth.isAuthenticated, true); // disabled by default
    assert.equal(await auth.login('admin123'), true);
    assert.equal(await auth.login('incorrecta'), false);
  });

  it('operates 100% offline in cloudSync without throwing errors', async () => {
    installBrowserGlobals({ onLine: false });
    const samplePayload = {
      members: [],
      transactions: [],
      checkIns: [],
      products: [],
      equipment: [],
      anthropometry: [],
      routines: [],
      classes: [],
      exportDate: new Date().toISOString(),
      version: '1.1.0',
    };

    const localRes = await cloudSyncMod.executeCloudSync(samplePayload, {
      autoSync: true,
      syncIntervalMinutes: 3,
      provider: 'local_disk',
    });
    assert.equal(localRes.success, true);

    // External cloud while offline gracefully marks offlineOnly without failing
    const offlineCloudRes = await cloudSyncMod.executeCloudSync(samplePayload, {
      autoSync: true,
      syncIntervalMinutes: 3,
      provider: 'webhook',
      endpointUrl: 'https://example.invalid/backup',
    });
    assert.equal(offlineCloudRes.success, true);
    assert.equal(offlineCloudRes.offlineOnly, true);
  });
});
