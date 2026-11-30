const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('overlay', {
  getState: () => ipcRenderer.invoke('get-state'),
  chooseDisplay: id => ipcRenderer.invoke('choose-display', id),
  setOptions: opts => ipcRenderer.invoke('set-options', opts),
  lock: () => ipcRenderer.invoke('lock'),
  quit: () => ipcRenderer.invoke('quit'),
  onState: cb => ipcRenderer.on('state', (_, s) => cb(s)),
});
