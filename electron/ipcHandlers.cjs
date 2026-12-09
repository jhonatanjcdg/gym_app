const { ipcMain, shell } = require('electron');
const {
  getBackupDirs,
  writeBackupToDisk,
  listLocalBackupFiles,
  loadLatestDatabaseFile,
  readLocalBackupFile,
} = require('./backupService.cjs');

/**
 * Registers all main-process IPC handlers with strict input validation.
 */
function registerBackupIpcHandlers() {
  ipcMain.handle('save-auto-backup', (_event, jsonData, options) => {
    if (typeof jsonData !== 'string') {
      return { success: false, error: 'Formato de respaldo inválido.' };
    }
    return writeBackupToDisk(jsonData, options || {});
  });

  ipcMain.handle('load-latest-db', () => loadLatestDatabaseFile());

  ipcMain.handle('list-local-backups', () => listLocalBackupFiles());

  ipcMain.handle('read-local-backup', (_event, targetFilePath) => {
    return readLocalBackupFile(targetFilePath);
  });

  ipcMain.handle('open-backup-folder', async () => {
    try {
      const { backupDir } = getBackupDirs();
      await shell.openPath(backupDir);
      return { success: true, backupDir };
    } catch (err) {
      return { success: false, error: String(err) };
    }
  });

  ipcMain.handle('get-backup-dir', () => {
    const { backupDir } = getBackupDirs();
    return backupDir;
  });
}

module.exports = { registerBackupIpcHandlers };
