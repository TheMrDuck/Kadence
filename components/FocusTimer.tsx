'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { toast } from 'sonner'
import EmptyState from './EmptyState'

interface Goal {
    id: string
    name: string
    type: string
    status: string
    estimatedMinutes: number
    currentStreak?: number
}

interface FocusSession {
    id: string
    goalId: string | null
    goalName: string | null
    duration: number
    completedAt: string
}

// Ambient sound options
const AMBIENT_SOUNDS = [
    { id: 'none', name: 'None', icon: '🔇' },
    { id: 'rain', name: 'Rain', icon: '🌧️' },
    { id: 'lofi', name: 'Lo-Fi', icon: '🎵' },
    { id: 'nature', name: 'Nature', icon: '🌿' },
    { id: 'cafe', name: 'Café', icon: '☕' },
]

// Break activity suggestions
const BREAK_ACTIVITIES = [
    { icon: '🚶', activity: 'Take a short walk' },
    { icon: '💧', activity: 'Drink some water' },
    { icon: '🧘', activity: 'Do some stretches' },
    { icon: '👀', activity: 'Rest your eyes (20-20-20 rule)' },
    { icon: '🌬️', activity: 'Deep breathing exercises' },
]

interface FocusTimerProps {
    initialGoalId?: string | null
    initialBlockId?: string | null
}

