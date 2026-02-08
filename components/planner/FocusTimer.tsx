'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { toast } from 'sonner'

interface FocusTimerProps {
    defaultMinutes?: number
    onComplete?: () => void
    goalName?: string
}

export default function FocusTimer({
    defaultMinutes = 25,
    onComplete,
    goalName
}: FocusTimerProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [minutes, setMinutes] = useState(defaultMinutes)
    const [seconds, setSeconds] = useState(0)
    const [isRunning, setIsRunning] = useState(false)
    const [isPaused, setIsPaused] = useState(false)
    const audioRef = useRef<HTMLAudioElement | null>(null)
    const intervalRef = useRef<NodeJS.Timeout | null>(null)

    // Calculate progress percentage
    const totalSeconds = defaultMinutes * 60
    const remainingSeconds = minutes * 60 + seconds
    const progress = ((totalSeconds - remainingSeconds) / totalSeconds) * 100

    // Timer tick
    useEffect(() => {
        if (isRunning && !isPaused) {
            intervalRef.current = setInterval(() => {
                setSeconds(prev => {
                    if (prev === 0) {
                        if (minutes === 0) {
                            // Timer complete!
                            setIsRunning(false)
                            playNotification()
                            toast.success(`🎉 Focus session complete!`, {
                                description: goalName ? `Great work on ${goalName}!` : 'Time for a break!',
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
    }, [isRunning, isPaused, minutes, goalName, onComplete])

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

    const handleStart = () => {
        setIsRunning(true)
        setIsPaused(false)
    }

    const handlePause = () => {
        setIsPaused(!isPaused)
    }

    const handleReset = () => {
        setIsRunning(false)
        setIsPaused(false)
        setMinutes(defaultMinutes)
        setSeconds(0)
    }

    const handleSetTime = (mins: number) => {
        if (!isRunning) {
            setMinutes(mins)
            setSeconds(0)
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

                        {/* Goal Name */}
                        {goalName && (
                            <p className="text-muted-foreground text-sm mb-4">
                                Focusing on: <span className="text-foreground font-medium">{goalName}</span>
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
                            <p className="text-muted-foreground text-sm mt-4">
                                {isPaused ? '⏸ Paused' : '🎯 Stay focused!'}
                            </p>
                        )}
                    </div>
                </div>
            )}
        </>
    )
}
