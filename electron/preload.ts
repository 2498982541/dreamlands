const { contextBridge,ipcRenderer }: typeof import('electron') = require('electron')
contextBridge.exposeInMainWorld('desktop',{
  started: Number(process.argv.find(arg => arg.startsWith('--dream-start='))!.split('=')[1]),
  benchmark: () => ipcRenderer.send('benchmark'),
  quit: () => ipcRenderer.send('quit'),
  adapters: () => ipcRenderer.invoke('adapters'),
  details: () => ipcRenderer.invoke('details'),
  report: (result: object) => ipcRenderer.invoke('report',result),
})
