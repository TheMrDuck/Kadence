'use client'

import UniversalFocusTimer from '@/components/UniversalFocusTimer'
import { useState, useEffect } from 'react'

export default function FocusTimerWrapper() {
    const [isClient, setIsClient] = useState(false)
    const [hasActiveSession, setHasActiveSession] = useState(false)

    useEffect(() => {
        setIsClient(true)
        const startTime = localStorage.getItem('focusTimerStartTime')
        const duration = localStorage.getItem('focusTimerDuration')
        if (startTime && duration) {
            const elapsed = Math.floor((Date.now() - parseInt(startTime)) / 1000)
            const total = parseInt(duration) * 60
            if (elapsed < total) {
                setHasActiveSession(true)
            }
        }
    }, [])

    // Listen for storage changes (when timer starts on another tab)
    useEffect(() => {
        const handleStorage = (e: StorageEvent) => {
            if (e.key === 'focusTimerStartTime' || e.key === 'focusTimerDuration') {
                const startTime = localStorage.getItem('focusTimerStartTime')
                const duration = localStorage.getItem('focusTimerDuration')
                if (startTime && duration) {
                    const elapsed = Math.floor((Date.now() - parseInt(startTime)) / 1000)
                    const total = parseInt(duration) * 60
                    setHasActiveSession(elapsed < total)
                } else {
                    setHasActiveSession(false)
                }
            }
        }
        window.addEventListener('storage', handleStorage)
        return () => window.removeEventListener('storage', handleStorage)
    }, [])

    if (!isClient) return null
    if (!hasActiveSession) return null

    return <UniversalFocusTimer onClose={() => setHasActiveSession(false)} />
}
