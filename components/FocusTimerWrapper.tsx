'use client'

import UniversalFocusTimer from '@/components/UniversalFocusTimer'
import { useState, useEffect, useCallback } from 'react'
import { usePathname } from 'next/navigation'
import { getActiveSession } from '@/lib/focus-timer/local-storage'

export default function FocusTimerWrapper() {
  const [isClient, setIsClient] = useState(false)
  const [hasActiveSession, setHasActiveSession] = useState(false)
  const pathname = usePathname()
  const isOnFocusPage = pathname === '/focus'

  const checkForActiveSession = useCallback(() => {
    const session = getActiveSession()
    if (!session) {
      setHasActiveSession(false)
      return
    }

    // Check if session is still valid (not expired)
    if (session.status === 'running') {
      const elapsed = Date.now() - session.startedAt - session.accumulatedPausedMs
      setHasActiveSession(elapsed < session.targetMs)
    } else if (session.status === 'paused') {
      setHasActiveSession(true)
    } else {
      setHasActiveSession(false)
    }
  }, [])

  useEffect(() => {
    setIsClient(true)
    checkForActiveSession()
  }, [checkForActiveSession])

  // Listen for timer events from FocusTimer
  useEffect(() => {
    const handleStarted = () => checkForActiveSession()
    const handleStopped = () => checkForActiveSession()
    window.addEventListener('focusTimerStarted', handleStarted)
    window.addEventListener('focusTimerStopped', handleStopped)
    return () => {
      window.removeEventListener('focusTimerStarted', handleStarted)
      window.removeEventListener('focusTimerStopped', handleStopped)
    }
  }, [checkForActiveSession])

  // Listen for cross-tab storage changes
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'kadence_focus_session') {
        checkForActiveSession()
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [checkForActiveSession])

  // Poll to detect expired timers
  useEffect(() => {
    const interval = setInterval(checkForActiveSession, 5000)
    return () => clearInterval(interval)
  }, [checkForActiveSession])

  if (!isClient) return null
  if (!hasActiveSession) return null
  if (isOnFocusPage) return null

  return <UniversalFocusTimer onClose={() => setHasActiveSession(false)} />
}
