import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'

interface TimelineProps {
  videoPath: string
  onExport: (startTime: number, endTime: number) => void
  isExporting: boolean
}

export function Timeline({ videoPath, onExport, isExporting }: TimelineProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const timelineRef = useRef<HTMLDivElement>(null)
  const [duration, setDuration] = useState(0)
  const [startTime, setStartTime] = useState(0)
  const [endTime, setEndTime] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [draggingHandle, setDraggingHandle] = useState<'start' | 'end' | null>(null)

  useEffect(() => {
    if (!videoRef.current) return

    const video = videoRef.current
    const handleLoadedMetadata = () => {
      setDuration(video.duration)
      setEndTime(video.duration)
    }

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime)
    }

    video.addEventListener('loadedmetadata', handleLoadedMetadata)
    video.addEventListener('timeupdate', handleTimeUpdate)

    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata)
      video.removeEventListener('timeupdate', handleTimeUpdate)
    }
  }, [videoPath])

  useEffect(() => {
    if (draggingHandle === null) return

    const handleMouseMove = (e: MouseEvent) => {
      if (!timelineRef.current || !duration) return

      const rect = timelineRef.current.getBoundingClientRect()
      const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width))
      const newTime = (x / rect.width) * duration

      if (draggingHandle === 'start' && newTime < endTime) {
        setStartTime(newTime)
      } else if (draggingHandle === 'end' && newTime > startTime) {
        setEndTime(newTime)
      }
    }

    const handleMouseUp = () => {
      setDraggingHandle(null)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [draggingHandle, startTime, endTime, duration])

  const handlePlayPause = () => {
    if (!videoRef.current) return
    if (isPlaying) {
      videoRef.current.pause()
    } else {
      videoRef.current.play()
    }
    setIsPlaying(!isPlaying)
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const handleStartChange = (newStart: number) => {
    if (newStart < endTime) {
      setStartTime(newStart)
      if (videoRef.current) {
        videoRef.current.currentTime = newStart
      }
    }
  }

  const handleEndChange = (newEnd: number) => {
    if (newEnd > startTime) {
      setEndTime(newEnd)
    }
  }

  return (
    <div className="space-y-4">
      {/* Video Preview */}
      <div className="bg-black rounded-lg overflow-hidden">
        <video
          ref={videoRef}
          src={videoPath}
          className="w-full max-h-64 bg-black"
          onClick={handlePlayPause}
        />
      </div>

      {/* Playback Controls */}
      <div className="flex items-center justify-between p-3 bg-gray-800 rounded-lg">
        <div className="flex items-center gap-2">
          <button
            onClick={handlePlayPause}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-sm"
          >
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <span className="text-sm text-gray-400">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>
      </div>

      {/* Timeline Trim */}
      <div className="bg-gray-800 p-4 rounded-lg">
        <p className="text-sm font-medium mb-3">Trim Video</p>

        {/* Visual Timeline */}
        <div 
          ref={timelineRef}
          className="relative bg-gray-700 h-12 rounded mb-4 overflow-hidden cursor-col-resize"
          onClick={(e) => {
            if (!videoRef.current || !duration) return
            const rect = e.currentTarget.getBoundingClientRect()
            const time = ((e.clientX - rect.left) / rect.width) * duration
            videoRef.current.currentTime = time
          }}
        >
          {duration > 0 && (
            <>
              {/* Selection Highlight */}
              <div
                className="absolute bg-blue-500/30 h-full"
                style={{
                  left: `${(startTime / duration) * 100}%`,
                  right: `${100 - (endTime / duration) * 100}%`,
                }}
              />

              {/* Current Playback Position */}
              <div
                className="absolute w-0.5 bg-white h-full pointer-events-none"
                style={{
                  left: `${(currentTime / duration) * 100}%`,
                }}
              />

              {/* Start Handle */}
              <div
                className="absolute top-0 w-1 h-full bg-blue-400 hover:bg-blue-300 cursor-col-resize"
                style={{ left: `${(startTime / duration) * 100}%`, transform: 'translateX(-50%)' }}
                onMouseDown={() => setDraggingHandle('start')}
              />

              {/* End Handle */}
              <div
                className="absolute top-0 w-1 h-full bg-blue-400 hover:bg-blue-300 cursor-col-resize"
                style={{ left: `${(endTime / duration) * 100}%`, transform: 'translateX(-50%)' }}
                onMouseDown={() => setDraggingHandle('end')}
              />
            </>
          )}
        </div>

        {/* Time Inputs */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div>
            <label className="text-xs text-gray-400">Start (s)</label>
            <input
              type="number"
              min="0"
              max={duration}
              step="0.1"
              value={startTime.toFixed(1)}
              onChange={(e) => handleStartChange(parseFloat(e.target.value))}
              className="w-full px-2 py-1 bg-gray-700 rounded text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-gray-400">End (s)</label>
            <input
              type="number"
              min="0"
              max={duration}
              step="0.1"
              value={endTime.toFixed(1)}
              onChange={(e) => handleEndChange(parseFloat(e.target.value))}
              className="w-full px-2 py-1 bg-gray-700 rounded text-sm"
            />
          </div>
        </div>

        <p className="text-xs text-gray-400 mb-4">
          Duration: {formatTime(endTime - startTime)}
        </p>
      </div>

      {/* Export Button */}
      <button
        onClick={() => onExport(startTime, endTime)}
        disabled={isExporting}
        className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg font-medium transition"
      >
        <Download size={20} />
        {isExporting ? 'Exporting...' : 'Export Trimmed Video'}
      </button>
    </div>
  )
}
