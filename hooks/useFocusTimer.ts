'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import type { ActiveFocusSession, FocusTimerReturn } from '@/lib/focus-timer/types'
import {
  getActiveSession,
  saveActiveSession,
  migrateLegacyState,
} from '@/lib/focus-timer/local-storage'
import { saveFocusSession } from '@/lib/focus-timer/api'
import { flushSyncQueue, queueForRetry } from '@/lib/focus-timer/sync-queue'

function computeRemaining(session: ActiveFocusSession): number {
  if (session.status === 'paused' && session.pausedAt) {
    const pausedElapsed = session.pausedAt - session.startedAt - session.accumulatedPausedMs
    return Math.max(0, session.targetMs - pausedElapsed)
  }
  const elapsed = Date.now() - session.startedAt - session.accumulatedPausedMs
  return Math.max(0, session.targetMs - elapsed)
}

function computeProgress(session: ActiveFocusSession): number {
  const remaining = computeRemaining(session)
  return Math.max(0, Math.min(100, ((session.targetMs - remaining) / session.targetMs) * 100))
}

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

function buildSessionPayload(session: ActiveFocusSession, completed: boolean): Record<string, unknown> {
  const durationMs = session.targetMs
  const durationMinutes = Math.max(1, Math.round(durationMs / 60000))
  return {
    duration: durationMinutes,
    goalId: session.goalId,
    goalName: session.goalName,
    dailyBlockId: session.blockId,
    completed,
    clientId: session.clientId,
  }
}

async function syncSession(session: ActiveFocusSession, completed: boolean): Promise<void> {
  const payload = buildSessionPayload(session, completed)
  try {
    await saveFocusSession(payload)
  } catch {
    queueForRetry(payload)
    throw new Error('Sync failed, queued for retry')
  }
}

