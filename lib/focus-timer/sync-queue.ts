import { getSyncQueue, saveSyncQueue, removeFromSyncQueue } from './local-storage'
import type { SyncQueueEntry } from './types'
import { saveFocusSession } from './api'

const MAX_RETRIES = 5
const BASE_DELAY_MS = 2000
const MAX_DELAY_MS = 60000

function getRetryDelay(attempts: number): number {
  const delay = Math.min(BASE_DELAY_MS * Math.pow(2, attempts), MAX_DELAY_MS)
  return delay + Math.random() * 1000
}

export async function flushSyncQueue(): Promise<{ flushed: number; remaining: number }> {
  const queue = getSyncQueue()
  if (queue.length === 0) return { flushed: 0, remaining: 0 }

  let flushed = 0
  const remaining: SyncQueueEntry[] = []

  for (const entry of queue) {
    if (entry.attempts >= MAX_RETRIES) {
      continue
    }

    if (Date.now() < entry.nextRetryAt) {
      remaining.push(entry)
      continue
    }

    try {
      await saveFocusSession(entry.payload)
      removeFromSyncQueue(entry.clientId)
      flushed++
    } catch {
      entry.attempts++
      entry.nextRetryAt = Date.now() + getRetryDelay(entry.attempts)
      remaining.push(entry)
    }
  }

  saveSyncQueue(remaining)
  return { flushed, remaining: remaining.length }
}

export function queueForRetry(payload: Record<string, unknown>): void {
  const clientId = payload.clientId as string
  if (!clientId) return

  const entry: SyncQueueEntry = {
    clientId,
    payload,
    attempts: 0,
    nextRetryAt: Date.now() + BASE_DELAY_MS,
  }

  const queue = getSyncQueue()
  const existing = queue.findIndex(e => e.clientId === clientId)
  if (existing >= 0) {
    queue[existing] = entry
  } else {
    queue.push(entry)
  }
  saveSyncQueue(queue)
}

export function getQueueSize(): number {
  return getSyncQueue().length
}
