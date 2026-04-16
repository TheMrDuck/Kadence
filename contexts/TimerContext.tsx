'use client'

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react'

interface TimerState {
    isRunning: boolean
    isPaused: boolean
    minutes: number
    seconds: number
    startTime: number | null
    duration: number | null
}

interface TimerContextType {
    timerState: TimerState
    startTimer: (minutes: number) => void
    pauseTimer: () => void
    resumeTimer: () => void
    stopTimer: () => void
}

const defaultState: TimerState = {
    isRunning: false,
    isPaused: false,
    minutes: 25,
    seconds: 0,
    startTime: null,
    duration: null,
}

const TimerContext = createContext<TimerContextType | null>(null)

const TIMER_STATE_KEY = 'focusTimerSharedState'

export function TimerProvider({ children }: { children: ReactNode }) {
    const [timerState, setTimerState] = useState<TimerState>(defaultState)

    // Load initial state from localStorage
    useEffect(() => {
        const stored = localStorage.getItem(TIMER_STATE_KEY)
        if (stored) {
            try {
                const parsed = JSON.parse(stored)
                // Check if still valid
                if (parsed.startTime && parsed.duration) {
                    const elapsed = Math.floor((Date.now() - parsed.startTime) / 1000)
                    const total = parsed.duration * 60
                    if (elapsed < total) {
                        const remaining = total - elapsed
                        setTimerState({
                            ...parsed,
                            isRunning: !parsed.isPaused,
                            minutes: Math.floor(remaining / 60),
                            seconds: remaining % 60,
                        })
                    }
                }
            } catch (e) {
                console.error('Failed to parse timer state', e)
            }
        }
    }, [])

    // Save state to localStorage on change (for sync)
    useEffect(() => {
        if (timerState.isRunning || timerState.isPaused) {
            localStorage.setItem(TIMER_STATE_KEY, JSON.stringify(timerState))
        }
    }, [timerState])

    // Listen for changes from other tabs/pages
    useEffect(() => {
        const handleStorage = (e: StorageEvent) => {
            if (e.key === TIMER_STATE_KEY && e.newValue) {
                try {
                    const parsed = JSON.parse(e.newValue)
                    setTimerState(parsed)
                } catch (e) {
                    console.error('Failed to parse timer state', e)
                }
            }
        }
        window.addEventListener('storage', handleStorage)
        return () => window.removeEventListener('storage', handleStorage)
    }, [])

    const startTimer = useCallback((minutes: number) => {
        setTimerState({
            isRunning: true,
            isPaused: false,
            minutes,
            seconds: 0,
            startTime: Date.now(),
            duration: minutes,
        })
    }, [])

    const pauseTimer = useCallback(() => {
        setTimerState(prev => ({
            ...prev,
            isRunning: false,
            isPaused: true,
        }))
    }, [])

    const resumeTimer = useCallback(() => {
        setTimerState(prev => ({
            ...prev,
            isRunning: true,
            isPaused: false,
        }))
    }, [])

    const stopTimer = useCallback(() => {
        setTimerState(defaultState)
        localStorage.removeItem(TIMER_STATE_KEY)
    }, [])

    return (
        <TimerContext.Provider value={{ timerState, startTimer, pauseTimer, resumeTimer, stopTimer }}>
            {children}
        </TimerContext.Provider>
    )
}

export function useTimer() {
    const context = useContext(TimerContext)
    if (!context) {
        throw new Error('useTimer must be used within TimerProvider')
    }
    return context
}