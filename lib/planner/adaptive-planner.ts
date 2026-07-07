/**
 * Adaptive Planning Engine v2.0
 *
 * A cognitive-load-aware, performance-adaptive weekly plan generator.
 * No paid APIs - runs entirely locally using weighted scoring algorithms.
 *
 * Architecture:
 * 1. Scoring Engine - Calculates task weights using multiple factors
 * 2. Load Balancer - Ensures cognitive variety across days
 * 3. Burnout Detector - Monitors fatigue and adjusts intensity
 * 4. Plan Generator - Creates the actual schedule
 */

import { Goal, DailyBlock, WeekTemplateStructure, BlockType } from '@/types'

// ============================================================================
// DATA STRUCTURES
// ============================================================================

/** Performance context from previous weeks */
export interface PerformanceContext {
    lastWeekCompletionRate: number    // 0-1, completion rate of last week
    lastWeekBlocks: DailyBlock[]      // Actual blocks from last week
    missedDays: string[]              // Days user didn't complete (e.g., ["Monday", "Thursday"])
    averageCompletionLast4Weeks: number // Rolling average
    burnoutRisk: 'low' | 'medium' | 'high'
    energyLevel: 'low' | 'normal' | 'high'
    lateCompletionRate?: number         // 0-1, how often tasks completed on different day
    weekdayCompletionRates?: Record<string, number> // Dynamic load calibration rates
}

/** Goal with computed scores */
export interface ScoredGoal {
    goal: Goal
    priorityScore: number           // 0-100 based on deadline, type, importance
    cognitiveLoadScore: number     // 1-10 effective load (may be adjusted)
    momentumScore: number          // 0-100 based on recent progress
    stagnationRiskScore: number    // 0-100 based on days since last worked
    finalWeight: number            // Computed weighted score
    shouldScheduleThisWeek: boolean
    examBoost?: number             // 0-30 extra priority from upcoming exams
}

/** Simple schedule item for planner awareness */
export interface ScheduleItemInput {
    dayOfWeek: string
    startTime: string   // "HH:MM"
    endTime: string     // "HH:MM"
    title: string
}

/** Simple exam input for planner awareness */
export interface ExamInput {
    goalId: string | null
    goalName: string
    examDate: Date
    daysUntil: number
}

/** Daily plan with cognitive analysis */
export interface AdaptiveDay {
    dayOfWeek: string
    date: Date
    blocks: AdaptiveBlock[]
    totalMinutes: number
    cognitiveLoadSum: number       // Sum of cognitive loads (1-10 scale)
    cognitiveLoadLabel: 'light' | 'moderate' | 'heavy'
    isRecoveryDay: boolean
    primaryFocus: ScoredGoal | null
}

/** Block within a day */
export interface AdaptiveBlock {
    goal: Goal
    blockType: BlockType
    plannedMinutes: number
    cognitiveLoad: number          // 1-10 scale
    order: number
    reasoning: string              // Why this was placed here
}

/** Final generated week */
export interface AdaptiveWeekPlan {
    weekStart: Date
    weekNumber: number
    year: number
    days: AdaptiveDay[]
    metrics: WeekMetrics
    adjustments: PlanAdjustment[]
    explanation: string
}

/** Week-level metrics */
export interface WeekMetrics {
    totalPlannedMinutes: number
    totalCognitiveLoad: number
    heavyDays: number
    lightDays: number
    coreGoalDays: number
    satelliteGoalDays: number
    completionRatePrediction: number    // Expected completion based on load
    burnoutRiskScore: number            // 0-100
}

/** Adjustments made based on performance */
export interface PlanAdjustment {
    type: 'reduced_intensity' | 'increased_challenge' | 'minimum_viable' | 'catch_up' | 'maintenance'
    reason: string
    affectedGoals: string[]
}

// ============================================================================
// CONSTANTS
// ============================================================================

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const COGNITIVE_LOAD_MAP: Record<string, number> = {
    'LIGHT': 2,
    'MEDIUM': 5,
    'HEAVY': 8
}

const TIME_CONFIG = {
    light: { dailyMinutes: 90, maxCognitiveLoad: 12 },
    normal: { dailyMinutes: 180, maxCognitiveLoad: 20 },
    intense: { dailyMinutes: 270, maxCognitiveLoad: 28 },
}

// Scoring weights (tunable)
const SCORING_WEIGHTS = {
    priority: 0.30,
    stagnation: 0.25,
    momentum: 0.25,
    cognitiveBalance: 0.20,
}

// ============================================================================
// SCORING ENGINE
// ============================================================================

/**
 * Calculate all scores for a goal
 */
