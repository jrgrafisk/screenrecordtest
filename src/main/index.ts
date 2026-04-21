import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import path from 'path'
import isDev from 'electron-is-dev'
import { spawn } from 'child_process'
import ffmpegPath from 'ffmpeg-static'
import { CaptureManager } from './captureManager'

let mainWindow: BrowserWindow | null = null
const captureManager = new CaptureManager()

const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  })

  const startUrl = isDev
    ? 'http://localhost:5173'
    : `file://${path.join(__dirname, '../../dist/renderer/index.html')}`

  mainWindow.loadURL(startUrl)
  if (isDev) mainWindow.webContents.openDevTools()

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.on('ready', createWindow)

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow()
  }
})

ipcMain.handle('start-capture', async (event, outputPath: string) => {
  try {
    const recordingPath = await captureManager.startCapture(outputPath)
    return { success: true, path: recordingPath }
  } catch (error) {
    console.error('Capture error:', error)
    return { success: false, error: String(error) }
  }
})

ipcMain.handle('stop-capture', async () => {
  try {
    await captureManager.stopCapture()
    return { success: true, path: captureManager.getRecordingPath() }
  } catch (error) {
    console.error('Stop capture error:', error)
    return { success: false, error: String(error) }
  }
})

ipcMain.handle('export-video', async (event, inputPath: string, outputPath: string) => {
  return new Promise((resolve) => {
    const args = [
      '-i', inputPath,
      '-c:v', 'libx264',
      '-crf', '23',
      '-preset', 'medium',
      '-c:a', 'aac',
      '-y',
      outputPath,
    ]

    const proc = spawn(ffmpegPath as string, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    proc.on('close', (code) => {
      if (code === 0) {
        resolve({ success: true })
      } else {
        resolve({ success: false, error: `FFmpeg exited with code ${code}` })
      }
    })

    proc.on('error', (err) => {
      resolve({ success: false, error: String(err) })
    })
  })
})

ipcMain.handle('open-file-dialog', async () => {
  if (!mainWindow) return { success: false, error: 'No window' }

  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Videos', extensions: ['mp4', 'webm', 'h264', 'mkv', 'avi'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  })

  return { success: !result.canceled, filePath: result.filePaths[0] }
})

ipcMain.handle('trim-video', async (event, inputPath: string, outputPath: string, startTime: number, endTime: number) => {
  return new Promise((resolve) => {
    const duration = endTime - startTime
    const args = [
      '-i', inputPath,
      '-ss', startTime.toString(),
      '-to', endTime.toString(),
      '-c:v', 'libx264',
      '-crf', '23',
      '-preset', 'medium',
      '-c:a', 'aac',
      '-y',
      outputPath,
    ]

    const proc = spawn(ffmpegPath as string, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    proc.on('close', (code) => {
      if (code === 0) {
        resolve({ success: true })
      } else {
        resolve({ success: false, error: `FFmpeg exited with code ${code}` })
      }
    })

    proc.on('error', (err) => {
      resolve({ success: false, error: String(err) })
    })
  })
})
