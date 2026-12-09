const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  saveAutoBackup: (jsonData) => ipcRenderer.invoke('save-crm-backup', jsonData),
  onRequestBackup: (callback) => {
    ipcRenderer.removeAllListeners('request-crm-backup');
    ipcRenderer.on('request-crm-backup', () => callback());
  },
});
