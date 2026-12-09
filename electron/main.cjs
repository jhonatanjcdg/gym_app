const { app, BrowserWindow } = require('electron');
const { registerBackupIpcHandlers } = require('./ipcHandlers.cjs');
const { createMainWindow } = require('./windowManager.cjs');

app.whenReady().then(() => {
  registerBackupIpcHandlers();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
