import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export interface Progress {
    current: number
    target: number
    percentage: number
    completed: boolean
}

export interface StreakResult {
    currentStreak: number
    longestStreak: number
}

export function calculateCurrentProgress(current: number, target: number): Progress {
    if (target <= 0) {
        return {
            current: 0,
            target: 0,
            percentage: 0,
            completed: false
        }
    }

    let percentage = Math.round((current / target) * 100)

    if (percentage > 100) percentage = 100
    if (percentage < 0) percentage = 0

    return {
        current,
        target,
        percentage,
        completed: current >= target && target > 0
    }
}

/**
 * @deprecated Use calculateStreak from '@/lib/streak-calculator' instead.
 * This function is kept for backward compatibility but is no longer used.
 */
export function calculateStreak(
    records: Array<{ date: Date; completed: boolean }>
): StreakResult {
    if (!records || records.length === 0) {
        return { currentStreak: 0, longestStreak: 0 }
    }

    const sortedRecords = [...records].sort((a, b) =>
        b.date.getTime() - a.date.getTime()
    )

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    let expectedDate = new Date(today)
    let hasCompletedToday = false
    let currentStreak = 0
    let longestStreak = 0

    for (const record of sortedRecords) {
        const recordDate = new Date(record.date)
        recordDate.setHours(0, 0, 0, 0)

        if (record.completed) {
            const diffDays = Math.floor(
                (expectedDate.getTime() - recordDate.getTime()) / (1000 * 60 * 60 * 24)
            )

            if (diffDays === 0) {
                currentStreak++
                longestStreak = Math.max(longestStreak, currentStreak)
                hasCompletedToday = true
                expectedDate.setDate(expectedDate.getDate() - 1)
            } else if (diffDays === 1) {
                if (!hasCompletedToday && currentStreak > 0) {
                    expectedDate = new Date(today)
                } else if (currentStreak > 0) {
                    currentStreak++
                    longestStreak = Math.max(longestStreak, currentStreak)
                    expectedDate.setDate(expectedDate.getDate() - 1)
                }
            } else {
                currentStreak = 1
                longestStreak = Math.max(longestStreak, currentStreak)
                expectedDate = new Date(recordDate)
                expectedDate.setDate(expectedDate.getDate() - 1)
            }
        }
    }

    if (!hasCompletedToday && currentStreak > 0) {
        const yesterdayCompleted = sortedRecords.some(
            r => {
                const rd = new Date(r.date)
                rd.setHours(0, 0, 0, 0)
                return rd.getTime() === yesterday.getTime() && r.completed
            }
        )

        if (yesterdayCompleted) {
            currentStreak--
        }
    }

    return { currentStreak: Math.max(0, currentStreak), longestStreak }
}

export function formatDate(date: Date | null | undefined): string {
    if (!date) return ''

    const d = new Date(date)
    return d.toLocaleDateString()
}

export function formatDateString(date: Date | string | null | undefined): string {
    if (!date) return ''

    if (typeof date === 'string') {
        return date
    }

    const d = new Date(date)
    return d.toISOString().split('T')[0]
}

export function getDayOfWeek(date: Date | null | undefined): number {
    if (!date) return 0

    const d = new Date(date)
    return d.getDay()
}

export function isWithinTimeRange(startTime: string, endTime: string): boolean {
    const now = new Date()
    const [startHour, startMinute] = startTime.split(':').map(Number)
    const [endHour, endMinute] = endTime.split(':').map(Number)

    const start = new Date()
    start.setHours(startHour, startMinute, 0, 0)

    const end = new Date()
    end.setHours(endHour, endMinute, 0, 0)

    if (end <= start) {
        end.setDate(end.getDate() + 1)
    }

    return now >= start && now <= end
}

export function isWithinRange(
    currentTime: Date,
    startDate: Date,
    endDate: Date
): boolean {
    const start = new Date(startDate)
    start.setHours(0, 0, 0, 0)

    const end = new Date(endDate)
    end.setHours(23, 59, 59, 999)

    return currentTime >= start && currentTime <= end
}