function scoreGoal(
    goal: Goal,
    performance: PerformanceContext,
    allGoals: Goal[],
    exams: ExamInput[]
): ScoredGoal {
    const priorityScore = calculatePriorityScore(goal, performance, allGoals)
    const cognitiveLoadScore = calculateCognitiveLoadScore(goal, performance)
    const momentumScore = calculateMomentumScore(goal)
    const stagnationRiskScore = calculateStagnationScore(goal)

    // Cognitive balance: prioritize opposite of yesterday's load
    const cognitiveBalanceScore = calculateCognitiveBalanceScore(goal, performance)

    // Exam boost: goals with exams in the next 7 days get priority
    const examBoost = calculateExamBoost(goal, exams)

    // Final weighted score
    const finalWeight =
        (priorityScore * SCORING_WEIGHTS.priority) +
        (stagnationRiskScore * SCORING_WEIGHTS.stagnation) +
        (momentumScore * SCORING_WEIGHTS.momentum) +
        (cognitiveBalanceScore * SCORING_WEIGHTS.cognitiveBalance) +
        examBoost

    // Decide if should schedule this week
    // Skip if: completed recently AND no deadline AND low stagnation
    // Static goals (isDynamic === false) ALWAYS get scheduled on their preferred days
    // Goals with upcoming exams ALWAYS get scheduled
    const shouldScheduleThisWeek =
        goal.isDynamic === false ||
        stagnationRiskScore > 20 ||
        priorityScore > 50 ||
        goal.deadline !== null ||
        examBoost > 0

    return {
        goal,
        priorityScore,
        cognitiveLoadScore,
        momentumScore,
        stagnationRiskScore,
        finalWeight,
        shouldScheduleThisWeek,
        examBoost
    }
}

/**
 * Priority Score (0-100)
 * Factors: deadline urgency, goal type, deadline proximity
 */
function calculatePriorityScore(
    goal: Goal,
    performance: PerformanceContext,
    allGoals: Goal[]
): number {
    let score = 50 // Base score

    // Type bonus: CORE goals are higher priority
    if (goal.type === 'CORE') score += 20

    // Deadline urgency (more urgent = higher score)
    if (goal.deadline) {
        const daysUntil = Math.floor((new Date(goal.deadline).getTime() - Date.now()) / 86400000)
        if (daysUntil < 0) score += 30 // Overdue!
        else if (daysUntil < 7) score += 20
        else if (daysUntil < 30) score += 10
        else if (daysUntil < 90) score += 5
    }

    // If other goals have deadlines, this goal's relative priority decreases
    const goalsWithDeadlines = allGoals.filter(g => g.deadline && g.id !== goal.id)
    if (goalsWithDeadlines.length > 0) {
        score -= goalsWithDeadlines.length * 3
    }

    return Math.max(0, Math.min(100, score))
}

/**
 * Effective Cognitive Load Score (1-10)
 * Adjusted based on user performance
 */
function calculateCognitiveLoadScore(
    goal: Goal,
    performance: PerformanceContext
): number {
    const baseLoad = COGNITIVE_LOAD_MAP[goal.cognitiveLoad] || 5

    // If user is struggling (low completion), reduce load
    if (performance.lastWeekCompletionRate < 0.6) {
        return Math.max(1, baseLoad - 2)
    }

    // If user is high performing, allow more challenge
    if (performance.lastWeekCompletionRate > 0.85 && performance.energyLevel === 'high') {
        return Math.min(10, baseLoad + 1)
    }

    return baseLoad
}

/**
 * Momentum Score (0-100)
 * Based on recent progress - higher = more momentum
 */
function calculateMomentumScore(goal: Goal): number {
    if (!goal.lastWorkedAt) return 30 // Never worked

    const daysSince = Math.floor((Date.now() - new Date(goal.lastWorkedAt).getTime()) / 86400000)

    // Good momentum: worked within last 3 days
    if (daysSince <= 3) return 80 + (20 - daysSince * 5)

    // Decaying momentum: 4-7 days
    if (daysSince <= 7) return 60 - (daysSince - 3) * 10

    // Stagnating: 8-14 days
    if (daysSince <= 14) return 40 - (daysSince - 7) * 5

    // Dead: haven't worked in 2+ weeks
    return Math.max(0, 20 - (daysSince - 14) * 2)
}

/**
 * Stagnation Risk Score (0-100)
 * Higher = more risk of giving up
 */
function calculateStagnationScore(goal: Goal): number {
    if (!goal.lastWorkedAt) return 80 // Never started = high risk

    const daysSince = Math.floor((Date.now() - new Date(goal.lastWorkedAt).getTime()) / 86400000)

    // Fresh: worked today/yesterday
    if (daysSince <= 1) return 0

    // Building: 2-3 days
    if (daysSince <= 3) return 20

    // Warning: 4-7 days
    if (daysSince <= 7) return 40 + (daysSince - 3) * 10

    // Danger: 1-2 weeks
    if (daysSince <= 14) return 80 + (daysSince - 7) * 3

    // Critical: 2+ weeks
    return 100
}

/**
 * Cognitive Balance Score (0-100)
 * Prefer goals that balance yesterday's cognitive load
 */
