'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Play, Pause, Square, X, Timer, Target, RotateCcw, GripVertical } from 'lucide-react'
import { toast } from 'sonner'

const TIMER_START_KEY = 'focusTimerStartTime'
const TIMER_DURATION_KEY = 'focusTimerDuration'
const TIMER_GOAL_ID_KEY = 'focusTimerGoalId'
const TIMER_GOAL_NAME_KEY = 'focusTimerGoalName'
const TIMER_BLOCK_ID_KEY = 'focusTimerBlockId'
const TIMER_IS_BREAK_KEY = 'focusTimerIsBreak'
const TIMER_PAUSED_REMAINING_KEY = 'focusTimerPausedRemaining'
const TIMER_POSITION_KEY = 'focusTimerPosition'

interface UniversalFocusTimerProps {
    onClose?: () => void
}

interface TimerPosition {
    x: number // percentage 0-100
    y: number // percentage 0-100
}

function getDefaultPosition(): TimerPosition {
    if (typeof window === 'undefined') return { x: 70, y: 75 }
    const vw = window.innerWidth
    if (vw < 768) {
        return { x: 5, y: 78 }
    }
    return { x: 72, y: 75 }
}

function loadPosition(): TimerPosition {
    try {
        const stored = localStorage.getItem(TIMER_POSITION_KEY)
        if (stored) {
            const parsed = JSON.parse(stored) as TimerPosition
            if (typeof parsed.x === 'number' && typeof parsed.y === 'number'
                && parsed.x >= 0 && parsed.x <= 100 && parsed.y >= 0 && parsed.y <= 100) {
                return parsed
            }
        }
    } catch {}
    return getDefaultPosition()
}

function savePosition(pos: TimerPosition) {
    try {
        localStorage.setItem(TIMER_POSITION_KEY, JSON.stringify(pos))
    } catch {}
}

function clampToViewport(x: number, y: number): TimerPosition {
    return {
        x: Math.max(2, Math.min(88, x)),
        y: Math.max(2, Math.min(88, y)),
    }
}

