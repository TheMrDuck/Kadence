'use client'

import { useCallback } from 'react'

type HapticType = 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error' | 'selection'

export function useHaptics() {
    const triggerHaptic = useCallback((type: HapticType = 'light') => {
        if (typeof window === 'undefined' || !navigator.vibrate) return

        const patterns: Record<HapticType, number | number[]> = {
            light: 10,
            medium: 20,
            heavy: 30,
            success: [10, 50, 10],
            warning: [20, 30, 20],
            error: [30, 50, 30],
            selection: 5,
        }

        navigator.vibrate(patterns[type])
    }, [])

    const hapticLight = useCallback(() => triggerHaptic('light'), [triggerHaptic])
    const hapticMedium = useCallback(() => triggerHaptic('medium'), [triggerHaptic])
    const hapticHeavy = useCallback(() => triggerHaptic('heavy'), [triggerHaptic])
    const hapticSuccess = useCallback(() => triggerHaptic('success'), [triggerHaptic])
    const hapticWarning = useCallback(() => triggerHaptic('warning'), [triggerHaptic])
    const hapticError = useCallback(() => triggerHaptic('error'), [triggerHaptic])
    const hapticSelection = useCallback(() => triggerHaptic('selection'), [triggerHaptic])

    return {
        triggerHaptic,
        hapticLight,
        hapticMedium,
        hapticHeavy,
        hapticSuccess,
        hapticWarning,
        hapticError,
        hapticSelection,
    }
}
