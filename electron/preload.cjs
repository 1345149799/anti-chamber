const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('antiChamberDesktop', {
  isElectron: true,
  platform: process.platform,
  versions: {
    electron: process.versions.electron,
    node: process.versions.node,
    chrome: process.versions.chrome,
  },
  pickDirectory: () => ipcRenderer.invoke('desktop:pick-directory'),
  openExternal: (url) => ipcRenderer.invoke('desktop:open-external', url),
  showItemInFolder: (filePath) => ipcRenderer.invoke('desktop:show-item-in-folder', filePath),
});
