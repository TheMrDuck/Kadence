'use client'

import UniversalFocusTimer from '@/components/UniversalFocusTimer'
import { useState, useEffect, useCallback } from 'react'
import { usePathname } from 'next/navigation'

export default function FocusTimerWrapper() {
    const [isClient, setIsClient] = useState(false)
    const [hasActiveSession, setHasActiveSession] = useState(false)
    const pathname = usePathname()
    const isOnFocusPage = pathname === '/focus'

    const checkForActiveSession = useCallback(() => {
        const startTime = localStorage.getItem('focusTimerStartTime')
        const duration = localStorage.getItem('focusTimerDuration')
        const pausedRemaining = localStorage.getItem('focusTimerPausedRemaining')

        // Check if timer is running (has start time)
        if (startTime && duration) {
            const elapsed = Math.floor((Date.now() - parseInt(startTime)) / 1000)
            const total = parseInt(duration) * 60
            setHasActiveSession(elapsed < total)
            return
        }

        // Check if timer is paused (has remaining time saved)
        if (pausedRemaining && duration) {
            const remaining = parseInt(pausedRemaining)
            setHasActiveSession(remaining > 0)
            return
        }

        setHasActiveSession(false)
    }, [])

    useEffect(() => {
        setIsClient(true)
        checkForActiveSession()
    }, [checkForActiveSession])

    // Listen for timer started from FocusTimer component
    useEffect(() => {
        const handleTimerStarted = () => checkForActiveSession()
        window.addEventListener('focusTimerStarted', handleTimerStarted)
        return () => window.removeEventListener('focusTimerStarted', handleTimerStarted)
    }, [checkForActiveSession])

    // Listen for timer stopped/completed
    useEffect(() => {
        const handleTimerStopped = () => checkForActiveSession()
        window.addEventListener('focusTimerStopped', handleTimerStopped)
        return () => window.removeEventListener('focusTimerStopped', handleTimerStopped)
    }, [checkForActiveSession])

    // Listen for storage changes (cross-tab)
    useEffect(() => {
        const handleStorage = (e: StorageEvent) => {
            if (e.key === 'focusTimerStartTime' || e.key === 'focusTimerDuration' || e.key === 'focusTimerPausedRemaining') {
                checkForActiveSession()
            }
        }
        window.addEventListener('storage', handleStorage)
        return () => window.removeEventListener('storage', handleStorage)
    }, [checkForActiveSession])

    // Poll every 5s to check if timer expired while user is on another page
    useEffect(() => {
        const interval = setInterval(checkForActiveSession, 5000)
        return () => clearInterval(interval)
    }, [checkForActiveSession])

    if (!isClient) return null
    if (!hasActiveSession) return null
    if (isOnFocusPage) return null

    return <UniversalFocusTimer onClose={() => setHasActiveSession(false)} />
}