function calculateCognitiveBalanceScore(
    goal: Goal,
    performance: PerformanceContext
): number {
    // If no history, use neutral score
    if (!performance.lastWeekBlocks || performance.lastWeekBlocks.length === 0) {
        return 50
    }

    // Get yesterday's cognitive load from last week's data
    const today = new Date().getDay()
    const yesterday = today === 0 ? 6 : today - 1 // Monday=0, so Sunday=6

    const yesterdayBlocks = performance.lastWeekBlocks.filter(b => {
        const blockDay = new Date(b.date).getDay()
        return blockDay === yesterday
    })

    if (yesterdayBlocks.length === 0) return 50

    const yesterdayLoad = yesterdayBlocks.reduce((sum, b) => {
        const goal = b.goal
        return sum + (goal ? COGNITIVE_LOAD_MAP[goal.cognitiveLoad] || 5 : 5)
    }, 0)

    // If yesterday was heavy, prefer light today
    const goalLoad = COGNITIVE_LOAD_MAP[goal.cognitiveLoad] || 5

    if (yesterdayLoad >= 15 && goalLoad <= 5) return 80 // Good recovery
    if (yesterdayLoad >= 15 && goalLoad >= 7) return 20 // Don't stack heavy

    if (yesterdayLoad <= 8 && goalLoad >= 7) return 70 // Can handle heavy after light

    return 50 // Neutral
}

// ============================================================================
// BURNOUT DETECTION
// ============================================================================

/**
 * Calculate exam priority boost (0-30)
 * Goals with exams in the next 7 days get significant priority
 */
function calculateExamBoost(goal: Goal, exams: ExamInput[]): number {
    // Direct match: exam has a goalId matching this goal
    const directExam = exams.find(e => e.goalId === goal.id)
    if (directExam) {
        if (directExam.daysUntil <= 2) return 30   // Exam in 1-2 days: maximum urgency
        if (directExam.daysUntil <= 4) return 20   // Exam in 3-4 days: high urgency
        if (directExam.daysUntil <= 7) return 10   // Exam in 5-7 days: moderate urgency
        return 5                                    // Exam in 8+ days: slight boost
    }

    // Name fuzzy match: exam goalName contains this goal's name or vice versa
    const goalNameLower = goal.name.toLowerCase()
    const relatedExam = exams.find(e => {
        const examNameLower = e.goalName.toLowerCase()
        return examNameLower.includes(goalNameLower) || goalNameLower.includes(examNameLower)
    })

    if (relatedExam) {
        if (relatedExam.daysUntil <= 2) return 25
        if (relatedExam.daysUntil <= 4) return 15
        if (relatedExam.daysUntil <= 7) return 8
        return 3
    }

    // Category match: if exam is in same category as goal
    if (goal.category) {
        const categoryExam = exams.find(e => {
            const examNameLower = e.goalName.toLowerCase()
            return examNameLower.includes(goal.category!.toLowerCase())
        })
        if (categoryExam && categoryExam.daysUntil <= 7) {
            return categoryExam.daysUntil <= 3 ? 10 : 5
        }
    }

    return 0
}

/**
 * Compute schedule load per day from class items
 * Returns minutes occupied and cognitive cost per day
 */
function computeScheduleLoad(scheduleItems: ScheduleItemInput[]): Record<string, { minutes: number; cognitiveCost: number }> {
    const loadByDay: Record<string, { minutes: number; cognitiveCost: number }> = {}

    for (const item of scheduleItems) {
        if (!loadByDay[item.dayOfWeek]) {
            loadByDay[item.dayOfWeek] = { minutes: 0, cognitiveCost: 0 }
        }

        // Parse start/end times to calculate duration
        const [startH, startM] = item.startTime.split(':').map(Number)
        const [endH, endM] = item.endTime.split(':').map(Number)
        const durationMinutes = (endH * 60 + endM) - (startH * 60 + startM)

        if (durationMinutes > 0) {
            loadByDay[item.dayOfWeek].minutes += durationMinutes
            // Each class hour costs ~3 cognitive load points (attending is mentally draining)
            loadByDay[item.dayOfWeek].cognitiveCost += Math.round((durationMinutes / 60) * 3)
        }
    }

    return loadByDay
}

/**
 * Detect burnout risk and determine adjustments
 */
