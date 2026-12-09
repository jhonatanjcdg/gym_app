const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const assert = require('assert');

// Isolate userData and home directory so E2E tests NEVER touch real gym data
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'titan-gym-e2e-'));
const tmpUserData = path.join(tmpRoot, 'userData');
const tmpHome = path.join(tmpRoot, 'home');
fs.mkdirSync(tmpUserData, { recursive: true });
fs.mkdirSync(tmpHome, { recursive: true });

app.setPath('userData', tmpUserData);
app.setPath('home', tmpHome);

const { registerBackupIpcHandlers } = require('../electron/ipcHandlers.cjs');

const consoleErrors = [];
let passed = 0;
let failed = 0;

function cleanupAndExit(code) {
  try {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  } catch {
    // ignore Windows temp lock on exit
  }
  app.exit(code);
}

async function runStep(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  ✔ ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  ✖ ${name}`);
    console.error(`    ${err && err.stack ? err.stack : err}`);
  }
}

app.whenReady().then(async () => {
  registerBackupIpcHandlers();

  const win = new BrowserWindow({
    width: 1366,
    height: 900,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, '../electron/preload.cjs'),
    },
  });

  win.webContents.on('console-message', event => {
    if (event.level === 'error') {
      consoleErrors.push(event.message);
    }
  });

  win.webContents.on('render-process-gone', (_e, details) => {
    consoleErrors.push(`Renderer crashed: ${JSON.stringify(details)}`);
  });

  const evalPage = code => win.webContents.executeJavaScript(code, true);

  const waitForText = async (needle, timeoutMs = 5000) => {
    const start = Date.now();
    const lowerNeedle = needle.toLowerCase();
    while (Date.now() - start < timeoutMs) {
      const ok = await evalPage(
        `document.body.innerText.toLowerCase().includes(${JSON.stringify(lowerNeedle)})`
      );
      if (ok) return true;
      await new Promise(r => setTimeout(r, 80));
    }
    throw new Error(`Timeout waiting for text: "${needle}"`);
  };

  const clickButtonByText = async (textFragment, scopeSelector = 'body') => {
    const lowerFrag = textFragment.toLowerCase();
    const clicked = await evalPage(`(() => {
      const root = document.querySelector(${JSON.stringify(scopeSelector)}) || document.body;
      const btns = Array.from(root.querySelectorAll('button'));
      const target = btns.find(b => !b.disabled && b.innerText && b.innerText.toLowerCase().includes(${JSON.stringify(lowerFrag)}));
      if (!target) return false;
      target.click();
      return true;
    })()`);
    if (!clicked) {
      throw new Error(`Button containing "${textFragment}" not found inside "${scopeSelector}"`);
    }
    await new Promise(r => setTimeout(r, 150));
  };

  const MODAL_SEL = '.fixed.inset-0:not(.modal-backdrop)';

  /** Clicks a button strictly inside the topmost open Modal overlay. */
  const clickModalButton = async textFragment => {
    const lowerFrag = textFragment.toLowerCase();
    const clicked = await evalPage(`(() => {
      const modals = Array.from(document.querySelectorAll(${JSON.stringify(MODAL_SEL)}));
      const activeModal = modals[modals.length - 1];
      if (!activeModal) return false;
      const btns = Array.from(activeModal.querySelectorAll('button'));
      const target = btns.find(b => !b.disabled && b.innerText && b.innerText.toLowerCase().includes(${JSON.stringify(lowerFrag)}));
      if (!target) return false;
      target.click();
      return true;
    })()`);
    if (!clicked) {
      throw new Error(`Modal button containing "${textFragment}" not found`);
    }
    await new Promise(r => setTimeout(r, 150));
  };

  const setInputValue = async (selector, value, inModal = false) => {
    const ok = await evalPage(`(() => {
      let root = document;
      if (${Boolean(inModal)}) {
        const modals = Array.from(document.querySelectorAll(${JSON.stringify(MODAL_SEL)}));
        root = modals[modals.length - 1] || document;
      }
      const el = root.querySelector(${JSON.stringify(selector)});
      if (!el) return false;
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      el.focus();
      setter.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    if (!ok) throw new Error(`Input not found: ${selector}`);
    await new Promise(r => setTimeout(r, 100));
  };

  await win.loadFile(path.join(__dirname, '../dist/index.html'));
  await waitForText('Inicio y Resumen del Gimnasio');

  console.log('\n▶ Electron Real Chromium E2E Tests (dist/index.html + preload + IPC)');

  // 1. All 8 sidebar modules render cleanly
  await runStep('1. Navigation across all 8 sidebar modules with zero crashes', async () => {
    const tabs = [
      { label: 'Asistencia y Entradas', expect: 'Historial de Entradas Confirmadas' },
      { label: 'Clientes y Planes', expect: 'Registrar Nuevo Cliente' },
      { label: 'Tienda y Ventas', expect: 'Cuenta de Venta' },
      { label: 'Caja y Dinero', expect: 'Resumen de Caja' },
      { label: 'Rutinas', expect: 'Rutinas de Entrenamiento' },
      { label: 'Clases Grupales', expect: 'Agenda de Clases Grupales' },
      { label: 'Máquinas y Equipos', expect: 'Mantenimiento' },
      { label: 'Inicio y Resumen', expect: 'Inicio y Resumen del Gimnasio' },
    ];
    for (const tab of tabs) {
      await clickButtonByText(tab.label, 'aside');
      await waitForText(tab.expect);
    }
  });

  // 2. Sound toggle + Light Mode persistence across real full Chromium reload
  await runStep('2. Sound disabled & Light Mode persist cleanly after full window reload', async () => {
    const toggled = await evalPage(`(() => {
      const soundBtn = document.querySelector('button[aria-label="Alternar sonido"]');
      const themeBtn = document.querySelector('button[aria-label="Cambiar tema"]');
      if (!soundBtn || !themeBtn) return false;
      soundBtn.click();
      themeBtn.click();
      return true;
    })()`);
    assert.strictEqual(toggled, true, 'Header sound/theme buttons not found');
    await new Promise(r => setTimeout(r, 200));

    const beforeReload = await evalPage(`({
      theme: localStorage.getItem('titan_gym_theme'),
      sound: localStorage.getItem('titan_gym_sound_enabled'),
      hasLightClass: document.documentElement.classList.contains('light')
    })`);
    assert.strictEqual(beforeReload.theme, 'light');
    assert.strictEqual(beforeReload.sound, 'false');
    assert.strictEqual(beforeReload.hasLightClass, true);

    // Full Chromium reload
    await new Promise(resolve => {
      win.webContents.once('did-finish-load', resolve);
      win.webContents.reload();
    });
    await waitForText('Inicio y Resumen del Gimnasio');

    const afterReload = await evalPage(`({
      theme: localStorage.getItem('titan_gym_theme'),
      sound: localStorage.getItem('titan_gym_sound_enabled'),
      hasLightClass: document.documentElement.classList.contains('light')
    })`);
    assert.strictEqual(afterReload.theme, 'light', 'Light theme did not persist across reload');
    assert.strictEqual(afterReload.sound, 'false', 'Disabled sound did not persist across reload');
    assert.strictEqual(afterReload.hasLightClass, true, 'HTML .light class missing after reload');
  });

  // 3. NumberInput Backspace fix via REAL Chromium keyboard events (clear -> type "5" => "5", NOT "15"!)
  await runStep('3. NumberInput Backspace clearing bug fixed (delete "12" / "1" -> type "5" => "5", not "15")', async () => {
    await clickButtonByText('Clientes y Planes', 'aside');
    await waitForText('Registrar Nuevo Cliente');

    const openedRenew = await evalPage(`(() => {
      const btn = document.querySelector('button[title="Renovar plan o recargar entradas"]');
      if (!btn) return false;
      btn.click();
      return true;
    })()`);
    assert.strictEqual(openedRenew, true, 'Renew button not found');
    await waitForText('Renovar Plan');

    // Click Tiquetera INSIDE the open RenewModal!
    await clickModalButton('Tiquetera');
    await waitForText('Cantidad de Entradas');

    // Focus Cantidad de Entradas input inside modal
    const initialVal = await evalPage(`(() => {
      const modals = Array.from(document.querySelectorAll('.fixed.inset-0:not(.modal-backdrop)'));
      const modal = modals[modals.length - 1];
      const labels = Array.from(modal.querySelectorAll('label'));
      const lbl = labels.find(l => l.innerText.includes('Cantidad de Entradas'));
      const input = lbl?.parentElement?.querySelector('input');
      if (!input) return null;
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
      return input.value;
    })()`);
    assert.ok(initialVal !== null, 'Cantidad de Entradas input not found');

    // Send real Chromium keyboard Backspace events to completely empty the input!
    for (let i = 0; i < 4; i++) {
      win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Backspace' });
      win.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Backspace' });
      await new Promise(r => setTimeout(r, 40));
    }

    const emptyVal = await evalPage(`document.activeElement.value`);
    assert.strictEqual(emptyVal, '', `Expected empty input after Backspace, got "${emptyVal}"`);

    // Type '5' via real Chromium key event -> MUST be "5", never "15"!
    win.webContents.sendInputEvent({ type: 'keyDown', keyCode: '5' });
    win.webContents.sendInputEvent({ type: 'char', keyCode: '5' });
    win.webContents.sendInputEvent({ type: 'keyUp', keyCode: '5' });
    await new Promise(r => setTimeout(r, 100));

    const typedVal = await evalPage(`document.activeElement.value`);
    assert.strictEqual(typedVal, '5', `Expected "5" after typing 5, got "${typedVal}"`);

    await clickModalButton('Cancelar');
  });

  // 4. Pase por Día ($4.000) & Clase Personalizada ($6.000/d x 3 Días = $18.000)
  await runStep('4. DailyPassModal defaults ($4.000 Pase Día, $6.000/d Clase Pers. x 3 Días = $18.000) & registers client', async () => {
    await clickButtonByText('+ Pase / Clase', 'header');
    await waitForText('Clase Personalizada');

    const modalText = await evalPage(`document.body.innerText`);
    assert.ok(modalText.includes('4.000'), 'Expected $4.000 default for Pase por Día');
    assert.ok(modalText.includes('6.000'), 'Expected $6.000 default for Clase Personalizada');

    await clickModalButton('Clase Personalizada');
    await clickModalButton('3 Días');
    await clickModalButton('+ Persona Nueva');

    await setInputValue('input[placeholder*="Mateo"]', 'Sofia E2E', true);

    const amountVal = await evalPage(`(() => {
      const modals = Array.from(document.querySelectorAll('.fixed.inset-0:not(.modal-backdrop)'));
      const modal = modals[modals.length - 1];
      const inputs = Array.from(modal.querySelectorAll('input[inputmode="numeric"]'));
      const amountInput = inputs.find(i => i.value === '18000');
      const printCb = Array.from(modal.querySelectorAll('input[type="checkbox"]')).find(cb =>
        cb.closest('label')?.innerText.toLowerCase().includes('recibo')
      );
      if (printCb && printCb.checked) printCb.click();
      return amountInput ? amountInput.value : null;
    })()`);
    assert.strictEqual(amountVal, '18000', 'Expected 3 days x $6.000 = 18000');

    await clickModalButton('Cobrar');
    await new Promise(r => setTimeout(r, 250));
  });

  // 5. Add new client (no cédula) -> auto-confirms attendance -> Anular & Revertir DELETES client!
  await runStep('5. Add new client (no cédula) auto-confirms in Attendance, and Anular & Revertir deletes client', async () => {
    await clickButtonByText('Clientes y Planes', 'aside');
    await waitForText('Registrar Nuevo Cliente');
    await clickButtonByText('+ Registrar Nuevo Cliente');
    await waitForText('Confirmar entrada de hoy automáticamente');

    await setInputValue('input[placeholder*="Roberto"]', 'Carlos Auto E2E', true);

    const autoChecked = await evalPage(`(() => {
      const modals = Array.from(document.querySelectorAll('.fixed.inset-0:not(.modal-backdrop)'));
      const modal = modals[modals.length - 1];
      const cbs = Array.from(modal.querySelectorAll('input[type="checkbox"]'));
      const autoCb = cbs.find(cb => cb.closest('label')?.innerText.includes('Confirmar entrada de hoy'));
      const printCb = cbs.find(cb => cb.closest('label')?.innerText.includes('Imprimir Recibo'));
      if (printCb && printCb.checked) printCb.click();
      return Boolean(autoCb && autoCb.checked);
    })()`);
    assert.strictEqual(autoChecked, true, 'autoCheckIn must be checked by default');

    await clickModalButton('Guardar Cliente y Registrar Cobro');
    await new Promise(r => setTimeout(r, 250));

    // Verify both Carlos Auto E2E and Sofia E2E appear in Attendance History under Hoy!
    await clickButtonByText('Asistencia y Entradas', 'aside');
    await waitForText('Carlos Auto E2E');
    await waitForText('Sofia E2E');

    // Click trash/Anular button on Carlos Auto E2E row
    const clickedAnnul = await evalPage(`(() => {
      const rows = Array.from(document.querySelectorAll('tbody tr'));
      const row = rows.find(r => r.innerText.includes('Carlos Auto E2E'));
      const btn = row ? row.querySelector('button[title*="Anular"]') : null;
      if (!btn) return false;
      btn.click();
      return true;
    })()`);
    assert.strictEqual(clickedAnnul, true, 'Annul button not found for Carlos Auto E2E');

    await waitForText('BORRARÁ al cliente');
    await clickModalButton('Sí, Anular y Revertir');
    await new Promise(r => setTimeout(r, 250));

    // Confirm Carlos Auto E2E was completely deleted from Clientes table (ignore floating Toast)!
    await clickButtonByText('Clientes y Planes', 'aside');
    await new Promise(r => setTimeout(r, 200));
    const stillExists = await evalPage(`(document.querySelector('main')?.innerText || '').includes('Carlos Auto E2E')`);
    assert.strictEqual(stillExists, false, 'Carlos Auto E2E should have been deleted on rollback!');
  });

  // 6. Accent-insensitive search + Paga Después + Custom Partial Debt Settlement ($4k of $12k -> $8k left)
  await runStep('6. Accent-insensitive search ("andres" -> "Andrés") + Paga Después + Custom partial abono ($4k of $12k)', async () => {
    await clickButtonByText('Asistencia y Entradas', 'aside');
    await waitForText('Buscar Cliente por Nombre o Cédula');

    await setInputValue('input[placeholder*="Andres"]', 'andres');
    await waitForText('Andrés Felipe Castro');

    // Open Dejar Pasar — Paga Después
    await clickButtonByText('Dejar Pasar (Paga Después)');
    await waitForText('Plan que queda debiendo');
    await clickModalButton('+ Persona Nueva');

    await setInputValue('input[placeholder*="Andrés Felipe Castro"]', 'Mateo Fiado E2E', true);
    await clickModalButton('Clase Pers.');

    // Change days to 2 => amount auto-updates to 12000
    const updated12k = await evalPage(`(() => {
      const modals = Array.from(document.querySelectorAll('.fixed.inset-0:not(.modal-backdrop)'));
      const modal = modals[modals.length - 1];
      const labels = Array.from(modal.querySelectorAll('label'));
      const daysLbl = labels.find(l => l.innerText.includes('Días de Clase Personalizada'));
      const daysInput = daysLbl?.parentElement?.querySelector('input');
      if (!daysInput) return false;
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      daysInput.focus();
      setter.call(daysInput, '2');
      daysInput.dispatchEvent(new Event('input', { bubbles: true }));
      daysInput.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    assert.strictEqual(updated12k, true);
    await new Promise(r => setTimeout(r, 150));

    await clickModalButton('Confirmar Entrada y Anotar Deuda');
    await waitForText('Mateo Fiado E2E');

    // Click Cobrar on Mateo in pending debts banner
    const clickedCobrar = await evalPage(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const mateoBtn = btns.find(b => b.innerText.includes('Mateo') && b.innerText.includes('Cobrar'));
      if (!mateoBtn) return false;
      mateoBtn.click();
      return true;
    })()`);
    assert.strictEqual(clickedCobrar, true, 'Mateo Cobrar button not found');
    await waitForText('Cobrar Saldo Pendiente');

    // Click quick chip "$ 4.000" (es-CO currency uses non-breaking space) to make custom partial abono!
    await clickModalButton('4.000');
    await waitForText('8.000');

    await evalPage(`(() => {
      const modals = Array.from(document.querySelectorAll('.fixed.inset-0:not(.modal-backdrop)'));
      const modal = modals[modals.length - 1];
      const printCb = Array.from(modal.querySelectorAll('input[type="checkbox"]')).find(cb =>
        cb.closest('label')?.innerText.toLowerCase().includes('recibo')
      );
      if (printCb && printCb.checked) printCb.click();
    })()`);
    await clickModalButton('Registrar Abono');
    await new Promise(r => setTimeout(r, 250));

    const remainingOk = await evalPage(`document.body.innerText.includes('8.000')`);
    assert.strictEqual(remainingOk, true, 'Expected remaining debt $8.000 for Mateo Fiado E2E');
  });

  // 7. Finances day filters + POS Cart + Real Electron Disk Backup IPC verification!
  await runStep('7. Finances day filter, POS cart & real Electron Respaldos_Gym disk auto-backup', async () => {
    await clickButtonByText('Caja y Dinero', 'aside');
    await waitForText('Clase Personalizada');
    await clickButtonByText('Últimos 7 días');
    await clickButtonByText('Todos los días');
    await clickButtonByText('Calendario', 'main');
    await waitForText('Filtrar por Calendario');
    await clickButtonByText('Rango', 'main');
    await clickButtonByText('Varios días', 'main');
    await clickButtonByText('Listo', 'main');
    await clickButtonByText('Hoy');

    await clickButtonByText('Tienda y Ventas', 'aside');
    await waitForText('Cuenta de Venta');
    await clickButtonByText('Vender', 'main');
    await waitForText('Total a Pagar:');

    // Wait 1.2s for automatic 800ms Electron disk mirror to write into tmpHome/Respaldos_Gym!
    await new Promise(r => setTimeout(r, 1200));
    const backupDir = path.join(tmpHome, 'Respaldos_Gym');
    const liveDbPath = path.join(backupDir, 'base_datos_actual.json');
    assert.strictEqual(fs.existsSync(liveDbPath), true, 'Automatic Electron disk backup file was NOT written!');
    const parsedDb = JSON.parse(fs.readFileSync(liveDbPath, 'utf-8'));
    assert.ok(Array.isArray(parsedDb.members), 'Backup JSON missing members array');
    assert.ok(parsedDb.members.some(m => m.name === 'Sofia E2E'), 'Sofia E2E missing from live disk backup');
    assert.ok(!parsedDb.members.some(m => m.name === 'Carlos Auto E2E'), 'Annulled Carlos Auto E2E should not be in disk backup');
  });

  // 8. Zero uncaught console errors across entire session
  await runStep('8. Zero uncaught Chromium console/page errors throughout full E2E session', async () => {
    assert.deepStrictEqual(consoleErrors, [], `Found console errors: ${consoleErrors.join(' | ')}`);
  });

  console.log(`\nℹ Electron Chromium E2E summary: ${passed} passed, ${failed} failed\n`);
  win.destroy();
  cleanupAndExit(failed > 0 ? 1 : 0);
});
