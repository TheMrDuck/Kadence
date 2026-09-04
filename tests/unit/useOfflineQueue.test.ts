import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { useOfflineQueue } from '@/hooks/useOfflineQueue'

vi.mock('@/hooks/usePWA', () => ({
    useOnlineStatus: vi.fn(),
}))

import { useOnlineStatus } from '@/hooks/usePWA'

describe('useOfflineQueue', () => {
    const mockSetOnline = vi.fn()
    const mockOnlineStatus = { online: true }

    beforeEach(() => {
        vi.clearAllMocks()
        localStorage.clear()
        vi.useFakeTimers()

        ;(useOnlineStatus as any).mockReturnValue(true)
    })

    afterEach(() => {
        vi.useRealTimers()
        localStorage.clear()
    })

    it('should initialize with empty queue', () => {
        const { result } = renderHook(() => useOfflineQueue())

        expect(result.current.queue).toEqual([])
        expect(result.current.queueLength).toBe(0)
        expect(result.current.isOnline).toBe(true)
    })

    it('should add action to queue', () => {
        const { result } = renderHook(() => useOfflineQueue())

        act(() => {
            result.current.addToQueue('COMPLETE_BLOCK', { blockId: '123', isCompleted: true })
        })

        expect(result.current.queueLength).toBe(1)
        expect(result.current.queue[0].type).toBe('COMPLETE_BLOCK')
        expect(result.current.queue[0].payload).toEqual({ blockId: '123', isCompleted: true })
        expect(result.current.queue[0].retryCount).toBe(0)
        expect(result.current.queue[0].maxRetries).toBe(3)
    })

    it('should persist queue to localStorage', () => {
        const { result } = renderHook(() => useOfflineQueue())

        act(() => {
            result.current.addToQueue('CREATE_GOAL', { name: 'Test Goal' })
        })

        const stored = localStorage.getItem('offlineActionQueue')
        expect(stored).toBeTruthy()
        const parsed = JSON.parse(stored!)
        expect(parsed.length).toBe(1)
        expect(parsed[0].type).toBe('CREATE_GOAL')
    })

    it('should load queue from localStorage on init', () => {
        const savedQueue = [{
            id: 'test-1',
            type: 'COMPLETE_BLOCK',
            payload: { blockId: '123' },
            timestamp: Date.now(),
            retryCount: 0,
            maxRetries: 3,
        }]
        localStorage.setItem('offlineActionQueue', JSON.stringify(savedQueue))

        const { result } = renderHook(() => useOfflineQueue())

        expect(result.current.queueLength).toBe(1)
        expect(result.current.queue[0].type).toBe('COMPLETE_BLOCK')
    })

    it('should clear queue', () => {
        const { result } = renderHook(() => useOfflineQueue())

        act(() => {
            result.current.addToQueue('COMPLETE_BLOCK', { blockId: '123' })
        })
        expect(result.current.queueLength).toBe(1)

        act(() => {
            result.current.clearQueue()
        })

        expect(result.current.queueLength).toBe(0)
        expect(localStorage.getItem('offlineActionQueue')).toBe('[]')
    })

    it('should handle offline status changes', () => {
        const { result, rerender } = renderHook(() => useOfflineQueue())

        // Initially online
        expect(result.current.isOnline).toBe(true)

        // Go offline
        ;(useOnlineStatus as any).mockReturnValue(false)
        rerender()

        expect(result.current.isOnline).toBe(false)
    })

    it('should return processing state', () => {
        const { result } = renderHook(() => useOfflineQueue())

        expect(result.current.processing).toBe(false)
    })

    it('should have retryFailed function', () => {
        const { result } = renderHook(() => useOfflineQueue())

        expect(typeof result.current.retryFailed).toBe('function')
    })

    it('should handle corrupted localStorage gracefully', () => {
        localStorage.setItem('offlineActionQueue', 'invalid json')

        const { result } = renderHook(() => useOfflineQueue())

        expect(result.current.queue).toEqual([])
        expect(localStorage.getItem('offlineActionQueue')).toBeNull()
    })
})