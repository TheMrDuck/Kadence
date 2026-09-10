'use client'

import { useState, useEffect } from 'react'
import { RefreshCw } from 'lucide-react'

export default function SyncStatus() {
    const [isSyncing, setIsSyncing] = useState(false)
    const [lastSync, setLastSync] = useState<Date | null>(null)

    useEffect(() => {
        const handleSyncStart = () => setIsSyncing(true)
        const handleSyncEnd = () => {
            setIsSyncing(false)
            setLastSync(new Date())
        }

        window.addEventListener('swr:sync-start', handleSyncStart)
        window.addEventListener('swr:sync-end', handleSyncEnd)

        return () => {
            window.removeEventListener('swr:sync-start', handleSyncStart)
            window.removeEventListener('swr:sync-end', handleSyncEnd)
        }
    }, [])

    if (!isSyncing && !lastSync) return null

    return (
        <div className="fixed bottom-4 right-4 z-40 hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-card/90 border border-border shadow-resting backdrop-blur-md">
            <RefreshCw
                size={12}
                className={`text-muted-foreground ${isSyncing ? 'animate-spin' : ''}`}
            />
            <span className="text-xs text-muted-foreground">
                {isSyncing ? 'Syncing...' : 'Saved'}
            </span>
        </div>
    )
}