export default function FocusTimer({ initialGoalId, initialBlockId }: FocusTimerProps = {}) {

    // Timer state — initialized from localStorage if an active session exists
    const [timeLeft, setTimeLeft] = useState(() => {
        if (typeof window === 'undefined') return 25 * 60
        const storedStart = localStorage.getItem('focusTimerStartTime')
        const storedDuration = localStorage.getItem('focusTimerDuration')
        if (storedStart && storedDuration) {
            const elapsed = Math.floor((Date.now() - parseInt(storedStart)) / 1000)
            const total = parseInt(storedDuration) * 60
            const remaining = Math.max(0, total - elapsed)
            if (remaining > 0) return remaining
        }
        return 25 * 60
    })
    const [workDuration, setWorkDuration] = useState(25)
    const [breakDuration, setBreakDuration] = useState(5)
    const [isActive, setIsActive] = useState(() => {
        if (typeof window === 'undefined') return false
        const storedStart = localStorage.getItem('focusTimerStartTime')
        const storedDuration = localStorage.getItem('focusTimerDuration')
        if (storedStart && storedDuration) {
            const elapsed = Math.floor((Date.now() - parseInt(storedStart)) / 1000)
            const total = parseInt(storedDuration) * 60
            return elapsed < total
        }
        return false
    })
    const [isBreak, setIsBreak] = useState(() => {
        if (typeof window === 'undefined') return false
        const storedIsBreak = localStorage.getItem('focusTimerIsBreak') === 'true'
        if (!storedIsBreak) return false
        // If break was active but has already elapsed, auto-clear it
        const storedStart = localStorage.getItem('focusTimerStartTime')
        const storedDuration = localStorage.getItem('focusTimerDuration')
        if (storedStart && storedDuration) {
            const elapsed = Math.floor((Date.now() - parseInt(storedStart)) / 1000)
            const total = parseInt(storedDuration) * 60
            if (elapsed >= total) {
                // Break finished while on another page — clean up
                localStorage.removeItem('focusTimerIsBreak')
                localStorage.removeItem('focusTimerStartTime')
                localStorage.removeItem('focusTimerDuration')
                localStorage.removeItem('focusTimerGoalId')
                localStorage.removeItem('focusTimerGoalName')
                localStorage.removeItem('focusTimerBlockId')
                return false
            }
        }
        return true
    })
    const timerRef = useRef<NodeJS.Timeout | null>(null)

    // Goal linking
    const [goals, setGoals] = useState<Goal[]>([])
    const [selectedGoalId, setSelectedGoalId] = useState<string | null>(() => {
        if (initialGoalId) return initialGoalId
        if (typeof window !== 'undefined') {
            return localStorage.getItem('focusTimerGoalId') || null
        }
        return null
    })
    const [loadingGoals, setLoadingGoals] = useState(true)

    // Block linking (for feedback loop)
    const [selectedBlockId, setSelectedBlockId] = useState<string | null>(() => {
        if (initialBlockId) return initialBlockId
        if (typeof window !== 'undefined') {
            return localStorage.getItem('focusTimerBlockId') || null
        }
        return null
    })

    // Session history
    const [sessions, setSessions] = useState<FocusSession[]>([])

    const loadQueuedSessions = useCallback(async (goalList: Goal[]) => {
        const queued = localStorage.getItem('focusSessionsQueue')
        if (!queued) return
        const sessionsToFlush: { duration: number; goalId: string | null; goalName: string | null; dailyBlockId: string | null }[] = JSON.parse(queued)
        localStorage.removeItem('focusSessionsQueue')
        for (const s of sessionsToFlush) {
            try {
                const res = await fetch('/api/focus-sessions', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ...s, completed: true }),
                })
                if (!res.ok) throw new Error('flush failed')
            } catch {
                // Keep leftover in queue for next retry
                const remaining = JSON.parse(localStorage.getItem('focusSessionsQueue') || '[]')
                remaining.push(s)
                localStorage.setItem('focusSessionsQueue', JSON.stringify(remaining))
            }
        }
        fetchSessions(goalList)
    }, [])

    const fetchSessions = useCallback(async (goalList: Goal[]) => {
        try {
            const res = await fetch('/api/focus-sessions?limit=10')
            const data = await res.json()
            if (data.success && data.data) {
                const goalsMap = new Map(goalList.map(g => [g.id, g.name]))
                const mapped = data.data.map((s: { id: string; tag: string | null; durationMinutes: number; createdAt: string }) => {
                    const resolvedName = s.tag && goalsMap.get(s.tag)
                    return {
                        id: s.id,
                        goalId: s.tag || null,
                        goalName: resolvedName || null,
                        duration: s.durationMinutes,
                        completedAt: s.createdAt,
                    }
                })
                setSessions(mapped)
            }
        } catch {
            // sessions not available
        }
    }, [])

    // Ambient sounds
    const [ambientSound, setAmbientSound] = useState('none')
    const audioContextRef = useRef<AudioContext | null>(null)
    const audioSourcesRef = useRef<AudioScheduledSourceNode[]>([])

    // Settings
    const [showSettings, setShowSettings] = useState(false)

    // Function to stop all ambient sounds - use useCallback for stable reference
    const stopAmbientSounds = useCallback(() => {
        const sources = audioSourcesRef.current
        sources.forEach(source => {
            try { source.stop() } catch { /* already stopped */ }
        })
        audioSourcesRef.current = []
    }, [])

    // Create ambient sound sources
    const createAmbientSound = useCallback((soundType: string) => {
        if (soundType === 'none') return

        // Create audio context if needed
        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
        }

        const ctx = audioContextRef.current

        // Resume audio context if suspended
        if (ctx.state === 'suspended') {
            ctx.resume()
        }

        const sources: AudioScheduledSourceNode[] = []

        try {
            if (soundType === 'rain') {
                const bufferSize = 2 * ctx.sampleRate
                const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
                const output = noiseBuffer.getChannelData(0)
                let lastOut = 0
                for (let i = 0; i < bufferSize; i++) {
                    const white = Math.random() * 2 - 1
                    output[i] = (lastOut + (0.02 * white)) / 1.02
                    lastOut = output[i]
                    output[i] *= 3.5
                }
                const noiseSource = ctx.createBufferSource()
                noiseSource.buffer = noiseBuffer
                noiseSource.loop = true
                const filter = ctx.createBiquadFilter()
                filter.type = 'lowpass'
                filter.frequency.value = 400
                const gainNode = ctx.createGain()
                gainNode.gain.value = 0.3
                noiseSource.connect(filter)
                filter.connect(gainNode)
                gainNode.connect(ctx.destination)
                noiseSource.start()
                sources.push(noiseSource)
            } else if (soundType === 'lofi') {
                const frequencies = [196, 246.94, 293.66]
                frequencies.forEach(freq => {
                    const osc = ctx.createOscillator()
                    const gain = ctx.createGain()
                    osc.type = 'sine'
                    osc.frequency.value = freq
                    gain.gain.value = 0.08
                    osc.connect(gain)
                    gain.connect(ctx.destination)
                    osc.start()
                    sources.push(osc)
                })
            } else if (soundType === 'nature') {
                const bufferSize = 2 * ctx.sampleRate
                const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
                const output = noiseBuffer.getChannelData(0)
                for (let i = 0; i < bufferSize; i++) {
                    output[i] = Math.random() * 2 - 1
                }
                const noiseSource = ctx.createBufferSource()
                noiseSource.buffer = noiseBuffer
                noiseSource.loop = true
                const filter = ctx.createBiquadFilter()
                filter.type = 'bandpass'
                filter.frequency.value = 800
                filter.Q.value = 0.5
                const gainNode = ctx.createGain()
                gainNode.gain.value = 0.15
                noiseSource.connect(filter)
                filter.connect(gainNode)
                gainNode.connect(ctx.destination)
                noiseSource.start()
                sources.push(noiseSource)
            } else if (soundType === 'cafe') {
                const osc = ctx.createOscillator()
                const gain = ctx.createGain()
                osc.type = 'sawtooth'
                osc.frequency.value = 60
                gain.gain.value = 0.05
                const filter = ctx.createBiquadFilter()
                filter.type = 'lowpass'
                filter.frequency.value = 200
                osc.connect(filter)
                filter.connect(gain)
                gain.connect(ctx.destination)
                osc.start()
                sources.push(osc)
            }
            audioSourcesRef.current = sources
        } catch (e) {
            // Ambient sound failed
        }
    }, [])

    // Handle ambient sound selection - allows preview before timer starts
    const handleAmbientSoundChange = useCallback((newSound: string) => {
        stopAmbientSounds()
        setAmbientSound(newSound)
        if (newSound !== 'none') {
            createAmbientSound(newSound)
        }
    }, [stopAmbientSounds, createAmbientSound])

    // Stop sound when timer stops (but don't restart - let user control preview)
    useEffect(() => {
        if (!isActive && ambientSound !== 'none') {
            stopAmbientSounds()
        }
        // When timer starts, start sound if one is selected
        if (isActive && ambientSound !== 'none' && audioSourcesRef.current.length === 0) {
            createAmbientSound(ambientSound)
        }
    }, [isActive, ambientSound, stopAmbientSounds, createAmbientSound])

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            stopAmbientSounds()
        }
    }, [stopAmbientSounds])

    // Fetch goals and settings on mount ONLY (empty dependency array)
    useEffect(() => {
        // Fetch goals
        fetch('/api/goals')
            .then(res => res.json())
            .then(data => {
                if (data.success && data.data) {
                    const activeGoals = data.data.filter((g: Goal) => g.status !== 'COMPLETED' && g.status !== 'ARCHIVED')
                    setGoals(activeGoals)
                    // Fetch sessions after goals are loaded (for name lookup)
                    fetchSessions(activeGoals)
                    // Flush any queued sessions from previous failed saves
                    loadQueuedSessions(activeGoals)
                }
            })
            .finally(() => setLoadingGoals(false))

        // Fetch settings
        fetch('/api/settings')
            .then(res => res.json())
            .then(data => {
                if (data.success && data.data) {
                    if (data.data.pomodoroWork) {
                        setWorkDuration(data.data.pomodoroWork)
                        const hasStoredSession = localStorage.getItem('focusTimerStartTime') && localStorage.getItem('focusTimerDuration')
                        if (!hasStoredSession) {
                            setTimeLeft(data.data.pomodoroWork * 60)
                        }
                    }
                    if (data.data.pomodoroBreak) {
                        setBreakDuration(data.data.pomodoroBreak)
                    }
                }
            })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const saveSession = useCallback(async () => {
        const selectedGoal = goals.find(g => g.id === selectedGoalId)
        
        // Calculate actual elapsed time in minutes
        const elapsedSeconds = (workDuration * 60) - timeLeft
        const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60))

        // Persist to database with retry
        const sessionBody = {
            duration: elapsedMinutes,
            goalId: selectedGoalId,
            goalName: selectedGoal?.name,
            dailyBlockId: selectedBlockId || null,
            completed: true,
        }
        const delays = [3000, 8000]
        for (let attempt = 1; attempt <= 3; attempt++) {
            try {
                const response = await fetch('/api/focus-sessions', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(sessionBody),
                })
                if (response.ok) {
                    toast.success(`⏱️ ${elapsedMinutes} min session saved!`)
                    fetchSessions(goals)
                    return
                }
                if (attempt === 3) {
                    const body = await response.json().catch(() => ({ error: 'Unknown error' }))
                    toast.error(`Failed to save session: ${body.error || response.statusText}`)
                }
            } catch (error) {
                if (attempt === 3) {
                    console.error('Failed to save session to DB after 3 retries:', error)
                    // Queue in localStorage so it retries on next page load
                    const queued = JSON.parse(localStorage.getItem('focusSessionsQueue') || '[]')
                    queued.push(sessionBody)
                    localStorage.setItem('focusSessionsQueue', JSON.stringify(queued))
                    toast.info('📦 Session queued — will save when server is back')
                }
            }
            if (attempt < 3) {
                await new Promise(r => setTimeout(r, delays[attempt - 1]))
            }
        }
    }, [goals, selectedGoalId, workDuration, timeLeft, fetchSessions])

    // Timer logic
    useEffect(() => {
        if (isActive && timeLeft > 0) {
            timerRef.current = setInterval(() => {
                setTimeLeft((prev) => prev - 1)
            }, 1000)
        } else if (timeLeft === 0) {
            if (timerRef.current) clearInterval(timerRef.current)
            setIsActive(false)

            // Clear universal timer keys
            localStorage.removeItem('focusTimerStartTime')
            localStorage.removeItem('focusTimerDuration')
            localStorage.removeItem('focusTimerGoalId')
            localStorage.removeItem('focusTimerGoalName')
            localStorage.removeItem('focusTimerBlockId')
            localStorage.removeItem('focusTimerIsBreak')

            // Play notification sound
            playNotificationSound()

            if (!isBreak) {
                // Work session complete - save session
                saveSession()

                const selectedGoal = goals.find(g => g.id === selectedGoalId)
                toast.success('🎉 Focus session complete!', {
                    description: selectedGoal
                        ? `Great work on ${selectedGoal.name}!`
                        : 'Time for a break!',
                })

                setIsBreak(true)
                setTimeLeft(breakDuration * 60)
                // Start break timer — write break keys
                setIsActive(true)
                localStorage.setItem('focusTimerStartTime', Date.now().toString())
                localStorage.setItem('focusTimerDuration', breakDuration.toString())
                localStorage.setItem('focusTimerGoalId', '')
                localStorage.setItem('focusTimerGoalName', '')
                localStorage.setItem('focusTimerBlockId', '')
                localStorage.setItem('focusTimerIsBreak', 'true')
            } else {
                // Break complete
                toast.info('☕ Break over!', {
                    description: 'Ready for another focus session?',
                })
                setIsBreak(false)
                setTimeLeft(workDuration * 60)
            }
        }

        return () => {
            if (timerRef.current) clearInterval(timerRef.current)
        }
    }, [isActive, timeLeft, isBreak, workDuration, breakDuration, goals, selectedGoalId, saveSession])

    // Keep server warm during long focus sessions
    useEffect(() => {
        if (!isActive) return
        const heartbeat = setInterval(() => {
            fetch('/api/health').catch(() => {})
        }, 180000) // every 3 minutes
        return () => clearInterval(heartbeat)
    }, [isActive])

    const playNotificationSound = () => {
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
            // Audio notification failed
        }
    }

    const toggleTimer = () => {
        if (!isActive) {
            // Write to localStorage so UniversalFocusTimer can pick it up
            const selectedGoal = goals.find(g => g.id === selectedGoalId)
            localStorage.setItem('focusTimerStartTime', Date.now().toString())
            localStorage.setItem('focusTimerDuration', (isBreak ? breakDuration : workDuration).toString())
            localStorage.setItem('focusTimerGoalId', selectedGoalId || '')
            localStorage.setItem('focusTimerGoalName', selectedGoal?.name || '')
            localStorage.setItem('focusTimerBlockId', selectedBlockId || '')
            localStorage.setItem('focusTimerIsBreak', isBreak.toString())
            localStorage.removeItem('focusTimerPausedRemaining')
            // Notify FocusTimerWrapper to re-check
            window.dispatchEvent(new Event('focusTimerStarted'))
        } else {
            // Pausing — save remaining time so universal timer can restore it
            localStorage.setItem('focusTimerPausedRemaining', timeLeft.toString())
            localStorage.removeItem('focusTimerStartTime')
        }
        setIsActive(!isActive)
    }

    const resetTimer = () => {
        setIsActive(false)
        setTimeLeft(workDuration * 60)
        setIsBreak(false)
        localStorage.removeItem('focusTimerStartTime')
        localStorage.removeItem('focusTimerDuration')
        localStorage.removeItem('focusTimerGoalId')
        localStorage.removeItem('focusTimerGoalName')
        localStorage.removeItem('focusTimerBlockId')
        localStorage.removeItem('focusTimerIsBreak')
        localStorage.removeItem('focusTimerPausedRemaining')
        window.dispatchEvent(new Event('focusTimerStopped'))
    }

    // Stop timer early and save the elapsed time
    const stopAndSave = () => {
        if (!isActive) return

        // Calculate elapsed time
        const elapsedSeconds = (workDuration * 60) - timeLeft
        
        // Minimum 1 minute to save
        if (elapsedSeconds < 60) {
            toast.info('Focus session too short (less than 1 minute). Not saved.')
            resetTimer()
            return
        }

        // Save the partial session
        saveSession()
        
        // Reset timer (also clears localStorage)
        resetTimer()
    }

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60)
        const secs = seconds % 60
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }

    const progress = 100 - (timeLeft / ((isBreak ? breakDuration : workDuration) * 60)) * 100

    const getRandomBreakActivity = () => {
        return BREAK_ACTIVITIES[Math.floor(Math.random() * BREAK_ACTIVITIES.length)]
    }

    return (
        <div className="flex flex-col items-center justify-center space-y-6">
            {/* Goal Selector */}
            <div className="w-full max-w-xs">
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                    Focusing on:
                </label>
                <select
                    value={selectedGoalId || ''}
                    onChange={(e) => setSelectedGoalId(e.target.value || null)}
                    disabled={isActive}
                    className="w-full p-3 rounded-xl bg-secondary border border-border text-foreground
                        disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <option value="">General Focus</option>
                    {goals.map(goal => (
                        <option key={goal.id} value={goal.id}>
                            {goal.type === 'CORE' ? '🎯' : '🛰️'} {goal.name}
                        </option>
                    ))}
                </select>
            </div>

            {/* Timer Display */}
            <div className="relative w-64 h-64 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                    <circle
                        cx="128"
                        cy="128"
                        r="120"
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="transparent"
                        className="text-muted/20"
                    />
                    <circle
                        cx="128"
                        cy="128"
                        r="120"
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="transparent"
                        strokeDasharray={2 * Math.PI * 120}
                        strokeDashoffset={2 * Math.PI * 120 * (1 - progress / 100)}
                        strokeLinecap="round"
                        className={`transition-all duration-1000 ${isBreak ? 'text-verdigris' : 'text-primary'}`}
                    />
                </svg>
                <div className="absolute text-center">
                    <div className="text-5xl font-mono font-bold">
                        {formatTime(timeLeft)}
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                        {isBreak ? '☕ Break Time' : '🍅 Focus Mode'}
                    </div>
                </div>
            </div>

            {/* Controls */}
            <div className="flex flex-wrap gap-3 items-center">
                <button
                    onClick={toggleTimer}
                    className={`px-8 py-3 rounded-full text-lg font-bold transition-all ${isActive
                        ? 'bg-destructive hover:bg-destructive/90 text-destructive-foreground'
                        : 'bg-primary hover:bg-primary/90 text-primary-foreground'
                        }`}
                >
                    {isActive ? 'Pause' : 'Start Focus'}
                </button>
                {isActive && (
                    <button
                        onClick={stopAndSave}
                        className="px-6 py-3 rounded-full bg-ochre/20 text-ochre hover:bg-ochre/30 font-medium transition-all border border-ochre/30"
                    >
                        ⏹ Stop & Save
                    </button>
                )}
                <button
                    onClick={resetTimer}
                    className="px-6 py-3 rounded-full bg-secondary hover:bg-secondary/80 text-secondary-foreground font-medium border border-border transition-all"
                >
                    Reset
                </button>
                <button
                    onClick={() => setShowSettings(!showSettings)}
                    className="px-4 py-3 rounded-full bg-secondary hover:bg-secondary/80 text-secondary-foreground font-medium border border-border transition-all"
                    title="Settings"
                >
                    ⚙️
                </button>
            </div>

            {/* Quick Duration Presets (when not active) */}
            {!isActive && !isBreak && (
                <div className="flex gap-2">
                    {[15, 25, 45, 60].map(mins => (
                        <button
                            key={mins}
                            onClick={() => {
                                setWorkDuration(mins)
                                setTimeLeft(mins * 60)
                            }}
                            className={`px-3 py-1 rounded-lg text-sm transition-colors
                                ${workDuration === mins
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-secondary text-foreground hover:bg-secondary/80'
                                }`}
                        >
                            {mins}m
                        </button>
                    ))}
                </div>
            )}

            {/* Ambient Sound Selector */}
            <div className="flex flex-wrap items-center gap-4">
                <span className="text-sm text-muted-foreground">Ambient:</span>
                {AMBIENT_SOUNDS.map(sound => (
                    <button
                        key={sound.id}
                        onClick={() => handleAmbientSoundChange(sound.id)}
                        title={sound.name}
                        className={`p-2 rounded-lg transition-colors
                            ${ambientSound === sound.id
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-secondary hover:bg-secondary/80'
                            }`}
                    >
                        {sound.icon}
                    </button>
                ))}
            </div>

            {/* Break Activity Suggestion (when on break) */}
            {isBreak && (
                <div className="bg-verdigris/10 border border-verdigris/30 rounded-xl p-4 text-center max-w-xs">
                    <p className="text-verdigris dark:text-verdigris font-medium">
                        {getRandomBreakActivity().icon} {getRandomBreakActivity().activity}
                    </p>
                </div>
            )}

            {/* Settings Panel */}
            {showSettings && (
                <div className="bg-secondary/50 rounded-xl p-4 w-full max-w-xs space-y-4">
                    <h3 className="font-semibold">Timer Settings</h3>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs text-muted-foreground">Work (min)</label>
                            <input
                                type="number"
                                value={workDuration}
                                onChange={(e) => {
                                    const val = Number(e.target.value)
                                    setWorkDuration(val)
                                    if (!isActive && !isBreak) setTimeLeft(val * 60)
                                }}
                                className="input-standard"
                                min={1}
                                max={120}
                            />
                        </div>
                        <div>
                            <label className="text-xs text-muted-foreground">Break (min)</label>
                            <input
                                type="number"
                                value={breakDuration}
                                onChange={(e) => setBreakDuration(Number(e.target.value))}
                                className="input-standard"
                                min={1}
                                max={30}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Session History */}
            {sessions.length > 0 ? (
                <div className="w-full max-w-md">
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">Recent Sessions</h3>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                        {sessions.slice(0, 5).map(session => (
                            <div
                                key={session.id}
                                className="bg-secondary/30 rounded-lg p-2 flex items-center justify-between text-sm"
                            >
                                <span className="text-foreground">
                                    {session.goalName || 'General Focus'}
                                </span>
                                <span className="text-muted-foreground">
                                    {session.duration}m · {new Date(session.completedAt).toLocaleDateString()}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                <div className="w-full max-w-md">
                    <EmptyState
                        icon={<span className="text-lg">⏱</span>}
                        title="No sessions yet"
                        description="Start a focus session to begin tracking your productivity."
                    />
                </div>
            )}
        </div>
    )
}
