'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { toast } from 'sonner'
import { useXP } from '@/hooks/useXP'

interface Goal {
    id: string
    name: string
    type: string
    status?: string
}

interface FocusTimerProps {
    defaultMinutes?: number
    onComplete?: () => void
    goalName?: string
    initialGoalId?: string | null
}

// Storage keys
const TIMER_START_KEY = 'focusTimerStartTime'
const TIMER_DURATION_KEY = 'focusTimerDuration'
const TIMER_GOAL_KEY = 'focusTimerGoalId'
const DEVICE_ID_KEY = 'focusDeviceId'

// Get or create device ID
function getDeviceId() {
    let deviceId = localStorage.getItem(DEVICE_ID_KEY)
    if (!deviceId) {
        deviceId = 'device-' + Math.random().toString(36).substr(2, 9)
        localStorage.setItem(DEVICE_ID_KEY, deviceId)
    }
    return deviceId
}

// Sync active session with server
async function syncActiveSession(action: 'start' | 'stop', duration?: number, goalId?: string) {
    const deviceId = getDeviceId()
    try {
        if (action === 'start') {
            await fetch('/api/focus-sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    action: 'start',
                    durationMinutes: duration,
                    goalId,
                    deviceId 
                })
            })
        } else {
            await fetch('/api/focus-sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    action: 'stop',
                    deviceId 
                })
            })
        }
    } catch (e) {
        console.log('Session sync failed (offline mode)')
    }
}

