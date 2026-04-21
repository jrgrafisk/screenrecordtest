import { spawn, ChildProcess } from 'child_process'
import path from 'path'
import os from 'os'
import ffmpegPath from 'ffmpeg-static'

export class CaptureManager {
  private ffmpegProcess: ChildProcess | null = null
  private recordingPath: string = ''

  async startCapture(outputName: string): Promise<string> {
    if (this.ffmpegProcess) {
      this.ffmpegProcess.kill()
    }

    this.recordingPath = path.join(os.tmpdir(), outputName)

    const args = [
      '-f', 'gdigrab',
      '-framerate', '30',
      '-i', 'desktop',
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-crf', '28',
      '-y',
      this.recordingPath,
    ]

    this.ffmpegProcess = spawn(ffmpegPath as string, args, {
      stdio: ['pipe', 'pipe', 'pipe'],
    })

    return new Promise((resolve, reject) => {
      const errorHandler = (error: Error) => {
        console.error('FFmpeg spawn error:', error)
        reject(error)
      }

      this.ffmpegProcess!.on('error', errorHandler)

      // Wait a bit to ensure ffmpeg started successfully
      const timeout = setTimeout(() => {
        this.ffmpegProcess!.removeListener('error', errorHandler)
        if (this.ffmpegProcess && !this.ffmpegProcess.killed) {
          resolve(this.recordingPath)
        } else {
          reject(new Error('FFmpeg failed to start'))
        }
      }, 1000)
    })
  }

  async stopCapture(): Promise<void> {
    return new Promise((resolve) => {
      if (!this.ffmpegProcess) {
        resolve()
        return
      }

      const timeout = setTimeout(() => {
        if (this.ffmpegProcess && !this.ffmpegProcess.killed) {
          this.ffmpegProcess.kill('SIGKILL')
        }
        this.ffmpegProcess = null
        resolve()
      }, 5000)

      const cleanup = () => {
        clearTimeout(timeout)
        this.ffmpegProcess = null
        resolve()
      }

      this.ffmpegProcess.on('exit', cleanup)
      this.ffmpegProcess.on('error', cleanup)

      // Send quit command to ffmpeg
      if (this.ffmpegProcess.stdin && !this.ffmpegProcess.stdin.destroyed) {
        this.ffmpegProcess.stdin.write('q')
      }
      this.ffmpegProcess.kill('SIGINT')
    })
  }

  getRecordingPath(): string {
    return this.recordingPath
  }
}
