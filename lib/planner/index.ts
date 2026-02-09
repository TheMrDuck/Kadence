/**
 * AI Weekly Planner - Main Service
 * 
 * Generates weekly plans using rule-based logic, weighted priorities,
 * and cognitive load balancing. 100% FREE - no external AI APIs.
 * 
 * Key Features:
 * - Automatic week generation from goals and template
 * - Minimum Viable Week fallback
 * - Recovery day detection
 * - User-guided planning mode
 */

import { Goal, WeeklyPlan, DailyBlock, WeekTemplateStructure, BlockType } from '@/types'
import { getTopPriorityGoals, PriorityContext, shouldBeLightDay } from './priority-calculator'
import { analyzeRecoveryNeeds, getRecoveryIntensity, RecoveryAnalysis } from './recovery-detector'

export interface PlannerInput {
    goals: Goal[]
    weekTemplate: WeekTemplateStructure
    lastWeekPlan?: WeeklyPlan | null
    lastWeekBlocks?: DailyBlock[]
    userPreferences: {
        timeAvailable: 'light' | 'normal' | 'intense'
        energy: 'exhausted' | 'normal' | 'high'
        hasDeadlines: boolean
    }
}

export interface GeneratedDay {
    dayOfWeek: string
    date: Date
    blocks: {
        goalName: string
        goalId?: string
        blockType: BlockType
        plannedMinutes: number
        order: number
    }[]
    isRecoveryDay: boolean
    totalMinutes: number
}

export interface GeneratedWeekPlan {
    weekStart: Date
    weekNumber: number
    year: number
    days: GeneratedDay[]
    isMinimumViable: boolean
    plannedHours: number
    recoveryAnalysis: RecoveryAnalysis
}

// Day configuration based on user's available time
const TIME_CONFIG = {
    light: { dailyMinutes: 120, maxBlocksPerDay: 2 },
    normal: { dailyMinutes: 270, maxBlocksPerDay: 4 },
    intense: { dailyMinutes: 360, maxBlocksPerDay: 5 },
}

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

/**
 * Get the Monday of the current week
 */
function getWeekStart(date: Date = new Date()): Date {
    const d = new Date(date)
    const day = d.getDay()
    const diff = d.getDate() - day + (day === 0 ? -6 : 1)
    d.setDate(diff)
    d.setHours(0, 0, 0, 0)
    return d
}

/**
 * Get ISO week number
 */
function getWeekNumber(date: Date): number {
    const d = new Date(date)
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() + 4 - (d.getDay() || 7))
    const yearStart = new Date(d.getFullYear(), 0, 1)
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)
}

/**
 * Get date for a specific day of the week
 */
function getDateForDay(weekStart: Date, dayOfWeek: string): Date {
    const dayIndex = DAYS_OF_WEEK.indexOf(dayOfWeek)
    const date = new Date(weekStart)
    date.setDate(date.getDate() + dayIndex)
    return date
}

/**
 * Generate a full weekly plan
 */