function detectBurnoutAndAdjust(
    performance: PerformanceContext,
    allGoals: Goal[]
): { burnoutRisk: 'low' | 'medium' | 'high', adjustments: PlanAdjustment[] } {
    const adjustments: PlanAdjustment[] = []

    let burnoutRisk: 'low' | 'medium' | 'high' = 'low'

    // Factor 1: Completion rate
    if (performance.lastWeekCompletionRate < 0.4) {
        burnoutRisk = 'high'
        adjustments.push({
            type: 'minimum_viable',
            reason: 'Completion rate below 40% - generating minimum viable week',
            affectedGoals: allGoals.map(g => g.name)
        })
    } else if (performance.lastWeekCompletionRate < 0.6) {
        burnoutRisk = 'medium'
        adjustments.push({
            type: 'reduced_intensity',
            reason: 'Completion rate below 60% - reducing intensity',
            affectedGoals: allGoals.filter(g => g.cognitiveLoad === 'HEAVY').map(g => g.name)
        })
    }

    // Factor 2: Missed days
    const missedDays = performance.missedDays.length
    if (missedDays >= 3) {
        burnoutRisk = burnoutRisk === 'high' ? 'high' : 'medium'
        adjustments.push({
            type: 'maintenance',
            reason: `${missedDays} days missed - focusing on consistency over volume`,
            affectedGoals: allGoals.map(g => g.name)
        })
    }

    // Factor 3: High performance - can handle more
    if (performance.lastWeekCompletionRate > 0.9 && performance.energyLevel === 'high') {
        adjustments.push({
            type: 'increased_challenge',
            reason: 'High performance - adding extra challenge',
            affectedGoals: allGoals.filter(g => g.type === 'CORE').map(g => g.name)
        })
    }

    // Factor 4: No catch-up punishment
    if (missedDays > 0 && burnoutRisk !== 'high') {
        adjustments.push({
            type: 'catch_up',
            reason: 'Missed days detected - NOT doubling tasks (prevents burnout)',
            affectedGoals: []
        })
    }

    return { burnoutRisk, adjustments }
}

// ============================================================================
// PLAN GENERATION
// ============================================================================

/**
 * Generate an adaptive weekly plan
 */
