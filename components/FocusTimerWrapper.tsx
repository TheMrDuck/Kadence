'use client'

import UniversalFocusTimer from '@/components/UniversalFocusTimer'
import { useState, useEffect, useCallback } from 'react'

export default function FocusTimerWrapper() {
    const [isClient, setIsClient] = useState(false)
    const [hasActiveSession, setHasActiveSession] = useState(false)

    const checkForActiveSession = useCallback(() => {
        const startTime = localStorage.getItem('focusTimerStartTime')
        const duration = localStorage.getItem('focusTimerDuration')
        if (startTime && duration) {
            const elapsed = Math.floor((Date.now() - parseInt(startTime)) / 1000)
            const total = parseInt(duration) * 60
            setHasActiveSession(elapsed < total)
        } else {
            setHasActiveSession(false)
        }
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

    // Listen for storage changes (cross-tab)
    useEffect(() => {
        const handleStorage = (e: StorageEvent) => {
            if (e.key === 'focusTimerStartTime' || e.key === 'focusTimerDuration') {
                checkForActiveSession()
            }
        }
        window.addEventListener('storage', handleStorage)
        return () => window.removeEventListener('storage', handleStorage)
    }, [checkForActiveSession])

    if (!isClient) return null
    if (!hasActiveSession) return null

    return <UniversalFocusTimer onClose={() => setHasActiveSession(false)} />
}
