'use client'

import { useState, useEffect, useCallback } from 'react'
import { useOnlineStatus } from '@/hooks/usePWA'
import { toast } from 'sonner'
import { WifiOff } from 'lucide-react'

interface QueuedAction {
    id: string
    type: string
    payload: any
    timestamp: number
    retryCount: number
    maxRetries: number
}

const QUEUE_KEY = 'offlineActionQueue'
const MAX_RETRIES = 3
const RETRY_DELAYS = [1000, 3000, 10000]

const ACTION_HANDLERS: Record<string, (payload: any) => Promise<Response>> = {
    COMPLETE_BLOCK: (payload) => fetch('/api/blocks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    }),
    CREATE_GOAL: (payload) => fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    }),
    UPDATE_SETTINGS: (payload) => fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    }),
    CREATE_HABIT: (payload) => fetch('/api/habits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    }),
    UPDATE_HABIT: (payload) => fetch('/api/habits', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    }),
    CREATE_TODO: (payload) => fetch('/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    }),
    UPDATE_TODO: (payload) => fetch('/api/todos', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    }),
    LOG_MOOD: (payload) => fetch('/api/moods', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    }),
    START_FOCUS: (payload) => fetch('/api/focus-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    }),
    END_FOCUS: (payload) => fetch('/api/focus-sessions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    }),
}

export function useOfflineQueue() {
    const [queue, setQueue] = useState<QueuedAction[]>([])
    const isOnline = useOnlineStatus()
    const [processing, setProcessing] = useState(false)

    useEffect(() => {
        const saved = localStorage.getItem(QUEUE_KEY)
        if (saved) {
            try {
                setQueue(JSON.parse(saved))
            } catch {
                localStorage.removeItem(QUEUE_KEY)
            }
        }
    }, [])

    const saveQueue = useCallback((newQueue: QueuedAction[]) => {
        setQueue(newQueue)
        localStorage.setItem(QUEUE_KEY, JSON.stringify(newQueue))
    }, [])

    const processQueue = useCallback(async () => {
        if (processing || !isOnline || queue.length === 0) return

        setProcessing(true)
        let processed = 0
        const failedActions: QueuedAction[] = []

        for (const action of queue) {
            const handler = ACTION_HANDLERS[action.type]
            if (!handler) {
                console.warn(`No handler for action type: ${action.type}`)
                continue
            }

            try {
                const response = await handler(action.payload)
                if (response.ok) {
                    processed++
                } else if (action.retryCount < action.maxRetries) {
                    failedActions.push({
                        ...action,
                        retryCount: action.retryCount + 1,
                    })
                } else {
                    console.error('Action failed after max retries:', action)
                }
            } catch (error) {
                if (action.retryCount < action.maxRetries) {
                    failedActions.push({
                        ...action,
                        retryCount: action.retryCount + 1,
                    })
                } else {
                    console.error('Action failed after max retries:', action, error)
                }
            }
        }

        if (processed > 0) {
            toast.success(`${processed} queued action${processed > 1 ? 's' : ''} synced!`)
        }

        if (failedActions.length > 0) {
            saveQueue(failedActions)
            toast.info(`${failedActions.length} action${failedActions.length > 1 ? 's' : ''} will retry later`)
        } else {
            saveQueue([])
        }

        setProcessing(false)
    }, [isOnline, queue, processing, saveQueue])

    useEffect(() => {
        if (isOnline && queue.length > 0) {
            processQueue()
        }
    }, [isOnline, queue.length, processQueue])

    const addToQueue = useCallback((type: string, payload: any) => {
        const action: QueuedAction = {
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            type,
            payload,
            timestamp: Date.now(),
            retryCount: 0,
            maxRetries: MAX_RETRIES,
        }
        const newQueue = [...queue, action]
        saveQueue(newQueue)
        toast.info('Action queued for when you\'re back online')
    }, [queue, saveQueue])

    const clearQueue = useCallback(() => {
        saveQueue([])
        toast.info('Offline queue cleared')
    }, [saveQueue])

    const retryFailed = useCallback(() => {
        const failedActions = queue.filter(a => a.retryCount >= a.maxRetries)
        if (failedActions.length > 0) {
            const resetActions = failedActions.map(a => ({ ...a, retryCount: 0 }))
            const otherActions = queue.filter(a => a.retryCount < a.maxRetries)
            saveQueue([...otherActions, ...resetActions])
            processQueue()
        }
    }, [queue, saveQueue, processQueue])

    return { 
        queue, 
        addToQueue, 
        isOnline, 
        queueLength: queue.length,
        processing,
        clearQueue,
        retryFailed,
    }
}

export function OfflineIndicator() {
    const isOnline = useOnlineStatus()
    const [showReconnected, setShowReconnected] = useState(false)
    const [wasOffline, setWasOffline] = useState(false)

    useEffect(() => {
        if (!isOnline) {
            setWasOffline(true)
        } else if (wasOffline && isOnline) {
            setShowReconnected(true)
            setTimeout(() => setShowReconnected(false), 3000)
        }
    }, [isOnline, wasOffline])

    if (!isOnline) {
        return (
            <div className="fixed top-0 left-0 right-0 bg-ochre/90 text-foreground py-2 px-4 text-center text-sm font-medium z-50" role="alert">
                <span className="flex items-center justify-center gap-2"><WifiOff size={16} /> You&apos;re offline. Changes will sync when connected.</span>
            </div>
        )
    }

    if (showReconnected) {
        return (
            <div className="fixed top-0 left-0 right-0 bg-verdigris/90 text-foreground py-2 px-4 text-center text-sm font-medium z-50 animate-slide-up" role="alert">
                ✓ Back online! Syncing changes...
            </div>
        )
    }

    return null
}
