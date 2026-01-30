'use client'

import { useState, useEffect, useRef } from 'react'

export default function FocusTimer() {
    const [timeLeft, setTimeLeft] = useState(25 * 60)
    const [isActive, setIsActive] = useState(false)
    const [isBreak, setIsBreak] = useState(false)
    const timerRef = useRef<NodeJS.Timeout | null>(null)

    const toggleTimer = () => {
        setIsActive(!isActive)
    }

    const resetTimer = () => {
        setIsActive(false)
        setTimeLeft(25 * 60)
        setIsBreak(false)
    }

    useEffect(() => {
        if (isActive && timeLeft > 0) {
            timerRef.current = setInterval(() => {
                setTimeLeft((prev) => prev - 1)
            }, 1000)
        } else if (timeLeft === 0) {
            // Timer finished
            if (timerRef.current) clearInterval(timerRef.current)
            setIsActive(false)
            if (!isBreak) {
                // Work session done
                // Trigger XP or confetti here
                // TODO: Save session to DB
                alert("Deep work session complete! Take a break.")
                setIsBreak(true)
                setTimeLeft(5 * 60)
            } else {
                // Break done
                alert("Break over! Ready to focus?")
                setIsBreak(false)
                setTimeLeft(25 * 60)
            }
        }

        return () => {
            if (timerRef.current) clearInterval(timerRef.current)
        }
    }, [isActive, timeLeft, isBreak])

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60)
        const secs = seconds % 60
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }

    const progress = 100 - (timeLeft / ((isBreak ? 5 : 25) * 60)) * 100

    return (
        <div className="flex flex-col items-center justify-center space-y-6">
            <div className="relative w-64 h-64 flex items-center justify-center">
                {/* Circular Progress (Simple CSS for now) */}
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
                        className={`text-primary transition-all duration-1000 ${isActive ? 'animate-pulse' : ''}`}
                    />
                </svg>
                <div className="absolute text-5xl font-mono font-bold">
                    {formatTime(timeLeft)}
                </div>
            </div>

            <div className="flex gap-4">
                <button
                    onClick={toggleTimer}
                    className={`px-8 py-3 rounded-full text-lg font-bold transition-all ${isActive
                            ? 'bg-red-500 hover:bg-red-600 text-white'
                            : 'bg-primary hover:bg-primary/90 text-primary-foreground'
                        }`}
                >
                    {isActive ? 'Pause' : 'Start Focus'}
                </button>
                <button
                    onClick={resetTimer}
                    className="px-6 py-3 rounded-full bg-secondary hover:bg-secondary/80 text-secondary-foreground font-medium"
                >
                    Reset
                </button>
            </div>

            <p className="text-muted-foreground text-sm">
                {isBreak ? '☕ Break Time' : '🍅 Focus Mode'}
            </p>
        </div>
    )
}
