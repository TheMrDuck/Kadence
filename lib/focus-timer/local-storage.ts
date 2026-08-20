import type { ActiveFocusSession, SyncQueueEntry } from './types'

export const SESSION_KEY = 'kadence_focus_session'
const SYNC_QUEUE_KEY = 'kadence_focus_sync_queue'
const LEGACY_KEYS = [
  'focusTimerStartTime',
  'focusTimerDuration',
  'focusTimerGoalId',
  'focusTimerGoalName',
  'focusTimerBlockId',
  'focusTimerIsBreak',
  'focusTimerPausedRemaining',
  'focusTimerPosition',
  'focusSessionsQueue',
  'focusTimerSharedState',
]

export function getActiveSession(): ActiveFocusSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && parsed.v === 1 && parsed.clientId) {
      return parsed as ActiveFocusSession
    }
    return null
  } catch {
    return null
  }
}

export function saveActiveSession(session: ActiveFocusSession | null): void {
  try {
    if (session) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    } else {
      localStorage.removeItem(SESSION_KEY)
    }
  } catch {}
}

export function getSyncQueue(): SyncQueueEntry[] {
  try {
    const raw = localStorage.getItem(SYNC_QUEUE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed as SyncQueueEntry[]
    return []
  } catch {
    return []
  }
}

export function saveSyncQueue(queue: SyncQueueEntry[]): void {
  try {
    if (queue.length > 0) {
      localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue))
    } else {
      localStorage.removeItem(SYNC_QUEUE_KEY)
    }
  } catch {}
}

export function addToSyncQueue(entry: SyncQueueEntry): void {
  const queue = getSyncQueue()
  const existing = queue.findIndex(e => e.clientId === entry.clientId)
  if (existing >= 0) {
    queue[existing] = entry
  } else {
    queue.push(entry)
  }
  saveSyncQueue(queue)
}

export function removeFromSyncQueue(clientId: string): void {
  const queue = getSyncQueue().filter(e => e.clientId !== clientId)
  saveSyncQueue(queue)
}

export function getPosition(): { x: number; y: number } {
  try {
    const raw = localStorage.getItem('focusTimerPosition')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
        return { x: parsed.x, y: parsed.y }
      }
    }
  } catch {}
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return { x: 5, y: 78 }
  }
  return { x: 72, y: 75 }
}

export function savePosition(pos: { x: number; y: number }): void {
  try {
    localStorage.setItem('focusTimerPosition', JSON.stringify(pos))
  } catch {}
}

export function clearLegacyKeys(): void {
  try {
    LEGACY_KEYS.forEach(key => localStorage.removeItem(key))
  } catch {}
}

export function migrateLegacyState(): ActiveFocusSession | null {
  try {
    const startTime = localStorage.getItem('focusTimerStartTime')
    const duration = localStorage.getItem('focusTimerDuration')
    if (!startTime || !duration) return null

    const startMs = parseInt(startTime)
    const durationMin = parseInt(duration)
    if (isNaN(startMs) || isNaN(durationMin)) return null

    const originalTargetMs = durationMin * 60 * 1000
    const elapsed = Date.now() - startMs
    if (elapsed >= originalTargetMs) return null

    const pausedRemaining = localStorage.getItem('focusTimerPausedRemaining')
    const isBreak = localStorage.getItem('focusTimerIsBreak') === 'true'

    // Get or create deviceId for legacy migration
    let deviceId = localStorage.getItem('kadence:focus:deviceId')
    if (!deviceId) {
      deviceId = crypto.randomUUID()
      localStorage.setItem('kadence:focus:deviceId', deviceId)
    }

    const session: ActiveFocusSession = {
      v: 1,
      status: pausedRemaining ? 'paused' : 'running',
      clientId: crypto.randomUUID(),
      deviceId,
      goalId: localStorage.getItem('focusTimerGoalId') || null,
      goalName: localStorage.getItem('focusTimerGoalName') || null,
      blockId: localStorage.getItem('focusTimerBlockId') || null,
      isBreak,
      originalTargetMs,
      startedAt: startMs,
      accumulatedPausedMs: pausedRemaining ? elapsed : 0,
      currentRunStartedAt: pausedRemaining ? null : startMs,
      pausedAt: pausedRemaining ? Date.now() : null,
      syncStatus: 'pending',
    }

    clearLegacyKeys()
    saveActiveSession(session)
    return session
  } catch {
    return null
  }
}