export function generateAdaptivePlan(
    goals: Goal[],
    performance: PerformanceContext,
    userPreferences: {
        timeAvailable: 'light' | 'normal' | 'intense'
        energy: 'low' | 'normal' | 'high'
        restDays?: string[]
        scheduleItems?: ScheduleItemInput[]
        exams?: ExamInput[]
    }
): AdaptiveWeekPlan {
    const now = new Date()
    const weekStart = getMonday(now)
    const weekNumber = getWeekNumber(now)
    const year = now.getFullYear()

    // 0. Energy adjusts intensity before anything else
    // exhausted/low → drop one level, high → bump one level
    let baseIntensity: 'light' | 'normal' | 'intense' = userPreferences.timeAvailable
    if (userPreferences.energy === 'low') {
        if (baseIntensity === 'normal') baseIntensity = 'light'
        else if (baseIntensity === 'intense') baseIntensity = 'normal'
    } else if (userPreferences.energy === 'high') {
        if (baseIntensity === 'light') baseIntensity = 'normal'
        else if (baseIntensity === 'normal') baseIntensity = 'intense'
    }

    // 1. Detect burnout and get adjustments
    const { burnoutRisk, adjustments } = detectBurnoutAndAdjust(performance, goals)

    // 2. Score all goals (with exam boost)
    const exams = userPreferences.exams || []
    const scoredGoals = goals
        .filter(g => g.status === 'ACTIVE')
        .map(g => scoreGoal(g, performance, goals, exams))
        .sort((a, b) => b.finalWeight - a.finalWeight)

    const goalsToSchedule = scoredGoals.filter(g => g.shouldScheduleThisWeek)

    // 3. Determine intensity based on burnout risk (after energy adjustment)
    let intensity = baseIntensity
    if (burnoutRisk === 'high') intensity = 'light'
    else if (burnoutRisk === 'medium' && intensity === 'intense') intensity = 'normal'

    const config = TIME_CONFIG[intensity]

    // 4. Pre-compute schedule load per day from classes
    const scheduleItems = userPreferences.scheduleItems || []
    const scheduleLoadByDay = computeScheduleLoad(scheduleItems)

    // 5. Generate daily plans
    const days: AdaptiveDay[] = []
    const restDays = userPreferences.restDays || ['Sunday']

    // Track what's been scheduled to avoid duplicates
    const scheduledGoals = new Map<string, number>() // goalId -> times scheduled

    // Track cognitive load by day type
    const dayLoads: Record<string, number> = {}
    DAYS_OF_WEEK.forEach(d => dayLoads[d] = 0)

    // === PHASE 0: Pre-schedule STATIC goals (isDynamic === false) on preferred days ===
    // Static goals ONLY appear on their preferredDays, never distributed elsewhere
    const staticGoals = goalsToSchedule.filter(sg => sg.goal.isDynamic === false)
    const dynamicGoals = goalsToSchedule.filter(sg => sg.goal.isDynamic !== false)

    // Pre-compute static blocks per day: Map<dayOfWeek, AdaptiveBlock[]>
    const staticBlocksByDay = new Map<string, AdaptiveBlock[]>()
    const staticMinutesByDay = new Map<string, number>()
    const staticLoadByDay = new Map<string, number>()
    DAYS_OF_WEEK.forEach(d => {
        staticBlocksByDay.set(d, [])
        staticMinutesByDay.set(d, 0)
        staticLoadByDay.set(d, 0)
    })

    for (const sg of staticGoals) {
        const preferred = sg.goal.preferredDays && sg.goal.preferredDays.length > 0
            ? sg.goal.preferredDays
            : ['Monday', 'Wednesday', 'Friday'] // Fallback if no preferred days set

        for (const day of preferred) {
            if (restDays.includes(day)) continue // Don't schedule on rest days
            const existingBlocks = staticBlocksByDay.get(day) || []
            // Don't add the same goal twice on the same day
            if (existingBlocks.some(b => b.goal.id === sg.goal.id)) continue

            const currentMinutes = staticMinutesByDay.get(day) || 0
            const currentLoad = staticLoadByDay.get(day) || 0
            const goalMinutes = sg.goal.estimatedMinutes || 60
            const goalLoad = sg.cognitiveLoadScore

            // Dynamic capacity calibration based on historical weekday completion rates
            const dayRate = performance.weekdayCompletionRates?.[day]
            const isFailingDay = dayRate !== undefined && dayRate < 0.45
            const dayMaxMins = isFailingDay ? Math.round(config.dailyMinutes * 0.65) : config.dailyMinutes
            const dayMaxLd = isFailingDay ? Math.round(config.maxCognitiveLoad * 0.65) : config.maxCognitiveLoad

            // Only add if it fits in the daily budget
            if (currentMinutes + goalMinutes <= dayMaxMins &&
                currentLoad + goalLoad <= dayMaxLd) {
                existingBlocks.push({
                    goal: sg.goal,
                    blockType: existingBlocks.length === 0 ? 'PRIMARY' : 'SECONDARY',
                    plannedMinutes: goalMinutes,
                    cognitiveLoad: goalLoad,
                    order: existingBlocks.length,
                    reasoning: `static goal, fixed to ${day}`
                })
                staticBlocksByDay.set(day, existingBlocks)
                staticMinutesByDay.set(day, currentMinutes + goalMinutes)
                staticLoadByDay.set(day, currentLoad + goalLoad)
                scheduledGoals.set(sg.goal.id, (scheduledGoals.get(sg.goal.id) || 0) + 1)
            }
        }
    }

    // Get previous day load for balancing
    let previousDayLoad = 0

    for (const dayOfWeek of DAYS_OF_WEEK) {
        const isRestDay = restDays.includes(dayOfWeek)
        const date = getDateForDay(weekStart, dayOfWeek)

        // Dynamic capacity calibration based on historical weekday completion rates
        const weekdayRate = performance.weekdayCompletionRates?.[dayOfWeek]
        const isFailingWeekday = weekdayRate !== undefined && weekdayRate < 0.45
        let dayMaxMinutes = isFailingWeekday ? Math.round(config.dailyMinutes * 0.65) : config.dailyMinutes
        let dayMaxLoad = isFailingWeekday ? Math.round(config.maxCognitiveLoad * 0.65) : config.maxCognitiveLoad

        // Subtract schedule (class) load from available capacity
        const daySchedule = scheduleLoadByDay[dayOfWeek]
        if (daySchedule && daySchedule.minutes > 0) {
            dayMaxMinutes = Math.max(30, dayMaxMinutes - daySchedule.minutes)
            dayMaxLoad = Math.max(4, dayMaxLoad - daySchedule.cognitiveCost)

            if (!adjustments.some(a => a.type === 'reduced_intensity' && a.reason.includes(dayOfWeek) && a.reason.includes('classes'))) {
                adjustments.push({
                    type: 'reduced_intensity',
                    reason: `${dayOfWeek} has ${Math.round(daySchedule.minutes / 60)}h of classes — reducing study capacity by ${daySchedule.minutes}min and cognitive budget by ${daySchedule.cognitiveCost} points.`,
                    affectedGoals: []
                })
            }
        }

        if (isFailingWeekday) {
            if (!adjustments.some(a => a.type === 'reduced_intensity' && a.reason.includes(dayOfWeek))) {
                adjustments.push({
                    type: 'reduced_intensity',
                    reason: `Dynamic load calibration: Reduced capacity on ${dayOfWeek} by 35% due to low historical completion (${Math.round(weekdayRate * 100)}%).`,
                    affectedGoals: []
                })
            }
        }

        // Determine if this should be a recovery day
        const isRecoveryDay = shouldBeRecoveryDay(dayOfWeek, previousDayLoad, dayLoads)

        if (isRestDay || isRecoveryDay) {
            // Even on recovery/rest days, preserve pre-placed STATIC goals
            const preplacedStatic = staticBlocksByDay.get(dayOfWeek) || []
            const staticMins = staticMinutesByDay.get(dayOfWeek) || 0
            const staticLoad = staticLoadByDay.get(dayOfWeek) || 0

            days.push({
                dayOfWeek,
                date,
                blocks: isRestDay ? [] : [...preplacedStatic], // Rest days (Sunday) = empty, recovery days keep static
                totalMinutes: isRestDay ? 0 : staticMins,
                cognitiveLoadSum: isRestDay ? 0 : staticLoad,
                cognitiveLoadLabel: 'light',
                isRecoveryDay: true,
                primaryFocus: null
            })
            dayLoads[dayOfWeek] = isRestDay ? 0 : staticLoad
            previousDayLoad = isRestDay ? 0 : staticLoad
            continue
        }

        // Start with any static blocks pre-placed on this day
        const preplacedBlocks = staticBlocksByDay.get(dayOfWeek) || []
        const dayBlocks: AdaptiveBlock[] = [...preplacedBlocks]
        let dayMinutes = staticMinutesByDay.get(dayOfWeek) || 0
        let dayLoad = staticLoadByDay.get(dayOfWeek) || 0
        let order = preplacedBlocks.length

        // Get available DYNAMIC goals for this day (static goals already placed above)
        let availableGoals = dynamicGoals.filter(sg => {
            const timesScheduled = scheduledGoals.get(sg.goal.id) || 0
            const prefersDay = sg.goal.preferredDays?.includes(dayOfWeek) ?? true
            const maxTimes = getMaxScheduledTimes(sg.goal.type, dynamicGoals.length, intensity)
            return timesScheduled < maxTimes && (prefersDay || timesScheduled < maxTimes - 1)
        })

        // Sort by final weight (highest priority first)
        availableGoals.sort((a, b) => b.finalWeight - a.finalWeight)

        // PRIMARY BLOCK: Highest weighted goal
        if (availableGoals.length > 0 && dayMinutes < dayMaxMinutes) {
            const primary = availableGoals[0]
            const load = primary.cognitiveLoadScore

            // Smart load management: Don't stack 2 HEAVY goals on same day
            const alreadyHasHeavy = dayBlocks.some(b => b.cognitiveLoad >= 7)
            if (alreadyHasHeavy && primary.cognitiveLoadScore >= 7) {
                // Skip this heavy goal, try a lighter one instead
                availableGoals = availableGoals.filter(g => g.cognitiveLoadScore < 7)
                if (availableGoals.length === 0) {
                    // No lighter goals available, skip this day
                    previousDayLoad = dayLoad
                    continue
                }
            }

            const finalPrimary = availableGoals[0]
            const finalLoad = finalPrimary.cognitiveLoadScore

            // Check if adding this would overload the day
            if (dayLoad + finalLoad <= dayMaxLoad) {
                const reasoning = generateBlockReasoning(primary, dayOfWeek, scheduledGoals, 'primary')
                dayBlocks.push({
                    goal: primary.goal,
                    blockType: 'PRIMARY',
                    plannedMinutes: primary.goal.estimatedMinutes || 60,
                    cognitiveLoad: load,
                    order: order++,
                    reasoning
                })
                dayMinutes += primary.goal.estimatedMinutes || 60
                dayLoad += load
                scheduledGoals.set(primary.goal.id, (scheduledGoals.get(primary.goal.id) || 0) + 1)
            }
        }

        // SECONDARY BLOCKS: Fill remaining time with lighter tasks
        for (let i = 1; i < availableGoals.length && i < 5; i++) {
            const sg = availableGoals[i]
            const load = sg.cognitiveLoadScore

            if (dayMinutes + (sg.goal.estimatedMinutes || 30) > dayMaxMinutes) break
            if (dayLoad + load > dayMaxLoad) break

            const reasoning = generateBlockReasoning(sg, dayOfWeek, scheduledGoals, 'secondary')
            dayBlocks.push({
                goal: sg.goal,
                blockType: 'SECONDARY',
                plannedMinutes: sg.goal.estimatedMinutes || 30,
                cognitiveLoad: load,
                order: order++,
                reasoning
            })
            dayMinutes += sg.goal.estimatedMinutes || 30
            dayLoad += load
            scheduledGoals.set(sg.goal.id, (scheduledGoals.get(sg.goal.id) || 0) + 1)
        }

        // Determine cognitive load label
        let loadLabel: 'light' | 'moderate' | 'heavy' = 'light'
        if (dayLoad >= 15) loadLabel = 'heavy'
        else if (dayLoad >= 8) loadLabel = 'moderate'

        days.push({
            dayOfWeek,
            date,
            blocks: dayBlocks,
            totalMinutes: dayMinutes,
            cognitiveLoadSum: dayLoad,
            cognitiveLoadLabel: loadLabel,
            isRecoveryDay: false,
            primaryFocus: dayBlocks[0] ? availableGoals[0] : null
        })

        dayLoads[dayOfWeek] = dayLoad
        previousDayLoad = dayLoad
    }

    // 5. Calculate metrics
    let metrics = calculateWeekMetrics(days, adjustments, burnoutRisk)

    // 5.5. Buffer & Margin Scrap recovery block injection for high-stress days
    if (burnoutRisk === 'high' || metrics.completionRatePrediction < 0.70) {
        const bufferGoalObj = goals.find(g => g.name === 'Buffer & Margin Scrap')
        if (bufferGoalObj) {
            // Find active non-rest day with the highest cognitive load
            let targetDay: AdaptiveDay | null = null
            let maxLoad = -1

            for (const day of days) {
                const isRest = restDays.includes(day.dayOfWeek)
                if (!isRest && day.cognitiveLoadSum > maxLoad) {
                    maxLoad = day.cognitiveLoadSum
                    targetDay = day
                }
            }

            if (targetDay) {
                const alreadyHasBuffer = targetDay.blocks.some(b => b.goal.name === 'Buffer & Margin Scrap')
                if (!alreadyHasBuffer) {
                    targetDay.blocks.push({
                        goal: bufferGoalObj,
                        blockType: 'RECOVERY',
                        plannedMinutes: 30,
                        cognitiveLoad: 0,
                        order: targetDay.blocks.length,
                        reasoning: 'AI Margin Buffer: 30-min recovery window to catch up and handle cognitive fatigue.'
                    })
                    targetDay.totalMinutes += 30
                    // Note: cognitiveLoadSum remains same as recovery load is 0
                    
                    if (!adjustments.some(a => a.type === 'catch_up' && a.reason.includes('Buffer & Margin Scrap'))) {
                        adjustments.push({
                            type: 'catch_up',
                            reason: `Injected 30-min Buffer & Margin Scrap recovery block on ${targetDay.dayOfWeek} (highest load day) to prevent burnout.`,
                            affectedGoals: [bufferGoalObj.name]
                        })
                    }

                    // Re-calculate metrics with updated day structure and adjustments
                    metrics = calculateWeekMetrics(days, adjustments, burnoutRisk)
                }
            }
        }
    }

    // 6. Generate explanation
    const explanation = generateExplanation(days, metrics, adjustments, burnoutRisk)

    return {
        weekStart,
        weekNumber,
        year,
        days,
        metrics,
        adjustments,
        explanation
    }
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function getMonday(date: Date): Date {
    const d = new Date(date)
    const day = d.getDay()
    const diff = d.getDate() - day + (day === 0 ? -6 : 1)
    d.setDate(diff)
    d.setHours(0, 0, 0, 0)
    return d
}

function getWeekNumber(date: Date): number {
    const d = new Date(date)
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() + 4 - (d.getDay() || 7))
    const yearStart = new Date(d.getFullYear(), 0, 1)
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)
}

