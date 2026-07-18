/**
 * Priority Calculator for the AI Weekly Planner
 * 
 * This module implements a weighted priority algorithm to determine
 * which goals should be scheduled and when. It uses multiple factors
 * to calculate priority scores without any external AI APIs.
 * 
 * Key Factors:
 * 1. Goal Type (Core vs Satellite)
 * 2. Days since last worked
 * 3. Deadline proximity
 * 4. Progress momentum (streak)
 * 5. Cognitive balance (Heavy/Light rotation)
 */

import { Goal, CognitiveLoad } from '@/types'

export interface PriorityContext {
    previousDayWasHeavy: boolean
    consecutiveHeavyDays: number
    dayOfWeek: string
    availableMinutes: number
}

export interface GoalWithPriority extends Goal {
    priorityScore: number
    priorityFactors: {
        baseTypePriority: number
        urgencyBonus: number
        deadlineBonus: number
        momentumBonus: number
        cognitiveBalanceBonus: number
    }
}

/**
 * Calculate days since a date
 */
function getDaysSince(date: Date | null | undefined): number {
    if (!date) return 999 // Never worked on = high urgency
    const now = new Date()
    const diff = now.getTime() - new Date(date).getTime()
    return Math.floor(diff / (1000 * 60 * 60 * 24))
}

/**
 * Calculate days until a deadline
 */
function getDaysUntil(date: Date | null | undefined): number {
    if (!date) return 999 // No deadline
    const now = new Date()
    const diff = new Date(date).getTime() - now.getTime()
    return Math.floor(diff / (1000 * 60 * 60 * 24))
}

/**
 * Calculate priority score for a single goal
 */
export function calculateGoalPriority(goal: Goal, context: PriorityContext): GoalWithPriority {
    const factors = {
        baseTypePriority: 0,
        urgencyBonus: 0,
        deadlineBonus: 0,
        momentumBonus: 0,
        cognitiveBalanceBonus: 0,
    }

    // 1. Base priority: Core goals weighted higher
    factors.baseTypePriority = goal.type === 'CORE' ? 100 : 50

    // 2. Urgency: Based on session completion ratio (less completed = more urgent)
    const completed = goal.totalSessionsCompleted || 0
    const scheduled = goal.totalSessionsScheduled || 0
    if (scheduled > 0) {
        const ratio = completed / scheduled
        factors.urgencyBonus = Math.min(Math.round((1 - ratio) * 30), 30)
    } else if (completed === 0) {
        factors.urgencyBonus = 15 // Never started
    }

    // 3. Deadline proximity bonus
    if (goal.deadline) {
        const daysUntil = getDaysUntil(goal.deadline)
        if (daysUntil < 7) {
            factors.deadlineBonus = 50 // High urgency
        } else if (daysUntil < 14) {
            factors.deadlineBonus = 30
        } else if (daysUntil < 30) {
            factors.deadlineBonus = 15
        }
    }

    // 4. Progress momentum: Reward completion ratio
    const completionRatio = scheduled > 0 ? completed / scheduled : 0
    factors.momentumBonus = Math.min(Math.round(completionRatio * 20), 20)

    // 5. Cognitive balance: Favor light tasks after heavy days
    if (context.previousDayWasHeavy && goal.cognitiveLoad === 'LIGHT') {
        factors.cognitiveBalanceBonus = 15
    }

    // Penalize heavy tasks if too many consecutive heavy days
    if (context.consecutiveHeavyDays >= 2 && goal.cognitiveLoad === 'HEAVY') {
        factors.cognitiveBalanceBonus = -20
    }

    // Calculate total priority score
    const priorityScore =
        factors.baseTypePriority +
        factors.urgencyBonus +
        factors.deadlineBonus +
        factors.momentumBonus +
        factors.cognitiveBalanceBonus

    return {
        ...goal,
        priorityScore,
        priorityFactors: factors,
    }
}

/**
 * Sort goals by priority and return top N goals that fit within time budget
 */
export function getTopPriorityGoals(
    goals: Goal[],
    context: PriorityContext,
    maxGoals: number = 4
): GoalWithPriority[] {
    // Filter only active goals
    const activeGoals = goals.filter(g => g.status === 'ACTIVE')

    // Calculate priority for each goal
    const goalsWithPriority = activeGoals.map(g => calculateGoalPriority(g, context))

    // Sort by priority (highest first)
    goalsWithPriority.sort((a, b) => b.priorityScore - a.priorityScore)

    // Take top goals that fit within time budget
    let totalMinutes = 0
    const selectedGoals: GoalWithPriority[] = []

    for (const goal of goalsWithPriority) {
        if (selectedGoals.length >= maxGoals) break
        if (totalMinutes + goal.estimatedMinutes > context.availableMinutes) continue

        selectedGoals.push(goal)
        totalMinutes += goal.estimatedMinutes
    }

    return selectedGoals
}

/**
 * Check if a day should be primarily heavy or light based on history
 */
export function shouldBeLightDay(
    dayOfWeek: string,
    consecutiveHeavyDays: number,
    lastWeekCompletionRate: number
): boolean {
    // Sunday is always light (rest/planning)
    if (dayOfWeek === 'Sunday') return true

    // After 2+ heavy days, suggest a lighter day
    if (consecutiveHeavyDays >= 2) return true

    // If last week's completion was low, suggest lighter approach
    if (lastWeekCompletionRate < 0.5) return true

    return false
}

/**
 * Get recommended cognitive load distribution for a day
 */
export function getRecommendedLoadDistribution(
    dayOfWeek: string,
    context: PriorityContext
): { primary: CognitiveLoad; secondary: CognitiveLoad; recovery: CognitiveLoad } {
    const isLightDay = shouldBeLightDay(dayOfWeek, context.consecutiveHeavyDays, 0.7)

    if (dayOfWeek === 'Sunday') {
        return {
            primary: 'LIGHT',
            secondary: 'LIGHT',
            recovery: 'LIGHT'
        }
    }

    if (dayOfWeek === 'Saturday') {
        // Saturday can be a deep dive day
        return {
            primary: 'HEAVY',
            secondary: 'LIGHT',
            recovery: 'LIGHT'
        }
    }

    if (isLightDay) {
        return {
            primary: 'MEDIUM',
            secondary: 'LIGHT',
            recovery: 'LIGHT'
        }
    }

    // Regular day: heavy primary, balance with light
    return {
        primary: 'HEAVY',
        secondary: 'MEDIUM',
        recovery: 'LIGHT'
    }
}
