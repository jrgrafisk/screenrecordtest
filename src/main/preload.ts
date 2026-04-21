import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electron', {
  getSources: () => ipcRenderer.invoke('get-sources'),
  startCapture: (sourceId: string, output: string) => 
    ipcRenderer.invoke('start-capture', sourceId, output),
  stopCapture: () => ipcRenderer.invoke('stop-capture'),
  exportVideo: (inputPath: string, outputPath: string) =>
    ipcRenderer.invoke('export-video', inputPath, outputPath),
})
