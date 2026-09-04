import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useCelebrations } from '@/hooks/useCelebrations'

vi.mock('canvas-confetti', () => ({
    default: vi.fn(),
}))

import confetti from 'canvas-confetti'

describe('useCelebrations', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.useFakeTimers()
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    it('should return all celebration functions', () => {
        const { result } = renderHook(() => useCelebrations())

        expect(result.current.triggerConfetti).toBeDefined()
        expect(result.current.triggerStreakCelebration).toBeDefined()
        expect(result.current.triggerMilestoneCelebration).toBeDefined()
        expect(result.current.triggerBurst).toBeDefined()
        expect(result.current.triggerCelebration).toBeDefined()
    })

    it('should call confetti with default options for triggerConfetti', () => {
        const { result } = renderHook(() => useCelebrations())

        act(() => {
            result.current.triggerConfetti()
        })

        expect(confetti).toHaveBeenCalledWith(
            expect.objectContaining({
                particleCount: 50,
                spread: 60,
                origin: { y: 0.7 },
            })
        )
    })

    it('should call confetti with custom options', () => {
        const { result } = renderHook(() => useCelebrations())

        act(() => {
            result.current.triggerConfetti({ particleCount: 100, colors: ['#ff0000'] })
        })

        expect(confetti).toHaveBeenCalledWith(
            expect.objectContaining({
                particleCount: 100,
                colors: ['#ff0000'],
            })
        )
    })

    it('should trigger streak celebration with correct colors for 7-day streak', () => {
        const { result } = renderHook(() => useCelebrations())

        act(() => {
            result.current.triggerStreakCelebration(7)
        })

        expect(confetti).toHaveBeenCalledWith(
            expect.objectContaining({
                colors: ['#ff6b35', '#f7931e', '#ffd700'],
            })
        )
    })

    it('should trigger milestone celebration for goal type', () => {
        const { result } = renderHook(() => useCelebrations())

        act(() => {
            result.current.triggerMilestoneCelebration('goal', 1)
        })

        expect(confetti).toHaveBeenCalledWith(
            expect.objectContaining({
                colors: ['#2ecc71', '#27ae60', '#58d68d'],
            })
        )
    })

    it('should trigger celebration with type "levelUp"', () => {
        const { result } = renderHook(() => useCelebrations())

        act(() => {
            result.current.triggerCelebration('levelUp')
        })

        expect(confetti).toHaveBeenCalledTimes(1)

        act(() => {
            vi.advanceTimersByTime(300)
        })

        expect(confetti).toHaveBeenCalledTimes(2)
    })

    it('should trigger celebration with type "perfectWeek"', () => {
        const { result } = renderHook(() => useCelebrations())

        act(() => {
            result.current.triggerCelebration('perfectWeek')
        })

        expect(confetti).toHaveBeenCalledWith(
            expect.objectContaining({
                particleCount: 150,
                spread: 120,
                duration: 3000,
            })
        )
    })
})