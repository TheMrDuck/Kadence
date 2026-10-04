'use client'

import { createContext, useContext, useState, useEffect, useRef, useCallback, ReactNode } from 'react'
import type { ActiveFocusSession, FocusTimerReturn, CompletedSessionSummary } from '@/lib/focus-timer/types'
import {
  getActiveSession,
  saveActiveSession,
  migrateLegacyState,
  SESSION_KEY,
} from '@/lib/focus-timer/local-storage'
import { saveFocusSession } from '@/lib/focus-timer/api'
import { flushSyncQueue, queueForRetry } from '@/lib/focus-timer/sync-queue'

const FocusTimerContext = createContext<FocusTimerReturn | null>(null)

export function useFocusTimerContext(): FocusTimerReturn {
  const context = useContext(FocusTimerContext)
  if (!context) {
    throw new Error('useFocusTimerContext must be used within a FocusTimerProvider')
  }
  return context
}

interface FocusTimerProviderProps {
  children: ReactNode
}

function computeRemaining(session: ActiveFocusSession, now = Date.now()): number {
  if (session.status === 'paused') {
    return Math.max(0, session.originalTargetMs - session.accumulatedPausedMs)
  }
  const runElapsed = session.currentRunStartedAt ? now - session.currentRunStartedAt : 0
  const totalElapsed = session.accumulatedPausedMs + runElapsed
  return Math.max(0, session.originalTargetMs - totalElapsed)
}

function computeProgress(session: ActiveFocusSession): number {
  const remaining = computeRemaining(session)
  const total = session.originalTargetMs
  if (total <= 0) return 0
  return Math.max(0, Math.min(100, ((total - remaining) / total) * 100))
}

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

function buildSessionPayload(session: ActiveFocusSession, completed: boolean): Record<string, unknown> {
  const durationMs = session.originalTargetMs - computeRemaining(session)
  const durationMinutes = Math.max(1, Math.round(durationMs / 60000))
  return {
    duration: durationMinutes,
    goalId: session.goalId,
    goalName: session.goalName,
    dailyBlockId: session.blockId,
    todoId: session.todoId ?? null,
    completed,
    clientId: session.clientId,
    deviceId: session.deviceId,
  }
}

