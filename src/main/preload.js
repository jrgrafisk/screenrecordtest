const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electron', {
  startCapture: (outputPath) => 
    ipcRenderer.invoke('start-capture', outputPath),
  stopCapture: () => ipcRenderer.invoke('stop-capture'),
  exportVideo: (inputPath, outputPath) =>
    ipcRenderer.invoke('export-video', inputPath, outputPath),
  trimVideo: (inputPath, outputPath, startTime, endTime) =>
    ipcRenderer.invoke('trim-video', inputPath, outputPath, startTime, endTime),
  openFileDialog: () => ipcRenderer.invoke('open-file-dialog'),
})
