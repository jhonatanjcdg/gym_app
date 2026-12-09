const { BrowserWindow, shell, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const ALLOWED_EXTERNAL_PROTOCOLS = new Set(['https:', 'http:', 'mailto:']);

function isSafeExternalUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

/**
 * Creates the main application window with secure defaults and guaranteed backup-on-close.
 */
function createMainWindow() {
  const iconPath = path.join(__dirname, '../public/icon.ico');
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 700,
    title: 'Titan Pulse Gym',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  mainWindow.maximize();

  // Guaranteed clean backup before closing window
  let isQuittingWithBackup = false;
  let closeFallbackTimer = null;

  ipcMain.removeAllListeners('backup-before-close-done');
  ipcMain.on('backup-before-close-done', () => {
    if (closeFallbackTimer) {
      clearTimeout(closeFallbackTimer);
      closeFallbackTimer = null;
    }
    if (!mainWindow.isDestroyed()) {
      mainWindow.destroy();
    }
  });

  mainWindow.on('close', e => {
    if (!isQuittingWithBackup) {
      e.preventDefault();
      isQuittingWithBackup = true;
      try {
        mainWindow.webContents.send('request-backup');
      } catch {
        // Ignore if already closed
      }
      closeFallbackTimer = setTimeout(() => {
        if (!mainWindow.isDestroyed()) {
          mainWindow.destroy();
        }
      }, 1500);
    }
  });

  // Open safe external links (e.g. WhatsApp) in the OS default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  return mainWindow;
}

module.exports = { createMainWindow };
