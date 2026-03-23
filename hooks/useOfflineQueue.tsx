'use client'

import { useState, useEffect } from 'react'
import { useOnlineStatus } from '@/hooks/usePWA'
import { toast } from 'sonner'

interface QueuedAction {
    id: string
    type: string
    payload: any
    timestamp: number
}

const QUEUE_KEY = 'offlineActionQueue'

export function useOfflineQueue() {
    const [queue, setQueue] = useState<QueuedAction[]>([])
    const isOnline = useOnlineStatus()

    useEffect(() => {
        const saved = localStorage.getItem(QUEUE_KEY)
        if (saved) {
            setQueue(JSON.parse(saved))
        }
    }, [])

    useEffect(() => {
        if (isOnline && queue.length > 0) {
            processQueue()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOnline, queue.length])

    const addToQueue = (type: string, payload: any) => {
        const action: QueuedAction = {
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            type,
            payload,
            timestamp: Date.now(),
        }
        const newQueue = [...queue, action]
        setQueue(newQueue)
        localStorage.setItem(QUEUE_KEY, JSON.stringify(newQueue))
        toast.info('Action queued for when you\'re back online')
    }

    const processQueue = async () => {
        const actions = [...queue]
        let processed = 0

        for (const action of actions) {
            try {
                switch (action.type) {
                    case 'COMPLETE_BLOCK':
                        await fetch('/api/blocks', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(action.payload),
                        })
                        break
                    case 'CREATE_GOAL':
                        await fetch('/api/goals', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(action.payload),
                        })
                        break
                    case 'UPDATE_SETTINGS':
                        await fetch('/api/settings', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(action.payload),
                        })
                        break
                }
                processed++
            } catch (error) {
                console.error('Failed to process action:', action, error)
            }
        }

        if (processed > 0) {
            toast.success(`${processed} queued action${processed > 1 ? 's' : ''} synced!`)
        }

        setQueue([])
        localStorage.removeItem(QUEUE_KEY)
    }

    return { queue, addToQueue, isOnline, queueLength: queue.length }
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
            <div className="fixed top-0 left-0 right-0 bg-amber-500/90 text-amber-950 py-2 px-4 text-center text-sm font-medium z-50" role="alert">
                📡 You&apos;re offline. Changes will sync when connected.
            </div>
        )
    }

    if (showReconnected) {
        return (
            <div className="fixed top-0 left-0 right-0 bg-emerald-500/90 text-emerald-950 py-2 px-4 text-center text-sm font-medium z-50 animate-slide-up" role="alert">
                ✓ Back online! Syncing changes...
            </div>
        )
    }

    return null
}