export function useFocusTimer(): FocusTimerReturn {
  const [session, setSession] = useState<ActiveFocusSession | null>(null)
  const [remainingMs, setRemainingMs] = useState(0)
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'failed'>('idle')
  const tickRef = useRef<NodeJS.Timeout | null>(null)
  const sessionRef = useRef<ActiveFocusSession | null>(null)

  // Keep ref in sync
  useEffect(() => {
    sessionRef.current = session
  }, [session])

  // Recover from localStorage on mount
  useEffect(() => {
    const existing = getActiveSession()
    if (existing) {
      setSession(existing)
      setRemainingMs(computeRemaining(existing))
      return
    }
    const migrated = migrateLegacyState()
    if (migrated) {
      setSession(migrated)
      setRemainingMs(computeRemaining(migrated))
    }
  }, [])

  // Tick — re-derive remaining from timestamps, NOT increment
  // Handle timer reaching zero
  const handleTimerExpired = useCallback(async () => {
    const s = sessionRef.current
    if (!s || s.isBreak) {
      if (s?.isBreak) {
        // Break finished — just clear
        setSession(null)
        saveActiveSession(null)
      }
      return
    }

    // Work session complete — sync to DB
    setSyncStatus('syncing')
    try {
      await syncSession(s, true)
      setSyncStatus('synced')
      // Clear session
      setSession(null)
      saveActiveSession(null)
      window.dispatchEvent(new Event('focusTimerStopped'))
    } catch {
      setSyncStatus('failed')
      setSession(null)
      saveActiveSession(null)
      window.dispatchEvent(new Event('focusTimerStopped'))
    }
  }, [])

  useEffect(() => {
    if (!session || session.status === 'paused') {
      if (tickRef.current) {
        clearInterval(tickRef.current)
        tickRef.current = null
      }
      if (session && session.status === 'paused') {
        setRemainingMs(computeRemaining(session))
      }
      return
    }

    tickRef.current = setInterval(() => {
      const s = sessionRef.current
      if (!s || s.status === 'paused') return
      const remaining = computeRemaining(s)
      setRemainingMs(remaining)
      if (remaining <= 0) {
        handleTimerExpired()
      }
    }, 1000)

    return () => {
      if (tickRef.current) clearInterval(tickRef.current)
    }
  }, [session?.status, session, handleTimerExpired])

  // Start a new session
  const start = useCallback((
    targetMinutes: number,
    goalId: string | null = null,
    goalName: string | null = null,
    blockId: string | null = null,
    isBreak = false,
  ) => {
    const newSession: ActiveFocusSession = {
      v: 1,
      status: 'running',
      startedAt: Date.now(),
      targetMs: targetMinutes * 60 * 1000,
      accumulatedPausedMs: 0,
      pausedAt: null,
      goalId,
      goalName,
      blockId,
      isBreak,
      clientId: crypto.randomUUID(),
      syncStatus: 'pending',
    }
    setSession(newSession)
    saveActiveSession(newSession)
    setRemainingMs(newSession.targetMs)
    window.dispatchEvent(new Event('focusTimerStarted'))
  }, [])

  // Pause — save remaining as target, record pausedAt
  const pause = useCallback(() => {
    const s = sessionRef.current
    if (!s || s.status !== 'running') return

    const now = Date.now()
    const actualElapsed = now - s.startedAt - s.accumulatedPausedMs
    const remainingTarget = Math.max(0, s.targetMs - actualElapsed)

    const paused: ActiveFocusSession = {
      ...s,
      status: 'paused',
      targetMs: remainingTarget,
      startedAt: now,
      accumulatedPausedMs: 0,
      pausedAt: now,
    }
    setSession(paused)
    saveActiveSession(paused)
    setRemainingMs(remainingTarget)
  }, [])

  // Resume — clear pausedAt, adjust startedAt
  const resume = useCallback(() => {
    const s = sessionRef.current
    if (!s || s.status !== 'paused') return

    const now = Date.now()
    const resumed: ActiveFocusSession = {
      ...s,
      status: 'running',
      startedAt: now,
      accumulatedPausedMs: 0,
      pausedAt: null,
    }
    setSession(resumed)
    saveActiveSession(resumed)
    setRemainingMs(s.targetMs)
  }, [])

  // Complete — sync immediately
  const complete = useCallback(async () => {
    const s = sessionRef.current
    if (!s || s.isBreak) return

    setSyncStatus('syncing')
    try {
      await syncSession(s, true)
      setSyncStatus('synced')
    } catch {
      setSyncStatus('failed')
    }
    setSession(null)
    saveActiveSession(null)
    window.dispatchEvent(new Event('focusTimerStopped'))
  }, [])

  // Abandon — sync as incomplete
  const abandon = useCallback(async () => {
    const s = sessionRef.current
    if (!s) return

    setSyncStatus('syncing')
    try {
      await syncSession(s, false)
      setSyncStatus('synced')
    } catch {
      setSyncStatus('failed')
    }
    setSession(null)
    saveActiveSession(null)
    window.dispatchEvent(new Event('focusTimerStopped'))
  }, [])

  // Reset — clear everything without saving
  const reset = useCallback(() => {
    setSession(null)
    saveActiveSession(null)
    setRemainingMs(0)
    window.dispatchEvent(new Event('focusTimerStopped'))
  }, [])

  // Sync queue flush on mount and periodically
  useEffect(() => {
    flushSyncQueue().then(({ flushed }) => {
      if (flushed > 0) setSyncStatus('synced')
    })
    const interval = setInterval(() => {
      flushSyncQueue()
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  // Sync on visibility change (user returns to tab)
  useEffect(() => {
    const handleVisibility = () => {
      if (!document.hidden) {
        const s = sessionRef.current
        if (s && s.status === 'running') {
          setRemainingMs(computeRemaining(s))
        }
        flushSyncQueue()
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  // Save remaining time on page unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      const s = sessionRef.current
      if (s) saveActiveSession(s)
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [])

  return {
    isActive: !!session && !session.isBreak,
    isPaused: session ? session.status === 'paused' : false,
    isBreak: session ? session.isBreak : false,
    remainingMs,
    remainingDisplay: formatRemaining(remainingMs),
    progress: session ? computeProgress(session) : 0,
    session,
    start,
    pause,
    resume,
    complete,
    abandon,
    reset,
    syncStatus,
  }
}
