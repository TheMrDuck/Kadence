'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Play, Pause, Square, X, Timer, Target, RotateCcw, GripVertical } from 'lucide-react'
import { toast } from 'sonner'
import { useFocusTimer } from '@/hooks/useFocusTimer'
import { getPosition, savePosition } from '@/lib/focus-timer/local-storage'

interface TimerPosition {
  x: number
  y: number
}

function clampToViewport(x: number, y: number): TimerPosition {
  return {
    x: Math.max(2, Math.min(88, x)),
    y: Math.max(2, Math.min(88, y)),
  }
}

interface UniversalFocusTimerProps {
  onClose?: () => void
}

export default function UniversalFocusTimer({ onClose }: UniversalFocusTimerProps) {
  const timer = useFocusTimer()
  const [isMinimized, setIsMinimized] = useState(false)
  const [position, setPosition] = useState<TimerPosition>({ x: 72, y: 75 })
  const [isDragging, setIsDragging] = useState(false)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const dragStartRef = useRef<{ x: number; y: number; startX: number; startY: number; pointerId: number } | null>(null)
  const hasMoved = useRef(false)
  const elementRef = useRef<HTMLDivElement>(null)
  const positionRef = useRef(position)
  positionRef.current = position

  // Load persisted position
  useEffect(() => {
    setPosition(getPosition())
  }, [])

  // Revalidate on resize
  useEffect(() => {
    const handleResize = () => setPosition((prev) => clampToViewport(prev.x, prev.y))
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Pointer-based drag
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    const target = e.target as HTMLElement
    if (target.closest('button, input, textarea, select, a, [role="button"]')) return

    e.preventDefault()
    e.stopPropagation()

    const el = elementRef.current
    if (!el) return
    el.setPointerCapture(e.pointerId)

    const vw = window.innerWidth
    const vh = window.innerHeight

    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startX: position.x,
      startY: position.y,
      pointerId: e.pointerId,
    }
    hasMoved.current = false

    const onPointerMove = (ev: PointerEvent) => {
      if (!dragStartRef.current) return
      const dx = ev.clientX - dragStartRef.current.x
      const dy = ev.clientY - dragStartRef.current.y
      if (!hasMoved.current && Math.abs(dx) < 4 && Math.abs(dy) < 4) return
      hasMoved.current = true
      const newX = dragStartRef.current.startX + (dx / vw) * 100
      const newY = dragStartRef.current.startY + (dy / vh) * 100
      setPosition(clampToViewport(newX, newY))
      setIsDragging(true)
    }

    const onPointerUp = (ev: PointerEvent) => {
      el.removeEventListener('pointermove', onPointerMove)
      el.removeEventListener('pointerup', onPointerUp)
      el.removeEventListener('pointercancel', onPointerCancel)
      try { el.releasePointerCapture(ev.pointerId) } catch {}
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
      if (hasMoved.current) {
        setIsDragging(false)
        savePosition(clampToViewport(positionRef.current.x, positionRef.current.y))
      }
      dragStartRef.current = null
      hasMoved.current = false
    }

    const onPointerCancel = (ev: PointerEvent) => {
      el.removeEventListener('pointermove', onPointerMove)
      el.removeEventListener('pointerup', onPointerUp)
      el.removeEventListener('pointercancel', onPointerCancel)
      try { el.releasePointerCapture(ev.pointerId) } catch {}
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
      setIsDragging(false)
      dragStartRef.current = null
      hasMoved.current = false
    }

    el.addEventListener('pointermove', onPointerMove)
    el.addEventListener('pointerup', onPointerUp)
    el.addEventListener('pointercancel', onPointerCancel)
    document.body.style.userSelect = 'none'
    document.body.style.cursor = 'grabbing'
  }, [position])

  const handleStop = async () => {
    if (!timer.session || timer.isBreak) {
      timer.reset()
      return
    }
    const elapsedSec = (timer.session.originalTargetMs - timer.remainingMs) / 1000
    if (elapsedSec < 60) {
      toast.info('Focus session too short (less than 1 minute). Not saved.')
      timer.reset()
      return
    }
    await timer.complete()
    toast.success('Session saved!')
  }

  const handleReset = () => {
    timer.reset()
    onClose?.()
  }

  // Don't render if no active session
  if (!timer.isActive && !timer.isBreak) return null

  const displaySeconds = Math.ceil(timer.remainingMs / 1000)
  const mins = Math.floor(displaySeconds / 60)
  const secs = displaySeconds % 60
  const displayTime = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`

  // Sync indicator
  const syncLabel = timer.syncStatus === 'syncing' ? '↻' : timer.syncStatus === 'failed' ? '⚠' : ''

  if (isMinimized) {
    return (
      <div
        ref={elementRef}
        style={{
          position: 'fixed',
          left: `${position.x}%`,
          top: `${position.y}%`,
          zIndex: isDragging ? 60 : 50,
          touchAction: 'none',
          userSelect: 'none',
        }}
        onPointerDown={handlePointerDown}
        className={`flex items-center gap-2 px-3 py-2 bg-card border border-border/50 rounded-full shadow-hover hover:shadow-modal transition-shadow min-h-[44px] ${isDragging ? 'scale-105 shadow-modal' : ''}`}
      >
        <GripVertical size={12} className="text-muted-foreground/40 flex-shrink-0" />
        <Timer size={14} className={timer.isBreak ? 'text-verdigris' : 'text-primary'} />
        <span className="text-xs tabular-mono font-medium">{displayTime}</span>
        {timer.isBreak && <span className="text-[10px] text-verdigris/70">break</span>}
        {syncLabel && <span className="text-[10px]">{syncLabel}</span>}
        <button
          onClick={(e) => { e.stopPropagation(); setIsMinimized(false) }}
          className="touch-target-sm text-muted-foreground/40 hover:text-foreground transition-colors ml-1"
          aria-label="Expand focus timer"
        >
          <X size={12} />
        </button>
      </div>
    )
  }

  return (
    <div
      ref={elementRef}
      style={{
        position: 'fixed',
        left: `${position.x}%`,
        top: `${position.y}%`,
        zIndex: isDragging ? 9999 : 50,
        touchAction: 'none',
        userSelect: 'none',
        width: 'min(256px, 85vw)',
      }}
      onPointerDown={handlePointerDown}
      className={`bg-card border border-border/50 rounded-xl shadow-modal overflow-hidden transition-shadow ${isDragging ? 'shadow-modal ring-2 ring-primary/20 scale-[1.02]' : ''}`}
    >
      {/* Header — drag handle */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border/30 bg-muted/30 cursor-grab active:cursor-grabbing">
        <div className="flex items-center gap-2">
          <GripVertical size={12} className="text-muted-foreground/40 flex-shrink-0" />
          <Target size={12} className={timer.isBreak ? 'text-verdigris' : 'text-primary'} />
          <span className="text-xs font-medium truncate max-w-[120px]">
            {timer.isBreak ? 'Break' : timer.session?.goalName || 'Focus Session'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {syncLabel && <span className="text-[10px] mr-1">{syncLabel}</span>}
          <button
            onClick={(e) => { e.stopPropagation(); setIsMinimized(true) }}
            className="touch-target-sm text-muted-foreground/40 hover:text-foreground transition-colors"
            title="Minimize"
            aria-label="Minimize timer"
          >
            <X size={12} />
          </button>
        </div>
      </div>

      {/* Timer Display */}
      <div className="px-4 py-3 text-center">
        <div className="text-3xl font-display tabular-mono text-foreground">
          {displayTime}
        </div>
        <div className="mt-2 h-1 bg-muted/50 rounded-full overflow-hidden" role="progressbar" aria-valuenow={Math.round(timer.progress)} aria-valuemin={0} aria-valuemax={100} aria-label="Timer progress">
          <div
            className={`h-full rounded-full transition-[width] duration-1000 ${timer.isBreak ? 'bg-verdigris' : 'ink-fill'}`}
            style={{ width: `${timer.progress}%` }}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-2 px-4 pb-3">
        {timer.isPaused ? (
          <button
            onClick={(e) => { e.stopPropagation(); timer.resume() }}
            className="flex items-center gap-1.5 px-3 py-2 bg-primary text-primary-foreground rounded-lg text-xs font-medium hover:bg-primary/90 transition-colors"
            aria-label="Resume timer"
          >
            <Play size={12} />
            Resume
          </button>
        ) : (
          <button
            onClick={(e) => { e.stopPropagation(); timer.pause() }}
            className="flex items-center gap-1.5 px-3 py-2 bg-muted/50 rounded-lg text-xs font-medium hover:bg-muted transition-colors"
            aria-label="Pause timer"
          >
            <Pause size={12} />
            Pause
          </button>
        )}
        <button
          onClick={(e) => { e.stopPropagation(); handleReset() }}
          className="flex items-center gap-1.5 px-3 py-2 bg-muted/50 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          aria-label="Reset timer"
        >
          <RotateCcw size={12} />
          Reset
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); handleStop() }}
          className="flex items-center gap-1.5 px-3 py-2 bg-muted/50 rounded-lg text-xs font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
          aria-label={timer.isBreak ? 'End break' : 'Stop and save session'}
        >
          <Square size={12} />
          {timer.isBreak ? 'End' : 'Save'}
        </button>
      </div>
    </div>
  )
}