export function generateWeeklyPlan(input: PlannerInput): GeneratedWeekPlan {
    const { goals, weekTemplate, lastWeekPlan, lastWeekBlocks, userPreferences } = input

    const weekStart = getWeekStart()
    const weekNumber = getWeekNumber(weekStart)
    const year = weekStart.getFullYear()

    // Analyze recovery needs
    const recoveryAnalysis = analyzeRecoveryNeeds(lastWeekPlan || null, lastWeekBlocks || [])

    // Get time config based on user preference (adjusted for recovery)
    let timeConfig = TIME_CONFIG[userPreferences.timeAvailable]
    if (userPreferences.energy === 'exhausted' || recoveryAnalysis.suggestedAction === 'full_rest') {
        timeConfig = TIME_CONFIG.light
    }

    const days: GeneratedDay[] = []
    let consecutiveHeavyDays = 0
    let previousDayWasHeavy = false
    let totalPlannedMinutes = 0

    // Track which goals have been scheduled
    const scheduledGoalIds = new Set<string>()
    const goalsByName = new Map(goals.map(g => [g.name, g]))
    const goalsById = new Map(goals.map(g => [g.id, g]))

    for (const dayOfWeek of DAYS_OF_WEEK) {
        const dayTemplate = weekTemplate[dayOfWeek]
        const isRecoveryDay = shouldBeLightDay(dayOfWeek, consecutiveHeavyDays, recoveryAnalysis.completionRate)

        const blocks: GeneratedDay['blocks'] = []
        let dayMinutes = 0
        let order = 0

        // Skip Sunday primary tasks
        if (dayOfWeek === 'Sunday') {
            days.push({
                dayOfWeek,
                date: getDateForDay(weekStart, dayOfWeek),
                blocks: [{
                    goalName: 'Weekly Planning & Rest',
                    blockType: 'RECOVERY',
                    plannedMinutes: 30,
                    order: 0,
                }],
                isRecoveryDay: true,
                totalMinutes: 30,
            })
            totalPlannedMinutes += 30
            consecutiveHeavyDays = 0
            previousDayWasHeavy = false
            continue
        }

        // Priority context for this day
        const priorityContext: PriorityContext = {
            previousDayWasHeavy,
            consecutiveHeavyDays,
            dayOfWeek,
            availableMinutes: timeConfig.dailyMinutes,
        }

        // Get prioritized goals (for fallback)
        const prioritizedGoals = getTopPriorityGoals(goals, priorityContext, timeConfig.maxBlocksPerDay)

        // Primary block from template
        if (dayTemplate?.primary && !isRecoveryDay) {
            const goal = goalsByName.get(dayTemplate.primary)
            if (goal && goal.status === 'ACTIVE') {
                blocks.push({
                    goalName: goal.name,
                    goalId: goal.id,
                    blockType: 'PRIMARY',
                    plannedMinutes: goal.estimatedMinutes,
                    order: order++,
                })
                dayMinutes += goal.estimatedMinutes
                scheduledGoalIds.add(goal.id)
                previousDayWasHeavy = goal.cognitiveLoad === 'HEAVY'
                if (goal.cognitiveLoad === 'HEAVY') {
                    consecutiveHeavyDays++
                }
            }
        }

        // Secondary block from template
        if (dayTemplate?.secondary && dayMinutes < timeConfig.dailyMinutes) {
            const goal = goalsByName.get(dayTemplate.secondary)
            if (goal && goal.status === 'ACTIVE') {
                blocks.push({
                    goalName: goal.name,
                    goalId: goal.id,
                    blockType: 'SECONDARY',
                    plannedMinutes: Math.min(goal.estimatedMinutes, timeConfig.dailyMinutes - dayMinutes),
                    order: order++,
                })
                dayMinutes += Math.min(goal.estimatedMinutes, timeConfig.dailyMinutes - dayMinutes)
                scheduledGoalIds.add(goal.id)
            }
        }

        // Recovery block (always light)
        if (dayTemplate?.recovery && typeof dayTemplate.recovery === 'string') {
            const recoveryGoal = goalsByName.get(dayTemplate.recovery)
            if (recoveryGoal && recoveryGoal.status === 'ACTIVE' && dayMinutes < timeConfig.dailyMinutes) {
                blocks.push({
                    goalName: recoveryGoal.name,
                    goalId: recoveryGoal.id,
                    blockType: 'RECOVERY',
                    plannedMinutes: Math.min(30, timeConfig.dailyMinutes - dayMinutes),
                    order: order++,
                })
                dayMinutes += 30
                scheduledGoalIds.add(recoveryGoal.id)
            } else if (!recoveryGoal) {
                // Static recovery activity
                blocks.push({
                    goalName: dayTemplate.recovery,
                    blockType: 'RECOVERY',
                    plannedMinutes: 15,
                    order: order++,
                })
                dayMinutes += 15
            }
        }

        // If no blocks were added from template, use priority-based selection
        if (blocks.length === 0 && prioritizedGoals.length > 0) {
            for (const goal of prioritizedGoals.slice(0, 2)) {
                blocks.push({
                    goalName: goal.name,
                    goalId: goal.id,
                    blockType: blocks.length === 0 ? 'PRIMARY' : 'SECONDARY',
                    plannedMinutes: goal.estimatedMinutes,
                    order: order++,
                })
                dayMinutes += goal.estimatedMinutes
                scheduledGoalIds.add(goal.id)
            }
        }

        days.push({
            dayOfWeek,
            date: getDateForDay(weekStart, dayOfWeek),
            blocks,
            isRecoveryDay,
            totalMinutes: dayMinutes,
        })

        totalPlannedMinutes += dayMinutes

        // Reset consecutive heavy days if this was a light day
        if (!previousDayWasHeavy) {
            consecutiveHeavyDays = 0
        }
    }

    // IMPORTANT: Ensure all active goals are scheduled at least once per week
    const unscheduledGoals = goals.filter(g =>
        g.status === 'ACTIVE' && !scheduledGoalIds.has(g.id)
    )

    if (unscheduledGoals.length > 0) {
        // Distribute unscheduled goals across days with lowest load (Mon-Sat only)
        const workDays = days.filter(d => d.dayOfWeek !== 'Sunday')

        for (const goal of unscheduledGoals) {
            // Find day with minimum total minutes
            const targetDay = workDays.reduce((min, day) =>
                day.totalMinutes < min.totalMinutes ? day : min
                , workDays[0])

            if (targetDay) {
                const blockType = targetDay.blocks.length === 0 ? 'PRIMARY' : 'SECONDARY'
                targetDay.blocks.push({
                    goalName: goal.name,
                    goalId: goal.id,
                    blockType,
                    plannedMinutes: goal.estimatedMinutes,
                    order: targetDay.blocks.length,
                })
                targetDay.totalMinutes += goal.estimatedMinutes
                totalPlannedMinutes += goal.estimatedMinutes
                scheduledGoalIds.add(goal.id)
            }
        }
    }

    return {
        weekStart,
        weekNumber,
        year,
        days,
        isMinimumViable: false,
        plannedHours: totalPlannedMinutes / 60,
        recoveryAnalysis,
    }
}