function getDateForDay(weekStart: Date, dayOfWeek: string): Date {
    const dayIndex = DAYS_OF_WEEK.indexOf(dayOfWeek)
    const date = new Date(weekStart)
    date.setDate(date.getDate() + dayIndex)
    return date
}

function getMaxScheduledTimes(
    goalType: 'CORE' | 'SATELLITE',
    totalGoals: number,
    intensity: 'light' | 'normal' | 'intense'
): number {
    // CORE goals get more slots per week, satellites get fewer
    if (goalType === 'CORE') {
        return intensity === 'light' ? 2 : intensity === 'normal' ? 3 : 4
    }

    // Satellite: normal = 2, intense = 3, light = 1
    return intensity === 'light' ? 1 : intensity === 'normal' ? 2 : 3
}

function shouldBeRecoveryDay(
    dayOfWeek: string,
    previousDayLoad: number,
    allDayLoads: Record<string, number>
): boolean {
    // After heavy days, suggest recovery
    if (previousDayLoad >= 15) return true

    // Check recent trend
    const dayIndex = DAYS_OF_WEEK.indexOf(dayOfWeek)
    if (dayIndex > 1) {
        const prevDay = DAYS_OF_WEEK[dayIndex - 1]
        const prevLoad = allDayLoads[prevDay] || 0
        if (prevLoad >= 20) return true
    }

    return false
}

