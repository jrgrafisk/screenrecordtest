import { useState } from 'react'
import { Play, Square, Download, AlertCircle, CheckCircle, Film } from 'lucide-react'
import { Timeline } from './Timeline'

declare global {
  interface Window {
    electron: {
      startCapture: (outputPath: string) => Promise<{ success: boolean; path?: string; error?: string }>
      stopCapture: () => Promise<{ success: boolean; path?: string; error?: string }>
      exportVideo: (inputPath: string, outputPath: string) => Promise<{ success: boolean; error?: string }>
      trimVideo: (inputPath: string, outputPath: string, startTime: number, endTime: number) => Promise<{ success: boolean; error?: string }>
      openFileDialog: () => Promise<{ success: boolean; filePath?: string }>
    }
  }
}

type MessageType = 'info' | 'error' | 'success'
type Tab = 'capture' | 'editor'

interface Message {
  type: MessageType
  text: string
}

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('capture')
  const [isRecording, setIsRecording] = useState(false)
  const [recordingPath, setRecordingPath] = useState<string>('')
  const [exportedPath, setExportedPath] = useState<string>('')
  const [isExporting, setIsExporting] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [editorVideo, setEditorVideo] = useState<string>('')

  const addMessage = (type: MessageType, text: string) => {
    setMessages(prev => [...prev, { type, text }])
    setTimeout(() => {
      setMessages(prev => prev.slice(1))
    }, 5000)
  }

  const handleStartRecording = async () => {
    try {
      addMessage('info', 'Starting screen capture...')
      const timestamp = Date.now()
      const outputName = `recording_${timestamp}.h264`
      
      const result = await window.electron.startCapture(outputName)
      if (result.success && result.path) {
        setRecordingPath(result.path)
        setIsRecording(true)
        addMessage('success', 'Recording started')
      } else {
        addMessage('error', result.error || 'Failed to start capture')
      }
    } catch (error) {
      addMessage('error', `Error: ${error}`)
    }
  }

  const handleStopRecording = async () => {
    try {
      addMessage('info', 'Stopping capture...')
      const result = await window.electron.stopCapture()
      if (result.success) {
        setIsRecording(false)
        addMessage('success', 'Capture stopped. Ready to export.')
      } else {
        addMessage('error', result.error || 'Failed to stop capture')
      }
    } catch (error) {
      addMessage('error', `Error: ${error}`)
    }
  }

  const handleExport = async () => {
    if (!recordingPath) return
    
    try {
      setIsExporting(true)
      addMessage('info', 'Exporting to MP4...')
      const outputPath = recordingPath.replace(/\.[^.]+$/, '.mp4')
      
      const result = await window.electron.exportVideo(recordingPath, outputPath)
      if (result.success) {
        setExportedPath(outputPath)
        addMessage('success', `Exported to: ${outputPath}`)
      } else {
        addMessage('error', result.error || 'Export failed')
      }
    } catch (error) {
      addMessage('error', `Export error: ${error}`)
    } finally {
      setIsExporting(false)
    }
  }

  const handleTimelineExport = async (startTime: number, endTime: number) => {
    if (!editorVideo) return

    try {
      setIsExporting(true)
      addMessage('info', 'Trimming and exporting...')
      const outputPath = editorVideo.replace(/\.[^.]+$/, '_trimmed.mp4')
      
      const result = await window.electron.trimVideo(editorVideo, outputPath, startTime, endTime)
      if (result.success) {
        addMessage('success', `Trimmed video exported: ${outputPath}`)
      } else {
        addMessage('error', result.error || 'Trim failed')
      }
    } catch (error) {
      addMessage('error', `Trim error: ${error}`)
    } finally {
      setIsExporting(false)
    }
  }

  const handleOpenFile = async () => {
    try {
      const result = await window.electron.openFileDialog()
      if (result.success && result.filePath) {
        setEditorVideo(result.filePath)
        addMessage('success', 'Video loaded')
      }
    } catch (error) {
      addMessage('error', `Error opening file: ${error}`)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-white p-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Screen Recorder</h1>
          <p className="text-gray-400">Record and edit your screen</p>
        </div>

        {/* Messages */}
        <div className="space-y-2 mb-6">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex items-center gap-2 p-3 rounded-lg ${
                msg.type === 'error' ? 'bg-red-900/30 text-red-200' :
                msg.type === 'success' ? 'bg-green-900/30 text-green-200' :
                'bg-blue-900/30 text-blue-200'
              }`}
            >
              {msg.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle size={18} />}
              <span className="text-sm">{msg.text}</span>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-gray-700">
          <button
            onClick={() => setActiveTab('capture')}
            className={`px-4 py-3 font-medium transition border-b-2 ${
              activeTab === 'capture'
                ? 'border-blue-500 text-white'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <Play className="inline mr-2" size={18} />
            Capture
          </button>
          <button
            onClick={() => setActiveTab('editor')}
            className={`px-4 py-3 font-medium transition border-b-2 ${
              activeTab === 'editor'
                ? 'border-blue-500 text-white'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <Film className="inline mr-2" size={18} />
            Editor
          </button>
        </div>

        {/* Capture Tab */}
        {activeTab === 'capture' && (
          <div className="space-y-6">
            <div className="flex gap-4">
              <button
                onClick={handleStartRecording}
                disabled={isRecording}
                className="flex items-center gap-2 px-6 py-3 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg font-medium transition"
              >
                <Play size={20} />
                Start Recording
              </button>

              {isRecording && (
                <button
                  onClick={handleStopRecording}
                  className="flex items-center gap-2 px-6 py-3 bg-gray-700 hover:bg-gray-600 rounded-lg font-medium transition"
                >
                  <Square size={20} />
                  Stop Recording
                </button>
              )}
            </div>

            {recordingPath && !isRecording && (
              <button
                onClick={handleExport}
                disabled={isExporting}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg font-medium transition w-full justify-center"
              >
                <Download size={20} />
                {isExporting ? 'Exporting...' : 'Export to MP4'}
              </button>
            )}

            {recordingPath && (
              <div className="p-4 bg-gray-800 rounded-lg border border-gray-700">
                <p className="text-sm text-gray-400 mb-1">Recording file:</p>
                <p className="text-white font-mono text-xs break-all">{recordingPath}</p>
              </div>
            )}

            {exportedPath && (
              <div className="p-4 bg-green-900/20 rounded-lg border border-green-700/50">
                <p className="text-sm text-green-400 mb-1">Exported to:</p>
                <p className="text-white font-mono text-xs break-all">{exportedPath}</p>
              </div>
            )}
          </div>
        )}

        {/* Editor Tab */}
        {activeTab === 'editor' && (
          <div className="space-y-6">
            <button
              onClick={handleOpenFile}
              className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium transition"
            >
              <Film className="inline mr-2" size={20} />
              Open Video File
            </button>

            {editorVideo && (
              <Timeline 
                videoPath={editorVideo} 
                onExport={handleTimelineExport}
                isExporting={isExporting}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}
