import { differenceInDays } from 'date-fns'

export interface StreakData {
    currentStreak: number
    longestStreak: number
    lastCompletedAt: Date | null
}

/**
 * Get start of day in UTC to avoid server timezone issues
 * This ensures consistent streak calculation regardless of server location
 */
function startOfDayUTC(date: Date): Date {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
}

/**
 * Calculate streak based on last completion timestamp
 * A streak is maintained if completed within the last calendar day (UTC)
 * A streak breaks if more than 1 day has passed since last completion
 */
export function calculateStreak(
    lastCompletedAt: Date | null,
    currentStreak: number,
    longestStreak: number
): StreakData {
    const now = startOfDayUTC(new Date())

    if (!lastCompletedAt) {
        // First time completion
        return {
            currentStreak: 1,
            longestStreak: Math.max(1, longestStreak),
            lastCompletedAt: new Date(),
        }
    }

    const lastCompleted = startOfDayUTC(new Date(lastCompletedAt))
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
 * Check if a task was completed today (UTC)
 */
export function isCompletedToday(lastCompletedAt: Date | null | undefined): boolean {
    if (!lastCompletedAt) return false

    const now = startOfDayUTC(new Date())
    const lastCompleted = startOfDayUTC(new Date(lastCompletedAt))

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
 * Check if a streak should be reset due to missed days (UTC)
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

    const now = startOfDayUTC(new Date())
    const lastCompleted = startOfDayUTC(new Date(lastCompletedAt))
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
