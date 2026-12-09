const { app, BrowserWindow, shell, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

function writeBackupToDisk(jsonData) {
  try {
    if (!jsonData) return { success: false };
    const backupDir = path.join(app.getPath('home'), 'Respaldos_CRM_Clientes');
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    const today = new Date().toISOString().split('T')[0];
    const datedFilePath = path.join(backupDir, `crm_clientes_${today}.json`);
    const latestFilePath = path.join(backupDir, 'crm_ultimo_respaldo.json');
    fs.writeFileSync(datedFilePath, jsonData, 'utf-8');
    fs.writeFileSync(latestFilePath, jsonData, 'utf-8');
    return { success: true, path: datedFilePath };
  } catch (err) {
    console.error('Error guardando respaldo CRM:', err);
    return { success: false, error: String(err) };
  }
}

ipcMain.handle('save-crm-backup', (_event, jsonData) => {
  return writeBackupToDisk(jsonData);
});

function createWindow() {
  const iconPath = path.join(__dirname, '../public/icon.ico');
  const mainWindow = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 1024,
    minHeight: 700,
    title: 'Titan CRM - Gestor de Clientes, Licencias & Suscripciones',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  mainWindow.maximize();

  let isQuittingWithBackup = false;
  mainWindow.on('close', (e) => {
    if (!isQuittingWithBackup) {
      e.preventDefault();
      isQuittingWithBackup = true;
      try {
        mainWindow.webContents.send('request-crm-backup');
      } catch {}
      setTimeout(() => {
        if (!mainWindow.isDestroyed()) {
          mainWindow.destroy();
        }
      }, 450);
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
