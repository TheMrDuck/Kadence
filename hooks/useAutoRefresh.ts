'use client'

import { useEffect, useRef, useCallback } from 'react'

interface UseAutoRefreshOptions {
    /** Refresh interval in milliseconds (default: 30000 = 30 seconds) */
    interval?: number
    /** Whether to refresh immediately on mount (default: false) */
    immediate?: boolean
    /** Whether the hook is enabled (default: true) */
    enabled?: boolean
    /** Callback when refresh starts */
    onRefreshStart?: () => void
    /** Callback when refresh ends */
    onRefreshEnd?: () => void
}

/**
 * Hook for automatic data refresh with visibility awareness
 * Pauses when tab is not visible to save resources
 */
export function useAutoRefresh(
    refreshFn: () => Promise<void> | void,
    options: UseAutoRefreshOptions = {}
) {
    const {
        interval = 30000,
        immediate = false,
        enabled = true,
        onRefreshStart,
        onRefreshEnd,
    } = options

    const intervalRef = useRef<NodeJS.Timeout | null>(null)
    const isRefreshingRef = useRef(false)

    const refresh = useCallback(async () => {
        if (isRefreshingRef.current) return

        isRefreshingRef.current = true
        onRefreshStart?.()

        try {
            await refreshFn()
        } catch (error) {
            console.error('Auto-refresh error:', error)
        } finally {
            isRefreshingRef.current = false
            onRefreshEnd?.()
        }
    }, [refreshFn, onRefreshStart, onRefreshEnd])

    useEffect(() => {
        if (!enabled) return

        // Immediate refresh if requested
        if (immediate) {
            refresh()
        }

        // Set up interval
        intervalRef.current = setInterval(refresh, interval)

        // Visibility change handler - pause when hidden
        const handleVisibilityChange = () => {
            if (document.hidden) {
                // Clear interval when tab is hidden
                if (intervalRef.current) {
                    clearInterval(intervalRef.current)
                    intervalRef.current = null
                }
            } else {
                // Resume interval and refresh immediately when visible
                refresh()
                intervalRef.current = setInterval(refresh, interval)
            }
        }

        document.addEventListener('visibilitychange', handleVisibilityChange)

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current)
            }
            document.removeEventListener('visibilitychange', handleVisibilityChange)
        }
    }, [enabled, interval, immediate, refresh])

    return { refresh, isRefreshing: isRefreshingRef.current }
}