export default function FocusTimer({
    defaultMinutes = 25,
    onComplete,
    goalName,
    initialGoalId
}: FocusTimerProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [minutes, setMinutes] = useState(defaultMinutes)
    const [seconds, setSeconds] = useState(0)
    const [isRunning, setIsRunning] = useState(false)
    const [isPaused, setIsPaused] = useState(false)
    const [goals, setGoals] = useState<Goal[]>([])
    const [selectedGoalId, setSelectedGoalId] = useState<string | null>(initialGoalId || null)
    const [sessionNote, setSessionNote] = useState('')
    const [showNoteInput, setShowNoteInput] = useState(false)
    const audioRef = useRef<HTMLAudioElement | null>(null)
    const intervalRef = useRef<NodeJS.Timeout | null>(null)
    const startTimeRef = useRef<number | null>(null)
    const { addXP, celebrateLevelUp, XP_REWARDS } = useXP()

    // Calculate elapsed time from localStorage (works even when app was in background)
    const calculateElapsedTime = useCallback(() => {
        const storedStart = localStorage.getItem(TIMER_START_KEY)
        const storedDuration = localStorage.getItem(TIMER_DURATION_KEY)
        
        if (!storedStart || !storedDuration) return null
        
        const startTime = parseInt(storedStart)
        const totalDuration = parseInt(storedDuration) * 60 // convert to seconds
        const elapsed = Math.floor((Date.now() - startTime) / 1000)
        
        return { elapsed, totalDuration }
    }, [])

    // Get selected goal name
    const currentGoal = goals.find(g => g.id === selectedGoalId)
    const displayGoalName = goalName || currentGoal?.name

    // Calculate progress percentage
    const totalSeconds = defaultMinutes * 60
    const remainingSeconds = minutes * 60 + seconds
    const progress = ((totalSeconds - remainingSeconds) / totalSeconds) * 100

    const playNotification = useCallback(() => {
        // Use Web Audio API for notification sound
        try {
            const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
            const oscillator = audioContext.createOscillator()
            const gainNode = audioContext.createGain()

            oscillator.connect(gainNode)
            gainNode.connect(audioContext.destination)

            oscillator.frequency.value = 800
            oscillator.type = 'sine'
            gainNode.gain.value = 0.3

            oscillator.start()
            setTimeout(() => oscillator.stop(), 200)
            setTimeout(() => {
                const osc2 = audioContext.createOscillator()
                osc2.connect(gainNode)
                osc2.frequency.value = 1000
                osc2.type = 'sine'
                osc2.start()
                setTimeout(() => osc2.stop(), 200)
            }, 300)
        } catch (e) {
            console.log('Audio notification failed', e)
        }
    }, [])

    // Restore timer state when component mounts (in case user returns after background)
    useEffect(() => {
        const timeData = calculateElapsedTime()
        
        if (timeData && timeData.elapsed < timeData.totalDuration) {
            // Timer was running and still within duration
            const remaining = timeData.totalDuration - timeData.elapsed
            setMinutes(Math.floor(remaining / 60))
            setSeconds(remaining % 60)
            
            // Restore goal
            const storedGoal = localStorage.getItem(TIMER_GOAL_KEY)
            if (storedGoal) {
                setSelectedGoalId(storedGoal)
            }
            
            setIsRunning(true)
            
            toast.info('⏱️ Timer restored! You were in a focus session.')
        } else if (timeData && timeData.elapsed >= timeData.totalDuration) {
            // Timer completed while in background - auto-save
            const timeSpent = timeData.totalDuration
            
            localStorage.removeItem(TIMER_START_KEY)
            localStorage.removeItem(TIMER_DURATION_KEY)
            localStorage.removeItem(TIMER_GOAL_KEY)
            
            playNotification()
            
            const goalId = localStorage.getItem(TIMER_GOAL_KEY)
            const goalObj = goals.find(g => g.id === goalId)
            const goalName = goalObj?.name
            
            toast.success(`🎉 Focus session complete! (${Math.round(timeSpent / 60)} min)`, {
                description: goalName ? `Great work on ${goalName}!` : 'Time for a break!',
            })
            
            // Save the session automatically
            fetch('/api/focus-sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    duration: Math.round(timeSpent / 60),
                    goalId: goalId,
                    completed: true
                })
            }).catch(console.error)
            
            onComplete?.()
        }
    }, [calculateElapsedTime, onComplete, goals, playNotification])

    // Fetch active goals
    useEffect(() => {
        if (isOpen) {
            fetch('/api/goals')
                .then(res => res.json())
                .then(data => {
                    if (data.success && data.data) {
                        setGoals(data.data.filter((g: Goal) => g.status === 'ACTIVE'))
                    }
                })
                .catch(console.error)
        }
    }, [isOpen])

    // Timer tick with localStorage sync
    useEffect(() => {
        if (isRunning && !isPaused) {
            intervalRef.current = setInterval(() => {
                setSeconds(prev => {
                    if (prev === 0) {
                        if (minutes === 0) {
                            // Timer complete!
                            setIsRunning(false)
                            
                            // Clear storage
                            localStorage.removeItem(TIMER_START_KEY)
                            localStorage.removeItem(TIMER_DURATION_KEY)
                            localStorage.removeItem(TIMER_GOAL_KEY)
                            
                            playNotification()
                            setShowNoteInput(true)
                            toast.success(`🎉 Focus session complete!`, {
                                description: displayGoalName ? `Great work on ${displayGoalName}!` : 'Time for a break!',
                            })
                            onComplete?.()
                            return 0
                        }
                        setMinutes(m => m - 1)
                        return 59
                    }
                    return prev - 1
                })
            }, 1000)
        }

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current)
            }
        }
    }, [isRunning, isPaused, minutes, goalName, displayGoalName, onComplete, playNotification])

    const handleStart = () => {
        // Save start time to localStorage (for background tracking)
        localStorage.setItem(TIMER_START_KEY, Date.now().toString())
        localStorage.setItem(TIMER_DURATION_KEY, minutes.toString())
        if (selectedGoalId) {
            localStorage.setItem(TIMER_GOAL_KEY, selectedGoalId)
        }
        
        startTimeRef.current = Date.now()
        setIsRunning(true)
        setIsPaused(false)
        
        // Dispatch storage event for cross-tab sync
        window.dispatchEvent(new StorageEvent('storage', { key: TIMER_START_KEY }))
        
        // Sync with server
        syncActiveSession('start', minutes, selectedGoalId || undefined)
    }

    const handlePause = () => {
        setIsPaused(!isPaused)
    }

    const handleReset = () => {
        setIsRunning(false)
        setIsPaused(false)
        setMinutes(defaultMinutes)
        setSeconds(0)
        
        // Clear storage
        localStorage.removeItem(TIMER_START_KEY)
        localStorage.removeItem(TIMER_DURATION_KEY)
        localStorage.removeItem(TIMER_GOAL_KEY)
        
        // Dispatch storage event for cross-tab sync
        window.dispatchEvent(new StorageEvent('storage', { key: TIMER_START_KEY }))
        
        // Sync with server
        syncActiveSession('stop')
    }

    // Stop the timer early and calculate the actual time spent
    const handleStop = async () => {
        if (!isRunning) return
        
        // Calculate time spent (total time - remaining time)
        const totalConfiguredSeconds = defaultMinutes * 60
        const remainingSeconds = minutes * 60 + seconds
        const timeSpentSeconds = totalConfiguredSeconds - remainingSeconds
        
        // Minimum 1 minute to save
        if (timeSpentSeconds < 60) {
            toast.info('Focus session too short (less than 1 minute). Not saved.')
            handleReset()
            setIsOpen(false)
            return
        }

        const timeSpentMinutes = Math.round(timeSpentSeconds / 60)
        
        // Stop the timer
        setIsRunning(false)
        setIsPaused(false)

        // Clear storage
        localStorage.removeItem(TIMER_START_KEY)
        localStorage.removeItem(TIMER_DURATION_KEY)
        localStorage.removeItem(TIMER_GOAL_KEY)

        // Sync with server (stop tracking this device's session)
        syncActiveSession('stop')

        // Save the session
        try {
            await fetch('/api/focus-sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    duration: timeSpentMinutes,
                    goalId: selectedGoalId,
                    goalName: currentGoal?.name,
                    completed: true,
                    note: sessionNote || undefined
                })
            })
            
            toast.success(`🎉 ${timeSpentMinutes} min focus session saved!`, {
                description: displayGoalName ? `Great work on ${displayGoalName}!` : 'Keep it up!',
            })
            
            onComplete?.()
        } catch (e) {
            console.error('Failed to save session', e)
            toast.error('Failed to save session')
        }

        // Reset timer
        setMinutes(defaultMinutes)
        setSeconds(0)
        setIsOpen(false)
    }

    const handleSetTime = (mins: number) => {
        if (!isRunning) {
            setMinutes(mins)
            setSeconds(0)
        }
    }

    // Save focus session to API
    const saveSession = async () => {
        const duration = defaultMinutes - minutes - (seconds > 0 ? 0 : 1)
        if (duration < 1) return

        try {
            await fetch('/api/focus-sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    duration,
                    goalId: selectedGoalId,
                    goalName: currentGoal?.name,
                    completed: true,
                    note: sessionNote || undefined
                })
            })

            // Award XP for focus session
            const xpAmount = XP_REWARDS.COMPLETE_FOCUS_SESSION
            const { leveledUp, newLevel } = addXP(xpAmount, `Focus session: ${duration} min`)
            
            toast.success(`⏱️ ${duration} min session saved! +${xpAmount} XP`)
            
            if (leveledUp) {
                const title = celebrateLevelUp(newLevel)
                toast.success(`🎉 Level Up! You reached ${title}!`, {
                    duration: 5000,
                })
            }
        } catch (e) {
            console.error('Failed to save session', e)
        }
    }

    const formatTime = (m: number, s: number) => {
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    }

    return (
        <>
            {/* Timer Button */}
            <button
                onClick={() => setIsOpen(true)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all
                    ${isRunning
                        ? 'bg-primary text-primary-foreground animate-pulse'
                        : 'bg-secondary/50 text-foreground hover:bg-secondary'
                    }`}
            >
                <span>⏱️</span>
                {isRunning && (
                    <span className="font-mono text-sm font-bold">
                        {formatTime(minutes, seconds)}
                    </span>
                )}
                {!isRunning && <span className="text-sm">Focus Timer</span>}
            </button>

            {/* Timer Modal */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    onClick={() => setIsOpen(false)}
                >
                    <div
                        className="bg-background border border-border rounded-2xl p-8 max-w-sm w-full shadow-xl text-center"
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-bold text-foreground">
                                ⏱️ Focus Timer
                            </h2>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="text-muted-foreground hover:text-foreground"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Goal Selector */}
                        {goals.length > 0 && (
                            <div className="mb-4">
                                <label className="block text-sm text-muted-foreground mb-1 text-left">Select Goal</label>
                                <select
                                    value={selectedGoalId || ''}
                                    onChange={(e) => setSelectedGoalId(e.target.value || null)}
                                    disabled={isRunning}
                                    className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm"
                                >
                                    <option value="">No goal (general focus)</option>
                                    {goals.map(goal => (
                                        <option key={goal.id} value={goal.id}>
                                            {goal.type === 'CORE' ? '🎯' : '🛰️'} {goal.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {/* Goal Name Display */}
                        {displayGoalName && (
                            <p className="text-muted-foreground text-sm mb-4">
                                Focusing on: <span className="text-foreground font-medium">{displayGoalName}</span>
                            </p>
                        )}

                        {/* Timer Display */}
                        <div className="relative mb-6">
                            {/* Progress Ring */}
                            <svg className="w-48 h-48 mx-auto transform -rotate-90">
                                <circle
                                    cx="96"
                                    cy="96"
                                    r="88"
                                    fill="transparent"
                                    stroke="currentColor"
                                    strokeWidth="8"
                                    className="text-secondary"
                                />
                                <circle
                                    cx="96"
                                    cy="96"
                                    r="88"
                                    fill="transparent"
                                    stroke="currentColor"
                                    strokeWidth="8"
                                    strokeLinecap="round"
                                    strokeDasharray={553}
                                    strokeDashoffset={553 - (553 * progress) / 100}
                                    className="text-primary transition-all duration-1000"
                                />
                            </svg>
                            {/* Time Display */}
                            <div className="absolute inset-0 flex items-center justify-center">
                                <span className="text-5xl font-mono font-bold text-foreground">
                                    {formatTime(minutes, seconds)}
                                </span>
                            </div>
                        </div>

                        {/* Quick Time Presets */}
                        {!isRunning && (
                            <div className="flex justify-center gap-2 mb-6">
                                {[15, 25, 45, 60].map(mins => (
                                    <button
                                        key={mins}
                                        onClick={() => handleSetTime(mins)}
                                        className={`px-3 py-1 rounded-lg text-sm transition-colors
                                            ${minutes === mins && seconds === 0
                                                ? 'bg-primary text-primary-foreground'
                                                : 'bg-secondary text-foreground hover:bg-secondary/80'
                                            }`}
                                    >
                                        {mins}m
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Controls */}
                        <div className="flex justify-center gap-3">
                            {!isRunning ? (
                                <button
                                    onClick={handleStart}
                                    className="bg-primary text-primary-foreground px-6 py-3 rounded-xl 
                                        hover:bg-primary/90 transition-colors font-semibold text-lg"
                                >
                                    ▶ Start Focus
                                </button>
                            ) : (
                                <>
                                    <button
                                        onClick={handlePause}
                                        className={`px-4 py-2 rounded-lg transition-colors font-medium
                                            ${isPaused
                                                ? 'bg-primary text-primary-foreground'
                                                : 'bg-secondary text-foreground hover:bg-secondary/80'
                                            }`}
                                    >
                                        {isPaused ? '▶ Resume' : '⏸ Pause'}
                                    </button>
                                    <button
                                        onClick={handleStop}
                                        className="bg-amber-500/20 text-amber-500 px-4 py-2 rounded-lg 
                                            hover:bg-amber-500/30 transition-colors font-medium"
                                    >
                                        ⏹ Stop & Save
                                    </button>
                                    <button
                                        onClick={handleReset}
                                        className="bg-destructive/20 text-destructive px-4 py-2 rounded-lg 
                                            hover:bg-destructive/30 transition-colors font-medium"
                                    >
                                        ↺ Reset
                                    </button>
                                </>
                            )}
                        </div>

                        {/* Status */}
                        {isRunning && (
                            <div className="mt-4">
                                <p className="text-muted-foreground text-sm">
                                    {isPaused ? '⏸ Paused' : '🎯 Stay focused!'}
                                </p>
                                <p className="text-muted-foreground text-xs mt-1">
                                    💡 Timer works while this page is open. Switch tabs carefully on mobile.
                                </p>
                            </div>
                        )}

                        {/* Session Note Input (after completion) */}
                        {showNoteInput && (
                            <div className="mt-4 p-3 bg-secondary/50 rounded-lg">
                                <label className="block text-sm text-muted-foreground mb-1 text-left">
                                    Add a note about this session
                                </label>
                                <textarea
                                    value={sessionNote}
                                    onChange={(e) => setSessionNote(e.target.value)}
                                    placeholder="What did you accomplish? Any blockers?"
                                    className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm resize-none"
                                    rows={2}
                                />
                                <button
                                    onClick={() => {
                                        setShowNoteInput(false)
                                        setSessionNote('')
                                    }}
                                    className="mt-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm"
                                >
                                    Save Note
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    )
}