/**
 * Generate a Minimum Viable Week
 * Just the essentials: Core goals only, 4 days, minimal time
 */
export function generateMinimumViableWeek(goals: Goal[]): GeneratedWeekPlan {
    const weekStart = getWeekStart()
    const weekNumber = getWeekNumber(weekStart)
    const year = weekStart.getFullYear()

    // Only core goals
    const coreGoals = goals.filter(g => g.type === 'CORE' && g.status === 'ACTIVE')

    const days: GeneratedDay[] = []
    const scheduleDays = ['Monday', 'Wednesday', 'Thursday', 'Saturday']

    for (const dayOfWeek of DAYS_OF_WEEK) {
        if (!scheduleDays.includes(dayOfWeek)) {
            // Rest day
            days.push({
                dayOfWeek,
                date: getDateForDay(weekStart, dayOfWeek),
                blocks: [],
                isRecoveryDay: true,
                totalMinutes: 0,
            })
            continue
        }

        // Pick a core goal for this day
        const goalIndex = scheduleDays.indexOf(dayOfWeek)
        const goal = coreGoals[goalIndex % coreGoals.length]

        if (goal) {
            days.push({
                dayOfWeek,
                date: getDateForDay(weekStart, dayOfWeek),
                blocks: [{
                    goalName: goal.name,
                    goalId: goal.id,
                    blockType: 'PRIMARY',
                    plannedMinutes: 90,
                    order: 0,
                }],
                isRecoveryDay: false,
                totalMinutes: 90,
            })
        } else {
            days.push({
                dayOfWeek,
                date: getDateForDay(weekStart, dayOfWeek),
                blocks: [],
                isRecoveryDay: true,
                totalMinutes: 0,
            })
        }
    }

    const totalMinutes = days.reduce((sum, d) => sum + d.totalMinutes, 0)

    return {
        weekStart,
        weekNumber,
        year,
        days,
        isMinimumViable: true,
        plannedHours: totalMinutes / 60,
        recoveryAnalysis: {
            needsRecovery: false,
            reason: 'Minimum viable week - essential tasks only',
            suggestedAction: 'normal',
            heavyDayCount: 0,
            completionRate: 1,
        },
    }
}

/**
 * Export all planner functions
 */
export const weeklyPlanner = {
    generateWeeklyPlan,
    generateMinimumViableWeek,
    getWeekStart,
    getWeekNumber,
}
