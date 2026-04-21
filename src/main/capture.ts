import { desktopCapturer, BrowserWindow } from 'electron'
import path from 'path'
import fs from 'fs'
import { Writable } from 'stream'

let mediaRecorder: MediaRecorder | null = null
let captureWindow: BrowserWindow | null = null

export async function startCapture(sourceId: string, outputPath: string) {
  if (!captureWindow) {
    captureWindow = new BrowserWindow({
      width: 1920,
      height: 1080,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: false,
      },
    })
  }

  await captureWindow.webContents.executeJavaScript(`
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            mandatory: {
              chromeMediaSource: 'desktop',
              chromeMediaSourceId: '${sourceId}',
              minWidth: 1920,
              maxWidth: 1920,
              minHeight: 1080,
              maxHeight: 1080,
            },
          },
        })
        
        window.recordingStream = stream
        window.recordingOutput = '${outputPath}'
        
        const chunks = []
        const recorder = new MediaRecorder(stream, {
          mimeType: 'video/webm;codecs=vp8,opus',
        })
        
        recorder.ondataavailable = e => chunks.push(e.data)
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: 'video/webm' })
          const reader = blob.stream().getReader()
          
          require('electron').ipcRenderer.send('save-recording', {
            data: blob,
            path: '${outputPath}'
          })
        }
        
        window.mediaRecorder = recorder
        recorder.start()
      } catch (err) {
        console.error(err)
      }
    })()
  `)
}

export async function stopCapture() {
  if (captureWindow) {
    await captureWindow.webContents.executeJavaScript(`
      if (window.mediaRecorder) {
        window.mediaRecorder.stop()
        window.recordingStream.getTracks().forEach(t => t.stop())
      }
    `)
  }
}
