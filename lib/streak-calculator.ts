import { differenceInDays, startOfDay } from 'date-fns'

export interface StreakData {
    currentStreak: number
    longestStreak: number
    lastCompletedAt: Date | null
}

/**
 * Calculate streak based on last completion timestamp
 * A streak is maintained if completed within the last 24 hours
 * A streak breaks if more than 1 day has passed since last completion
 */
export function calculateStreak(
    lastCompletedAt: Date | null,
    currentStreak: number,
    longestStreak: number
): StreakData {
    const now = startOfDay(new Date())

    if (!lastCompletedAt) {
        // First time completion
        return {
            currentStreak: 1,
            longestStreak: Math.max(1, longestStreak),
            lastCompletedAt: new Date(),
        }
    }

    const lastCompleted = startOfDay(new Date(lastCompletedAt))
    const daysSinceLastCompletion = differenceInDays(now, lastCompleted)

    if (daysSinceLastCompletion === 0) {
        // Already completed today
        return {
            currentStreak,
            longestStreak,
            lastCompletedAt: new Date(),
        }
    } else if (daysSinceLastCompletion === 1) {
        // Completed yesterday, increment streak
        const newStreak = currentStreak + 1
        return {
            currentStreak: newStreak,
            longestStreak: Math.max(newStreak, longestStreak),
            lastCompletedAt: new Date(),
        }
    } else {
        // Streak broken, reset to 1
        return {
            currentStreak: 1,
            longestStreak,
            lastCompletedAt: new Date(),
        }
    }
}

/**
 * Check if a task was completed today
 */
export function isCompletedToday(lastCompletedAt: Date | null | undefined): boolean {
    if (!lastCompletedAt) return false

    const now = startOfDay(new Date())
    const lastCompleted = startOfDay(new Date(lastCompletedAt))

    return differenceInDays(now, lastCompleted) === 0
}

/**
 * Calculate global streak across all activities
 * Returns the minimum streak among all activities (most conservative approach)
 */
export function calculateGlobalStreak(activityStreaks: number[]): number {
    if (activityStreaks.length === 0) return 0
    return Math.min(...activityStreaks)
}

/**
 * Check if a streak should be reset due to missed days
 * Returns updated streak data if reset is needed, or null if no reset needed
 */
export function checkAndResetStreak(
    lastCompletedAt: Date | null,
    currentStreak: number,
    longestStreak: number
): StreakData | null {
    if (!lastCompletedAt) {
        // No completion history, no reset needed
        return null
    }

    const now = startOfDay(new Date())
    const lastCompleted = startOfDay(new Date(lastCompletedAt))
    const daysSinceLastCompletion = differenceInDays(now, lastCompleted)

    // If more than 1 day has passed, reset the streak
    if (daysSinceLastCompletion > 1) {
        return {
            currentStreak: 0,
            longestStreak,
            lastCompletedAt,
        }
    }

    // No reset needed
    return null
}
