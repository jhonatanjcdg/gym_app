import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const Module = require('node:module');

let tmpHome;
let registeredHandlers;
let externalOpenedUrls;
let origLoad;
let backupService;
let ipcHandlers;
let windowManager;

beforeEach(() => {
  tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'titan-gym-electron-'));
  registeredHandlers = new Map();
  externalOpenedUrls = [];
  origLoad = Module._load;

  // Clear require cache so each test gets fresh mocked modules
  for (const modPath of [
    require.resolve('../electron/backupService.cjs'),
    require.resolve('../electron/ipcHandlers.cjs'),
    require.resolve('../electron/windowManager.cjs'),
  ]) {
    delete require.cache[modPath];
  }

  Module._load = function (request, parent, isMain) {
    if (request === 'electron') {
      return {
        app: { getPath: () => tmpHome },
        ipcMain: {
          handle: (channel, fn) => registeredHandlers.set(channel, fn),
          on: () => {},
          removeAllListeners: () => {},
        },
        shell: {
          openPath: async p => p,
          openExternal: url => externalOpenedUrls.push(url),
        },
        BrowserWindow: class MockBrowserWindow {
          constructor() {
            this.webContents = {
              send: () => {},
              setWindowOpenHandler: fn => {
                this._openHandler = fn;
              },
            };
          }
          maximize() {}
          on() {}
          loadURL() {}
          loadFile() {}
          isDestroyed() {
            return false;
          }
          destroy() {}
        },
      };
    }
    return origLoad.apply(this, arguments);
  };

  backupService = require('../electron/backupService.cjs');
  ipcHandlers = require('../electron/ipcHandlers.cjs');
  windowManager = require('../electron/windowManager.cjs');
});

afterEach(() => {
  Module._load = origLoad;
  if (tmpHome && fs.existsSync(tmpHome)) {
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});

describe('Electron Backup Service (Atomic Writes, Rotation, Recovery & Security)', () => {
  it('writes atomic live DB, daily backup, close mirror & timestamped snapshot cleanly', () => {
    const payload = JSON.stringify({
      members: [{ id: 'MEM-1', name: 'Andrés Gómez' }],
      transactions: [],
      checkIns: [],
    });

    const res = backupService.writeBackupToDisk(payload, { createSnapshot: true, label: 'manual' });
    assert.equal(res.success, true);
    assert.equal(res.snapshotCreated, true);

    const { backupDir, historyDir } = backupService.getBackupDirs();
    assert.equal(fs.existsSync(path.join(backupDir, 'base_datos_actual.json')), true);
    assert.equal(fs.existsSync(path.join(backupDir, 'backup_ultimo_cierre.json')), true);
    assert.equal(fs.readdirSync(historyDir).length, 1);

    const listed = backupService.listLocalBackupFiles();
    assert.equal(listed.success, true);
    assert.ok(listed.files.length >= 4);
  });

  it('prunes old rotating snapshots in historial/ to strictly <= 40 files', () => {
    const { historyDir } = backupService.getBackupDirs();
    // Seed 45 old snapshot files
    for (let i = 0; i < 45; i++) {
      const p = path.join(historyDir, `respaldo_2026-11-01_00-00-${String(i).padStart(2, '0')}.json`);
      fs.writeFileSync(p, '{"members":[]}', 'utf-8');
    }

    const res = backupService.writeBackupToDisk(JSON.stringify({ members: [] }), {
      createSnapshot: true,
      label: 'auto',
    });
    assert.equal(res.success, true);
    assert.equal(res.totalSnapshots, 40);
    assert.equal(fs.readdirSync(historyDir).length, 40);
  });

  it('rejects corrupted JSON without overwriting healthy existing backups', () => {
    const goodPayload = JSON.stringify({ members: [{ id: 'MEM-SAFE', name: 'Cliente Seguro' }] });
    backupService.writeBackupToDisk(goodPayload);

    const badRes = backupService.writeBackupToDisk('{corrupted json');
    assert.equal(badRes.success, false);

    // Existing healthy backup remains untouched!
    const recovered = backupService.loadLatestDatabaseFile();
    assert.equal(recovered.success, true);
    assert.equal(recovered.data.members[0].id, 'MEM-SAFE');
  });

  it('recovers from backup_ultimo_cierre.json if base_datos_actual.json is missing', () => {
    const payload = JSON.stringify({ members: [{ id: 'MEM-FALLBACK', name: 'Respaldo Cierre' }] });
    backupService.writeBackupToDisk(payload);

    const { backupDir } = backupService.getBackupDirs();
    fs.unlinkSync(path.join(backupDir, 'base_datos_actual.json'));

    const recovered = backupService.loadLatestDatabaseFile();
    assert.equal(recovered.success, true);
    assert.equal(recovered.data.members[0].id, 'MEM-FALLBACK');
  });

  it('blocks path-traversal attempts when reading local backups', () => {
    const { backupDir } = backupService.getBackupDirs();
    backupService.writeBackupToDisk(JSON.stringify({ members: [] }));

    // Allowed inside Respaldos_Gym
    const okRes = backupService.readLocalBackupFile(path.join(backupDir, 'base_datos_actual.json'));
    assert.equal(okRes.success, true);

    // Blocked outside Respaldos_Gym
    const blocked1 = backupService.readLocalBackupFile(path.join(backupDir, '..', 'secret.json'));
    assert.equal(blocked1.success, false);
    const blocked2 = backupService.readLocalBackupFile('C:\\Windows\\win.ini');
    assert.equal(blocked2.success, false);
    const blocked3 = backupService.readLocalBackupFile(null);
    assert.equal(blocked3.success, false);
  });
});

describe('Electron IPC Handlers & Window URL Security', () => {
  it('registers all 6 IPC channels and validates non-string payloads', async () => {
    ipcHandlers.registerBackupIpcHandlers();
    const expectedChannels = [
      'save-auto-backup',
      'load-latest-db',
      'list-local-backups',
      'read-local-backup',
      'open-backup-folder',
      'get-backup-dir',
    ];
    for (const ch of expectedChannels) {
      assert.equal(registeredHandlers.has(ch), true, `Missing IPC channel: ${ch}`);
    }

    const saveHandler = registeredHandlers.get('save-auto-backup');
    const invalidRes = await saveHandler({}, { notAString: true });
    assert.equal(invalidRes.success, false);

    const validRes = await saveHandler({}, JSON.stringify({ members: [] }), { createSnapshot: false });
    assert.equal(validRes.success, true);
  });

  it('allows https WhatsApp links while blocking unsafe protocols in windowManager', () => {
    const win = windowManager.createMainWindow();
    assert.equal(typeof win._openHandler, 'function');

    win._openHandler({ url: 'https://wa.me/573001234567?text=Hola' });
    win._openHandler({ url: 'javascript:alert(1)' });
    win._openHandler({ url: 'file:///C:/Windows/System32/cmd.exe' });

    assert.deepEqual(externalOpenedUrls, ['https://wa.me/573001234567?text=Hola']);
  });
});
