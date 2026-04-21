import { useRef, useState } from 'react'
import { Play, Square, Download } from 'lucide-react'

declare global {
  interface Window {
    electron: {
      startCapture: (outputPath: string) => Promise<{ success: boolean; path: string }>
      stopCapture: () => Promise<{ success: boolean }>
      exportVideo: (inputPath: string, outputPath: string) => Promise<{ success: boolean }>
    }
  }
}

export default function App() {
  const [isRecording, setIsRecording] = useState(false)
  const [recordingPath, setRecordingPath] = useState<string>('')
  const [exportedPath, setExportedPath] = useState<string>('')
  const [status, setStatus] = useState<string>('')

  const handleStartRecording = async () => {
    try {
      setStatus('Starting capture...')
      const timestamp = Date.now()
      const outputName = `recording_${timestamp}.h264`
      
      const result = await window.electron.startCapture(outputName)
      setRecordingPath(result.path)
      setIsRecording(true)
      setStatus('Recording...')
    } catch (error) {
      setStatus(`Error: ${error}`)
      console.error(error)
    }
  }

  const handleStopRecording = async () => {
    try {
      setStatus('Stopping capture...')
      await window.electron.stopCapture()
      setIsRecording(false)
      setStatus('Capture stopped. Ready to export.')
    } catch (error) {
      setStatus(`Error: ${error}`)
      console.error(error)
    }
  }

  const handleExport = async () => {
    if (!recordingPath) return
    
    try {
      setStatus('Exporting to MP4...')
      const outputPath = recordingPath.replace(/\.h264$/, '.mp4')
      
      await window.electron.exportVideo(recordingPath, outputPath)
      setExportedPath(outputPath)
      setStatus(`Exported to: ${outputPath}`)
    } catch (error) {
      setStatus(`Export error: ${error}`)
      console.error(error)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 to-gray-900 text-white p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-bold mb-2">Screen Recorder</h1>
        <p className="text-gray-400 mb-8">Simple, fast screen recording and export</p>

        <div className="space-y-6">
          <div className="flex gap-4">
            <button
              onClick={handleStartRecording}
              disabled={isRecording}
              className="flex items-center gap-2 px-6 py-3 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded font-medium transition"
            >
              <Play size={20} />
              Start Recording
            </button>

            {isRecording && (
              <button
                onClick={handleStopRecording}
                className="flex items-center gap-2 px-6 py-3 bg-gray-700 hover:bg-gray-600 rounded font-medium transition"
              >
                <Square size={20} />
                Stop Recording
              </button>
            )}
          </div>

          {recordingPath && !isRecording && (
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded font-medium transition w-full justify-center"
            >
              <Download size={20} />
              Export to MP4
            </button>
          )}

          <div className="mt-6 p-4 bg-gray-800 rounded-lg border border-gray-700">
            <p className="text-sm text-gray-400">Status:</p>
            <p className="text-white font-medium mt-1">{status || 'Ready'}</p>
          </div>

          {recordingPath && (
            <div className="p-4 bg-gray-800 rounded-lg border border-gray-700">
              <p className="text-sm text-gray-400">Recording:</p>
              <p className="text-white font-mono text-sm mt-1">{recordingPath}</p>
            </div>
          )}

          {exportedPath && (
            <div className="p-4 bg-green-900 rounded-lg border border-green-700">
              <p className="text-sm text-green-400">Exported to:</p>
              <p className="text-white font-mono text-sm mt-1">{exportedPath}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
