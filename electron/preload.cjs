const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  saveAutoBackup: (jsonData, options) => ipcRenderer.invoke('save-auto-backup', jsonData, options),
  loadLatestDb: () => ipcRenderer.invoke('load-latest-db'),
  listLocalBackups: () => ipcRenderer.invoke('list-local-backups'),
  readLocalBackup: (filePath) => ipcRenderer.invoke('read-local-backup', filePath),
  openBackupFolder: () => ipcRenderer.invoke('open-backup-folder'),
  getBackupDir: () => ipcRenderer.invoke('get-backup-dir'),
  notifyBackupDone: () => ipcRenderer.send('backup-before-close-done'),
  onRequestBackup: (callback) => {
    ipcRenderer.removeAllListeners('request-backup');
    ipcRenderer.on('request-backup', () => callback());
  },
});