export function FocusTimerProvider({ children }: FocusTimerProviderProps) {
  const [session, setSession] = useState<ActiveFocusSession | null>(null)
  const [remainingMs, setRemainingMs] = useState(0)
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'failed'>('idle')
  const [lastCompletedSession, setLastCompletedSession] = useState<CompletedSessionSummary | null>(null)
  const tickRef = useRef<NodeJS.Timeout | null>(null)
  const sessionRef = useRef<ActiveFocusSession | null>(null)
  const lastSyncedClientIdRef = useRef<string | null>(null)

  const clearLastCompleted = useCallback(() => {
    setLastCompletedSession(null)
  }, [])

  const summarizeCompleted = useCallback((s: ActiveFocusSession): CompletedSessionSummary => ({
    clientId: s.clientId,
    durationMs: s.originalTargetMs - computeRemaining(s),
    goalId: s.goalId,
    goalName: s.goalName,
    todoId: s.todoId ?? null,
    todoTitle: s.todoTitle ?? null,
  }), [])

  const syncSession = useCallback(async (session: ActiveFocusSession, completed: boolean): Promise<void> => {
    if (lastSyncedClientIdRef.current === session.clientId) {
      return
    }
    const payload = buildSessionPayload(session, completed)
    try {
      await saveFocusSession(payload)
      lastSyncedClientIdRef.current = session.clientId
    } catch {
      queueForRetry(payload)
      throw new Error('Sync failed, queued for retry')
    }
  }, [])

  useEffect(() => {
    sessionRef.current = session
  }, [session])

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

  const handleTimerExpired = useCallback(async () => {
    const s = sessionRef.current
    if (!s || s.isBreak) {
      if (s?.isBreak) {
        setSession(null)
        saveActiveSession(null)
        setSyncStatus('idle')
        lastSyncedClientIdRef.current = null
      }
      return
    }

    setSyncStatus('syncing')
    try {
      await syncSession(s, true)
      setSyncStatus('synced')
      setLastCompletedSession(summarizeCompleted(s))
      setSession(null)
      saveActiveSession(null)
      lastSyncedClientIdRef.current = null
      window.dispatchEvent(new Event('focusTimerStopped'))
    } catch {
      setSyncStatus('failed')
      setLastCompletedSession(summarizeCompleted(s))
    }
  }, [syncSession, summarizeCompleted])

  useEffect(() => {
    const s = sessionRef.current
    if (!s || s.status === 'paused') {
      if (tickRef.current) {
        clearInterval(tickRef.current)
        tickRef.current = null
      }
      if (s && s.status === 'paused') {
        setRemainingMs(computeRemaining(s))
      }
      return
    }

    tickRef.current = setInterval(() => {
      const s2 = sessionRef.current
      if (!s2 || s2.status === 'paused') return
      const remaining = computeRemaining(s2)
      setRemainingMs(remaining)
      if (remaining <= 0) {
        handleTimerExpired()
      }
    }, 1000)

    return () => {
      if (tickRef.current) clearInterval(tickRef.current)
    }
  }, [session?.status, handleTimerExpired])

  const start = useCallback((
    targetMinutes: number,
    goalId: string | null = null,
    goalName: string | null = null,
    blockId: string | null = null,
    isBreak = false,
    todoId: string | null = null,
    todoTitle: string | null = null,
  ) => {
    const targetMs = targetMinutes * 60 * 1000
    const now = Date.now()
    // Use a persistent deviceId stored in localStorage, or generate a new one
    let deviceId = localStorage.getItem('kadence:focus:deviceId')
    if (!deviceId) {
      deviceId = crypto.randomUUID()
      localStorage.setItem('kadence:focus:deviceId', deviceId)
    }
    const newSession: ActiveFocusSession = {
      v: 1,
      status: 'running',
      clientId: crypto.randomUUID(),
      deviceId,
      goalId,
      goalName,
      blockId,
      todoId,
      todoTitle,
      isBreak,
      originalTargetMs: targetMs,
      startedAt: now,
      accumulatedPausedMs: 0,
      currentRunStartedAt: now,
      pausedAt: null,
      syncStatus: 'pending',
    }
    setSession(newSession)
    saveActiveSession(newSession)
    setRemainingMs(targetMs)
    lastSyncedClientIdRef.current = null
    setLastCompletedSession(null)
    window.dispatchEvent(new Event('focusTimerStarted'))
  }, [])

  const pause = useCallback(() => {
    const s = sessionRef.current
    if (!s || s.status !== 'running' || !s.currentRunStartedAt) return

    const now = Date.now()
    const paused: ActiveFocusSession = {
      ...s,
      status: 'paused',
      accumulatedPausedMs: s.accumulatedPausedMs + (now - s.currentRunStartedAt),
      currentRunStartedAt: null,
      pausedAt: now,
    }
    setSession(paused)
    saveActiveSession(paused)
    setRemainingMs(computeRemaining(paused))
  }, [])

  const resume = useCallback(() => {
    const s = sessionRef.current
    if (!s || s.status !== 'paused') return

    const now = Date.now()
    const resumed: ActiveFocusSession = {
      ...s,
      status: 'running',
      currentRunStartedAt: now,
      pausedAt: null,
    }
    setSession(resumed)
    saveActiveSession(resumed)
    setRemainingMs(computeRemaining(resumed))
  }, [])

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
    setLastCompletedSession(summarizeCompleted(s))
    setSession(null)
    saveActiveSession(null)
    lastSyncedClientIdRef.current = null
    window.dispatchEvent(new Event('focusTimerStopped'))
  }, [syncSession, summarizeCompleted])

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
    lastSyncedClientIdRef.current = null
    window.dispatchEvent(new Event('focusTimerStopped'))
  }, [syncSession])

  const reset = useCallback(() => {
    setSession(null)
    saveActiveSession(null)
    setRemainingMs(0)
    setSyncStatus('idle')
    setLastCompletedSession(null)
    lastSyncedClientIdRef.current = null
    window.dispatchEvent(new Event('focusTimerStopped'))
  }, [])

  useEffect(() => {
    flushSyncQueue().then(({ flushed }) => {
      if (flushed > 0) setSyncStatus('synced')
    })
    const interval = setInterval(() => {
      flushSyncQueue()
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const handleVisibility = () => {
      if (!document.hidden) {
        const s = sessionRef.current
        if (s) {
          setRemainingMs(computeRemaining(s))
        }
        flushSyncQueue()
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  useEffect(() => {
    const handleBeforeUnload = () => {
      const s = sessionRef.current
      if (s) saveActiveSession(s)
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [])

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === SESSION_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as ActiveFocusSession
          if (parsed?.clientId !== sessionRef.current?.clientId) {
            setSession(parsed)
            setRemainingMs(computeRemaining(parsed))
          }
        } catch {}
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const value: FocusTimerReturn = {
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
    lastCompletedSession,
    clearLastCompleted,
  }

  return (
    <FocusTimerContext.Provider value={value}>
      {children}
    </FocusTimerContext.Provider>
  )
}

export function useFocusTimer(): FocusTimerReturn {
  return useFocusTimerContext()
}