function generateBlockReasoning(
    scoredGoal: ScoredGoal,
    dayOfWeek: string,
    scheduledGoals: Map<string, number>,
    blockType: 'primary' | 'secondary'
): string {
    const timesScheduled = scheduledGoals.get(scoredGoal.goal.id) || 0
    const reasons: string[] = []

    if (timesScheduled === 0) {
        reasons.push('first session this week')
    } else {
        reasons.push(`session ${timesScheduled + 1} this week`)
    }

    if (scoredGoal.stagnationRiskScore > 60) {
        reasons.push('preventing stagnation')
    }

    if (scoredGoal.priorityScore > 70) {
        reasons.push('high priority due to deadline')
    }

    if (scoredGoal.goal.preferredDays?.includes(dayOfWeek)) {
        reasons.push('matches preferred day')
    }

    return reasons.join(', ')
}

function calculateWeekMetrics(
    days: AdaptiveDay[],
    adjustments: PlanAdjustment[],
    burnoutRisk: 'low' | 'medium' | 'high'
): WeekMetrics {
    const totalPlannedMinutes = days.reduce((sum, d) => sum + d.totalMinutes, 0)
    const totalCognitiveLoad = days.reduce((sum, d) => sum + d.cognitiveLoadSum, 0)

    const heavyDays = days.filter(d => d.cognitiveLoadLabel === 'heavy').length
    const lightDays = days.filter(d => d.cognitiveLoadLabel === 'light' || d.isRecoveryDay).length

    const coreGoalDays = days.reduce((sum, d) =>
        sum + d.blocks.filter(b => b.goal.type === 'CORE').length, 0
    )
    const satelliteGoalDays = days.reduce((sum, d) =>
        sum + d.blocks.filter(b => b.goal.type === 'SATELLITE').length, 0
    )

    // Predict completion based on load distribution
    let completionPrediction = 0.85 // Base
    if (heavyDays > 3) completionPrediction -= 0.15
    if (lightDays < 2) completionPrediction -= 0.1
    if (burnoutRisk === 'high') completionPrediction -= 0.2
    if (burnoutRisk === 'low' && heavyDays <= 2) completionPrediction += 0.1

    const burnoutScore =
        (burnoutRisk === 'high' ? 80 : burnoutRisk === 'medium' ? 50 : 20) +
        (heavyDays > 3 ? 15 : 0) +
        (lightDays < 2 ? 10 : 0)

    return {
        totalPlannedMinutes,
        totalCognitiveLoad,
        heavyDays,
        lightDays,
        coreGoalDays,
        satelliteGoalDays,
        completionRatePrediction: Math.max(0.3, Math.min(1, completionPrediction)),
        burnoutRiskScore: Math.min(100, burnoutScore)
    }
}

