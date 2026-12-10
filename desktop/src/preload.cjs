const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('renthubDesktop', {
  getState: () => ipcRenderer.invoke('desktop:get-state'),
  testConnection: (draftConfig) => ipcRenderer.invoke('desktop:test-db', draftConfig),
  runMigrations: (draftConfig) => ipcRenderer.invoke('desktop:run-migrations', draftConfig),
  saveAndLaunch: (draftConfig) => ipcRenderer.invoke('desktop:save-and-launch', draftConfig),
  openDataDir: () => ipcRenderer.invoke('desktop:open-data-dir'),
  openUploadsDir: () => ipcRenderer.invoke('desktop:open-uploads-dir'),
});
