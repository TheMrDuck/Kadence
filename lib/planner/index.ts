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
 * 
 * Priority Logic:
 * 1. CORE goals (technical courses for graduation) are scheduled as PRIMARY blocks first
 * 2. SATELLITE goals (languages) are distributed as SECONDARY blocks
 * 3. Each CORE goal appears at least 2-3 times per week
 * 4. Each SATELLITE goal appears at least 1 time per week
 * 5. Cognitive load is balanced across the week
 */
export function generateWeeklyPlan(input: PlannerInput): GeneratedWeekPlan {
    const { goals, weekTemplate, lastWeekPlan, lastWeekBlocks, userPreferences } = input

    const weekStart = getWeekStart()
    const weekNumber = getWeekNumber(weekStart)
    const year = weekStart.getFullYear()

    // Analyze recovery needs
    const recoveryAnalysis = analyzeRecoveryNeeds(lastWeekPlan || null, lastWeekBlocks || [])

    // Get time config based on user preference
    let timeConfig = TIME_CONFIG[userPreferences.timeAvailable]
    if (userPreferences.energy === 'exhausted' || recoveryAnalysis.suggestedAction === 'full_rest') {
        timeConfig = TIME_CONFIG.light
    }

    // Separate goals by type
    const activeGoals = goals.filter(g => g.status === 'ACTIVE')
    const coreGoals = activeGoals.filter(g => g.type === 'CORE')
    const satelliteGoals = activeGoals.filter(g => g.type === 'SATELLITE')

    // Sort by priority: deadline-bearing goals first, then by days since last worked
    const sortByPriority = (a: Goal, b: Goal) => {
        // Deadline urgency  
        const aDays = a.deadline ? Math.max(0, Math.floor((new Date(a.deadline).getTime() - Date.now()) / 86400000)) : 999
        const bDays = b.deadline ? Math.max(0, Math.floor((new Date(b.deadline).getTime() - Date.now()) / 86400000)) : 999
        if (aDays !== bDays) return aDays - bDays

        // Days since last worked (higher = more urgent)
        const aLastWorked = a.lastWorkedAt ? Math.floor((Date.now() - new Date(a.lastWorkedAt).getTime()) / 86400000) : 999
        const bLastWorked = b.lastWorkedAt ? Math.floor((Date.now() - new Date(b.lastWorkedAt).getTime()) / 86400000) : 999
        return bLastWorked - aLastWorked
    }

    coreGoals.sort(sortByPriority)
    satelliteGoals.sort(sortByPriority)

    // Separate static (fixed days) vs dynamic (flexible) goals
    const staticGoals = activeGoals.filter(g => g.isDynamic === false)
    const dynamicGoals = activeGoals.filter(g => g.isDynamic !== false)
    
    const coreStatic = staticGoals.filter(g => g.type === 'CORE')
    const satelliteStatic = staticGoals.filter(g => g.type === 'SATELLITE')
    const coreDynamic = dynamicGoals.filter(g => g.type === 'CORE')
    const satelliteDynamic = dynamicGoals.filter(g => g.type === 'SATELLITE')

    const days: GeneratedDay[] = []
    let totalPlannedMinutes = 0
    const workDays = DAYS_OF_WEEK.filter(d => d !== 'Sunday')

    // Track how many times each goal has been scheduled
    const goalScheduleCount = new Map<string, number>()
    activeGoals.forEach(g => goalScheduleCount.set(g.id, 0))

    // === PHASE 0: Schedule STATIC goals (isDynamic: false) on their preferred days ===
    const staticAssignments: Map<string, Goal[]> = new Map()
    workDays.forEach(d => staticAssignments.set(d, []))
    
    const scheduleStaticGoals = (goals: Goal[], blockType: 'PRIMARY' | 'SECONDARY') => {
        for (const goal of goals) {
            const preferred = goal.preferredDays && goal.preferredDays.length > 0 
                ? goal.preferredDays 
                : workDays.slice(0, 3) // Default to Mon-Wed if no preferences
            
            // Schedule once on each preferred day (or at least 1-2 times)
            const timesPerWeek = Math.min(preferred.length, Math.max(1, Math.ceil(60 / goal.estimatedMinutes)))
            
            for (let i = 0; i < timesPerWeek; i++) {
                const day = preferred[i % preferred.length]
                const dayGoals = staticAssignments.get(day) || []
                
                // Check if goal already on this day
                if (!dayGoals.find(g => g.id === goal.id)) {
                    dayGoals.push(goal)
                    staticAssignments.set(day, dayGoals)
                    goalScheduleCount.set(goal.id, (goalScheduleCount.get(goal.id) || 0) + 1)
                }
            }
        }
    }
    
    scheduleStaticGoals(coreStatic, 'PRIMARY')
    scheduleStaticGoals(satelliteStatic, 'SECONDARY')

    // === PHASE 1: Schedule CORE goals as PRIMARY blocks ===
    // Distribute core goals across workdays using round-robin
    const coreAssignments: Map<string, Goal[]> = new Map()
    workDays.forEach(d => coreAssignments.set(d, []))

    if (coreDynamic.length > 0) {
        // Each core goal should appear multiple times per week
        // Target: at least ceil(6 / coreGoals.length) appearances per goal, min 2
        const targetPerGoal = Math.max(2, Math.ceil(6 / coreDynamic.length))

        let dayIndex = 0
        for (let round = 0; round < targetPerGoal; round++) {
            for (const goal of coreDynamic) {
                const count = goalScheduleCount.get(goal.id) || 0
                if (count >= targetPerGoal) continue

                const day = workDays[dayIndex % workDays.length]
                const dayGoals = coreAssignments.get(day) || []

                // Don't put the same goal twice on one day
                if (!dayGoals.find(g => g.id === goal.id)) {
                    dayGoals.push(goal)
                    coreAssignments.set(day, dayGoals)
                    goalScheduleCount.set(goal.id, count + 1)
                }
                dayIndex++
            }
        }
    }

    // === PHASE 2: Schedule SATELLITE goals as SECONDARY blocks ===
    const satelliteAssignments: Map<string, Goal[]> = new Map()
    workDays.forEach(d => satelliteAssignments.set(d, []))

    if (satelliteDynamic.length > 0) {
        // Each satellite goal should appear at least once per week
        // Target: distribute evenly across days with lowest core load
        const targetPerGoal = Math.max(1, Math.ceil(workDays.length / satelliteDynamic.length))

        // Sort workdays by core load (fewest core blocks first for satellite placement)
        const daysByLoad = [...workDays].sort((a, b) => {
            const aLoad = (coreAssignments.get(a) || []).reduce((s, g) => s + g.estimatedMinutes, 0)
            const bLoad = (coreAssignments.get(b) || []).reduce((s, g) => s + g.estimatedMinutes, 0)
            return aLoad - bLoad
        })

        let dayIndex = 0
        for (let round = 0; round < targetPerGoal; round++) {
            for (const goal of satelliteDynamic) {
                const count = goalScheduleCount.get(goal.id) || 0
                if (count >= targetPerGoal) continue

                const day = daysByLoad[dayIndex % daysByLoad.length]
                const satGoals = satelliteAssignments.get(day) || []
                const coreLoad = (coreAssignments.get(day) || []).reduce((s, g) => s + g.estimatedMinutes, 0)
                const satLoad = satGoals.reduce((s, g) => s + g.estimatedMinutes, 0)

                // Only add if it fits in the daily budget
                if (coreLoad + satLoad + goal.estimatedMinutes <= timeConfig.dailyMinutes) {
                    if (!satGoals.find(g => g.id === goal.id)) {
                        satGoals.push(goal)
                        satelliteAssignments.set(day, satGoals)
                        goalScheduleCount.set(goal.id, count + 1)
                    }
                }
                dayIndex++
            }
        }
    }

    // === PHASE 3: Build the daily plan from assignments ===
    let consecutiveHeavyDays = 0
    let previousDayWasHeavy = false

    for (const dayOfWeek of DAYS_OF_WEEK) {
        // Sunday = rest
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

        const isRecoveryDay = shouldBeLightDay(dayOfWeek, consecutiveHeavyDays, recoveryAnalysis.completionRate)
        const blocks: GeneratedDay['blocks'] = []
        let dayMinutes = 0
        let order = 0

        // Add STATIC goals (scheduled on specific days)
        const staticDayGoals = staticAssignments.get(dayOfWeek) || []
        for (const goal of staticDayGoals) {
            if (isRecoveryDay && goal.cognitiveLoad === 'HEAVY' && blocks.length > 0) continue
            
            // Check if goal already added (from core or satellite)
            if (!blocks.find(b => b.goalId === goal.id)) {
                blocks.push({
                    goalName: goal.name,
                    goalId: goal.id,
                    blockType: blocks.length === 0 ? 'PRIMARY' : 'SECONDARY',
                    plannedMinutes: goal.estimatedMinutes,
                    order: order++,
                })
                dayMinutes += goal.estimatedMinutes
            }
        }

        // Add CORE goals as PRIMARY blocks
        const coreDayGoals = coreAssignments.get(dayOfWeek) || []
        for (const goal of coreDayGoals) {
            if (isRecoveryDay && goal.cognitiveLoad === 'HEAVY' && blocks.length > 0) continue
            // Skip if already added as static
            if (staticDayGoals.find(g => g.id === goal.id)) continue

            blocks.push({
                goalName: goal.name,
                goalId: goal.id,
                blockType: blocks.length === 0 ? 'PRIMARY' : 'SECONDARY',
                plannedMinutes: goal.estimatedMinutes,
                order: order++,
            })
            dayMinutes += goal.estimatedMinutes
            previousDayWasHeavy = goal.cognitiveLoad === 'HEAVY'
            if (goal.cognitiveLoad === 'HEAVY') consecutiveHeavyDays++
        }

        // Add SATELLITE goals as SECONDARY blocks
        const satDayGoals = satelliteAssignments.get(dayOfWeek) || []
        for (const goal of satDayGoals) {
            // Skip if already added as static or core
            if (staticDayGoals.find(g => g.id === goal.id) || coreDayGoals.find(g => g.id === goal.id)) continue
            if (dayMinutes + goal.estimatedMinutes > timeConfig.dailyMinutes) break

            blocks.push({
                goalName: goal.name,
                goalId: goal.id,
                blockType: 'SECONDARY',
                plannedMinutes: goal.estimatedMinutes,
                order: order++,
            })
            dayMinutes += goal.estimatedMinutes
        }

        // Recovery block from template
        const dayTemplate = weekTemplate[dayOfWeek]
        if (dayTemplate?.recovery && typeof dayTemplate.recovery === 'string') {
            const recoveryGoal = activeGoals.find(g => g.name === dayTemplate.recovery)
            if (recoveryGoal && dayMinutes < timeConfig.dailyMinutes) {
                blocks.push({
                    goalName: recoveryGoal.name,
                    goalId: recoveryGoal.id,
                    blockType: 'RECOVERY',
                    plannedMinutes: Math.min(30, timeConfig.dailyMinutes - dayMinutes),
                    order: order++,
                })
                dayMinutes += 30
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

        if (!previousDayWasHeavy) {
            consecutiveHeavyDays = 0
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
