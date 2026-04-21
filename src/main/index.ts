import { app, BrowserWindow, ipcMain } from 'electron'
import path from 'path'
import isDev from 'electron-is-dev'
import { spawn } from 'child_process'
import ffmpegPath from 'ffmpeg-static'
import os from 'os'

let mainWindow: BrowserWindow | null = null
let ffmpegProcess: ReturnType<typeof spawn> | null = null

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
    if (ffmpegProcess) {
      ffmpegProcess.kill()
    }

    const tmpPath = path.join(os.tmpdir(), outputPath)
    
    const args = [
      '-f', 'gdigrab',
      '-framerate', '30',
      '-i', 'desktop',
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-qp', '20',
      tmpPath,
    ]
    
    ffmpegProcess = spawn(ffmpegPath as string, args)
    
    return { success: true, path: tmpPath }
  } catch (error) {
    console.error('Capture error:', error)
    throw error
  }
})

ipcMain.handle('stop-capture', async () => {
  if (ffmpegProcess) {
    ffmpegProcess.kill('SIGINT')
    ffmpegProcess = null
  }
  return { success: true }
})

ipcMain.handle('export-video', async (event, inputPath: string, outputPath: string) => {
  return new Promise((resolve, reject) => {
    const args = [
      '-i', inputPath,
      '-c:v', 'libx264',
      '-crf', '23',
      '-preset', 'medium',
      '-c:a', 'aac',
      '-y',
      outputPath,
    ]
    
    const proc = spawn(ffmpegPath as string, args)
    
    proc.on('close', (code) => {
      if (code === 0) {
        resolve({ success: true })
      } else {
        reject(new Error(`FFmpeg exited with code ${code}`))
      }
    })

    proc.on('error', (err) => {
      reject(err)
    })
  })
})
