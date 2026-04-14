'use client'

import FocusTimer from '@/components/planner/FocusTimer'
import { useState, useEffect } from 'react'

export default function FocusTimerWrapper() {
    const [isClient, setIsClient] = useState(false)
    const [hasActiveSession, setHasActiveSession] = useState(false)

    useEffect(() => {
        setIsClient(true)
        // Check for active session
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

    if (!isClient) return null

    return (
        <div className="fixed bottom-20 right-4 z-50 md:bottom-4">
            <FocusTimer defaultMinutes={25} />
        </div>
    )
}