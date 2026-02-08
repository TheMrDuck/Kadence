/**
 * Recovery Detector for the AI Weekly Planner
 * 
 * Detects when the user needs a recovery day based on:
 * 1. Recent heavy cognitive load
 * 2. Completion rates dropping
 * 3. Consecutive heavy days
 */

import { WeeklyPlan, DailyBlock } from '@/types'

export interface RecoveryAnalysis {
    needsRecovery: boolean
    reason: string
    suggestedAction: 'light_day' | 'full_rest' | 'normal'
    heavyDayCount: number
    completionRate: number
}

/**
 * Analyze last week's performance to detect recovery needs
 */
export function analyzeRecoveryNeeds(
    lastWeekPlan: WeeklyPlan | null,
    lastWeekBlocks: DailyBlock[]
): RecoveryAnalysis {
    if (!lastWeekPlan || lastWeekBlocks.length === 0) {
        return {
            needsRecovery: false,
            reason: 'No previous week data',
            suggestedAction: 'normal',
            heavyDayCount: 0,
            completionRate: 1,
        }
    }

    // Count completed vs total blocks
    const totalBlocks = lastWeekBlocks.length
    const completedBlocks = lastWeekBlocks.filter(b => b.isCompleted).length
    const completionRate = totalBlocks > 0 ? completedBlocks / totalBlocks : 1

    // Count heavy days completed
    const heavyBlocks = lastWeekBlocks.filter(b => b.blockType === 'PRIMARY')
    const heavyDaysCompleted = new Set(
        heavyBlocks
            .filter(b => b.isCompleted)
            .map(b => b.dayOfWeek)
    ).size

    // Decision logic
    if (completionRate < 0.4) {
        return {
            needsRecovery: true,
            reason: 'Low completion rate last week - taking it easier',
            suggestedAction: 'full_rest',
            heavyDayCount: heavyDaysCompleted,
            completionRate,
        }
    }

    if (heavyDaysCompleted >= 5 && completionRate > 0.7) {
        return {
            needsRecovery: true,
            reason: 'Intense week with 5+ heavy days - schedule recovery',
            suggestedAction: 'light_day',
            heavyDayCount: heavyDaysCompleted,
            completionRate,
        }
    }

    if (completionRate < 0.6) {
        return {
            needsRecovery: true,
            reason: 'Moderate completion - consider lighter start',
            suggestedAction: 'light_day',
            heavyDayCount: heavyDaysCompleted,
            completionRate,
        }
    }

    return {
        needsRecovery: false,
        reason: 'Good performance last week',
        suggestedAction: 'normal',
        heavyDayCount: heavyDaysCompleted,
        completionRate,
    }
}

/**
 * Check if today should be a recovery day based on current week's progress
 */
export function shouldTodayBeRecovery(
    currentWeekBlocks: DailyBlock[],
    dayOfWeek: string
): boolean {
    // Sunday is always recovery
    if (dayOfWeek === 'Sunday') return true

    // Get blocks from this week before today
    const daysOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    const todayIndex = daysOrder.indexOf(dayOfWeek)

    const previousDaysBlocks = currentWeekBlocks.filter(b => {
        const blockDayIndex = daysOrder.indexOf(b.dayOfWeek)
        return blockDayIndex < todayIndex
    })

    // Count consecutive heavy days
    let consecutiveHeavyDays = 0
    for (let i = todayIndex - 1; i >= 0 && i >= todayIndex - 3; i--) {
        const dayBlocks = previousDaysBlocks.filter(b => b.dayOfWeek === daysOrder[i])
        const hadHeavyBlock = dayBlocks.some(b => b.blockType === 'PRIMARY')

        if (hadHeavyBlock) {
            consecutiveHeavyDays++
        } else {
            break
        }
    }

    // After 2+ consecutive heavy days, suggest recovery
    return consecutiveHeavyDays >= 2
}

/**
 * Get recovery intensity based on analysis
 */
export function getRecoveryIntensity(analysis: RecoveryAnalysis): {
    maxBlocks: number
    primaryAllowed: boolean
    suggestedMinutes: number
} {
    switch (analysis.suggestedAction) {
        case 'full_rest':
            return {
                maxBlocks: 1,
                primaryAllowed: false,
                suggestedMinutes: 60,
            }
        case 'light_day':
            return {
                maxBlocks: 2,
                primaryAllowed: false,
                suggestedMinutes: 120,
            }
        default:
            return {
                maxBlocks: 4,
                primaryAllowed: true,
                suggestedMinutes: 300,
            }
    }
}