export default function UniversalFocusTimer({ onClose }: UniversalFocusTimerProps) {
    const [timeLeft, setTimeLeft] = useState(0)
    const [isRunning, setIsRunning] = useState(false)
    const [isBreak, setIsBreak] = useState(false)
    const [goalName, setGoalName] = useState<string | null>(null)
    const [totalDuration, setTotalDuration] = useState(0)
    const [isMinimized, setIsMinimized] = useState(false)
    const intervalRef = useRef<NodeJS.Timeout | null>(null)

    // Drag state
    const [position, setPosition] = useState<TimerPosition>(getDefaultPosition)
    const [isDragging, setIsDragging] = useState(false)
    const dragStartRef = useRef<{ x: number; y: number; startX: number; startY: number; pointerId: number } | null>(null)
    const hasMoved = useRef(false)
    const elementRef = useRef<HTMLDivElement>(null)
    const positionRef = useRef(position)
    positionRef.current = position

    // Load persisted position on mount
    useEffect(() => {
        setPosition(loadPosition())
    }, [])

    // Revalidate position on viewport resize
    useEffect(() => {
        const handleResize = () => {
            setPosition(prev => clampToViewport(prev.x, prev.y))
        }
        window.addEventListener('resize', handleResize)
        return () => window.removeEventListener('resize', handleResize)
    }, [])

    // Pointer-based drag with capture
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

            const dxPercent = (dx / vw) * 100
            const dyPercent = (dy / vh) * 100

            const newX = dragStartRef.current.startX + dxPercent
            const newY = dragStartRef.current.startY + dyPercent

            const clamped = clampToViewport(newX, newY)
            setPosition(clamped)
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

    const calculateRemaining = useCallback(() => {
        const storedStart = localStorage.getItem(TIMER_START_KEY)
        const storedDuration = localStorage.getItem(TIMER_DURATION_KEY)
        const storedGoalName = localStorage.getItem(TIMER_GOAL_NAME_KEY)
        const storedBreak = localStorage.getItem(TIMER_IS_BREAK_KEY)
        const pausedRemaining = localStorage.getItem(TIMER_PAUSED_REMAINING_KEY)

        if (pausedRemaining && storedDuration) {
            const remaining = parseInt(pausedRemaining)
            if (remaining > 0) {
                return { remaining, duration: parseInt(storedDuration), goalName: storedGoalName, isBreak: storedBreak === 'true', isPaused: true }
            }
        }

        if (!storedStart || !storedDuration) return null

        const startTime = parseInt(storedStart)
        const duration = parseInt(storedDuration)
        const elapsed = Math.floor((Date.now() - startTime) / 1000)
        const remaining = Math.max(0, duration * 60 - elapsed)

        return { remaining, duration, goalName: storedGoalName, isBreak: storedBreak === 'true', isPaused: false }
    }, [])

    useEffect(() => {
        const data = calculateRemaining()
        if (data && data.remaining > 0) {
            setTimeLeft(data.remaining)
            setTotalDuration(data.duration * 60)
            setGoalName(data.goalName)
            setIsBreak(data.isBreak)
            setIsRunning(!data.isPaused)
        }
    }, [calculateRemaining])

    useEffect(() => {
        if (isRunning && timeLeft > 0) {
            intervalRef.current = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev <= 1) {
                        setIsRunning(false)
                        const storedDuration = localStorage.getItem(TIMER_DURATION_KEY)
                        const storedGoalId = localStorage.getItem(TIMER_GOAL_ID_KEY)
                        const storedGoalName = localStorage.getItem(TIMER_GOAL_NAME_KEY)
                        const storedBlockId = localStorage.getItem(TIMER_BLOCK_ID_KEY)
                        const storedIsBreak = localStorage.getItem(TIMER_IS_BREAK_KEY)
                        if (storedDuration) {
                            const totalSeconds = parseInt(storedDuration) * 60
                            const elapsedSeconds = totalSeconds - prev
                            saveSessionOnComplete(
                                parseInt(storedDuration),
                                storedGoalId || null,
                                storedGoalName || null,
                                storedBlockId || null,
                                storedIsBreak === 'true',
                                elapsedSeconds
                            )
                        }
                        localStorage.removeItem(TIMER_START_KEY)
                        localStorage.removeItem(TIMER_DURATION_KEY)
                        localStorage.removeItem(TIMER_GOAL_ID_KEY)
                        localStorage.removeItem(TIMER_GOAL_NAME_KEY)
                        localStorage.removeItem(TIMER_BLOCK_ID_KEY)
                        localStorage.removeItem(TIMER_IS_BREAK_KEY)
                        window.dispatchEvent(new Event('focusTimerStopped'))
                        return 0
                    }
                    return prev - 1
                })
            }, 1000)
        }
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current)
        }
    }, [isRunning, timeLeft])

    useEffect(() => {
        if (!isRunning) return
        const heartbeat = setInterval(() => {
            fetch('/api/health').catch(() => {})
        }, 180000)
        return () => clearInterval(heartbeat)
    }, [isRunning])

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60)
        const s = seconds % 60
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    }

    const progress = totalDuration > 0 ? ((totalDuration - timeLeft) / totalDuration) * 100 : 0

    const handlePause = () => {
        setIsRunning(false)
        if (intervalRef.current) clearInterval(intervalRef.current)
        localStorage.setItem(TIMER_PAUSED_REMAINING_KEY, timeLeft.toString())
        localStorage.removeItem(TIMER_START_KEY)
    }

    const handleResume = () => {
        localStorage.removeItem(TIMER_PAUSED_REMAINING_KEY)
        localStorage.setItem(TIMER_START_KEY, Date.now().toString())
        setIsRunning(true)
    }

    const handleReset = () => {
        setIsRunning(false)
        setTimeLeft(0)
        localStorage.removeItem(TIMER_START_KEY)
        localStorage.removeItem(TIMER_DURATION_KEY)
        localStorage.removeItem(TIMER_GOAL_ID_KEY)
        localStorage.removeItem(TIMER_GOAL_NAME_KEY)
        localStorage.removeItem(TIMER_BLOCK_ID_KEY)
        localStorage.removeItem(TIMER_IS_BREAK_KEY)
        localStorage.removeItem(TIMER_PAUSED_REMAINING_KEY)
        window.dispatchEvent(new Event('focusTimerStopped'))
        onClose?.()
    }

    const handleStop = async () => {
        const storedDuration = localStorage.getItem(TIMER_DURATION_KEY)
        const storedGoalId = localStorage.getItem(TIMER_GOAL_ID_KEY)
        const storedGoalName = localStorage.getItem(TIMER_GOAL_NAME_KEY)
        const storedBlockId = localStorage.getItem(TIMER_BLOCK_ID_KEY)
        if (!storedDuration) {
            handleReset()
            return
        }

        const durationMinutes = parseInt(storedDuration)
        const totalSeconds = durationMinutes * 60
        const elapsedSeconds = totalSeconds - timeLeft
        const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60))

        if (!isBreak && elapsedSeconds >= 60) {
            try {
                const response = await fetch('/api/focus-sessions', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        duration: elapsedMinutes,
                        goalId: storedGoalId || null,
                        goalName: storedGoalName || null,
                        dailyBlockId: storedBlockId || null,
                        completed: true,
                    }),
                })
                if (response.ok) {
                    toast.success(`${elapsedMinutes} min focus session saved!`)
                }
            } catch {}
        }

        handleReset()
    }

    const saveSessionOnComplete = useCallback(async (durationMinutes: number, goalId: string | null, goalName: string | null, dailyBlockId: string | null, isBreak: boolean, elapsedSeconds: number) => {
        if (isBreak || elapsedSeconds < 60) return
        const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60))
        try {
            await fetch('/api/focus-sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    duration: elapsedMinutes,
                    goalId,
                    goalName,
                    dailyBlockId,
                    completed: true,
                }),
            })
        } catch {}
    }, [])

    if (timeLeft === 0 && !isRunning) return null

    if (isMinimized) {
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
                }}
                onPointerDown={handlePointerDown}
                className={`flex items-center gap-2 px-3 py-2 bg-card border border-border/50 rounded-full shadow-lg hover:shadow-xl transition-shadow min-h-[44px] ${isDragging ? 'scale-105 shadow-xl' : ''}`}
            >
                <GripVertical size={12} className="text-muted-foreground/40 flex-shrink-0" />
                <Timer size={14} className={isBreak ? 'text-verdigris' : 'text-primary'} />
                <span className="text-xs tabular-mono font-medium">{formatTime(timeLeft)}</span>
                {isBreak && <span className="text-[10px] text-verdigris/70">break</span>}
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
                width: '256px',
            }}
            onPointerDown={handlePointerDown}
            className={`bg-card border border-border/50 rounded-xl shadow-xl overflow-hidden transition-shadow ${isDragging ? 'shadow-2xl ring-2 ring-primary/20 scale-[1.02]' : ''}`}
        >
            {/* Header — drag handle */}
            <div className="flex items-center justify-between px-3 py-2 border-b border-border/30 bg-muted/30 cursor-grab active:cursor-grabbing">
                <div className="flex items-center gap-2">
                    <GripVertical size={12} className="text-muted-foreground/40 flex-shrink-0" />
                    <Target size={12} className={isBreak ? 'text-verdigris' : 'text-primary'} />
                    <span className="text-xs font-medium truncate max-w-[120px]">
                        {isBreak ? 'Break' : goalName || 'Focus Session'}
                    </span>
                </div>
                <div className="flex items-center gap-1">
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
                    {formatTime(timeLeft)}
                </div>
                <div className="mt-2 h-1 bg-muted/50 rounded-full overflow-hidden" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label="Timer progress">
                    <div
                        className={`h-full rounded-full transition-all duration-1000 ${isBreak ? 'bg-verdigris' : 'ink-fill'}`}
                        style={{ width: `${progress}%` }}
                    />
                </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-2 px-4 pb-3">
                {isRunning ? (
                    <button
                        onClick={(e) => { e.stopPropagation(); handlePause() }}
                        className="flex items-center gap-1.5 px-3 py-2 bg-muted/50 rounded-lg text-xs font-medium hover:bg-muted transition-colors"
                        aria-label="Pause timer"
                    >
                        <Pause size={12} />
                        Pause
                    </button>
                ) : (
                    <button
                        onClick={(e) => { e.stopPropagation(); handleResume() }}
                        className="flex items-center gap-1.5 px-3 py-2 bg-primary text-primary-foreground rounded-lg text-xs font-medium hover:bg-primary/90 transition-colors"
                        aria-label="Resume timer"
                    >
                        <Play size={12} />
                        Resume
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
                    aria-label="Stop and save session"
                >
                    <Square size={12} />
                    Save
                </button>
            </div>
        </div>
    )
}