function generateExplanation(
    days: AdaptiveDay[],
    metrics: WeekMetrics,
    adjustments: PlanAdjustment[],
    burnoutRisk: 'low' | 'medium' | 'high'
): string {
    const lines: string[] = []

    // Opening
    lines.push(`📅 **Weekly Plan Generated**`)
    lines.push('')

    // Intensity note
    if (burnoutRisk === 'high') {
        lines.push('⚠️ **Reduced Intensity Mode**: Previous week showed signs of burnout.')
        lines.push('   Generating lighter schedule to aid recovery.')
    } else if (burnoutRisk === 'medium') {
        lines.push('⚡ **Moderate Intensity**: Balancing productivity with recovery.')
    } else {
        lines.push('🎯 **Full Intensity Mode**: Ready for productive week!')
    }

    lines.push('')

    // Load distribution
    lines.push(`📊 **Cognitive Load Distribution**:`)
    lines.push(`   • Heavy days: ${metrics.heavyDays}`)
    lines.push(`   • Light/recovery days: ${metrics.lightDays}`)
    lines.push(`   • Predicted completion rate: ${Math.round(metrics.completionRatePrediction * 100)}%`)

    lines.push('')

    // Adjustments made
    if (adjustments.length > 0) {
        lines.push('🔧 **Adjustments Made**:')
        for (const adj of adjustments) {
            lines.push(`   • ${adj.type.replace('_', ' ')}: ${adj.reason}`)
        }
        lines.push('')
    }

    // Key insight
    if (metrics.heavyDays > 3) {
        lines.push('💡 **Note**: Several heavy days scheduled. Consider taking breaks between them.')
    }

    if (metrics.lightDays >= 3) {
        lines.push('💡 **Note**: Plenty of recovery time built in for sustainable learning.')
    }

    return lines.join('\n')
}

// ============================================================================
// DEFAULT PERFORMANCE CONTEXT
// ============================================================================

export function createDefaultPerformanceContext(): PerformanceContext {
    return {
        lastWeekCompletionRate: 0.75,
        lastWeekBlocks: [],
        missedDays: [],
        averageCompletionLast4Weeks: 0.75,
        burnoutRisk: 'low',
        energyLevel: 'normal',
        weekdayCompletionRates: {}
    }
}

// ============================================================================
// LEGACY API COMPATIBILITY
// ============================================================================

/**
 * Convert AdaptiveWeekPlan to legacy format for compatibility
 */
export function toLegacyFormat(adaptivePlan: AdaptiveWeekPlan) {
    return {
        weekStart: adaptivePlan.weekStart,
        weekNumber: adaptivePlan.weekNumber,
        year: adaptivePlan.year,
        days: adaptivePlan.days.map(day => ({
            dayOfWeek: day.dayOfWeek,
            date: day.date,
            blocks: day.blocks.map(block => ({
                goalName: block.goal.name,
                goalId: block.goal.id,
                blockType: block.blockType,
                plannedMinutes: block.plannedMinutes,
                order: block.order
            })),
            isRecoveryDay: day.isRecoveryDay,
            totalMinutes: day.totalMinutes
        })),
        isMinimumViable: adaptivePlan.adjustments.some(a => a.type === 'minimum_viable'),
        plannedHours: adaptivePlan.metrics.totalPlannedMinutes / 60,
        recoveryAnalysis: {
            needsRecovery: adaptivePlan.metrics.burnoutRiskScore > 50,
            reason: adaptivePlan.explanation,
            suggestedAction: adaptivePlan.metrics.burnoutRiskScore > 70 ? 'full_rest' : 'normal',
            heavyDayCount: adaptivePlan.metrics.heavyDays,
            completionRate: adaptivePlan.metrics.completionRatePrediction
        }
    }
}
