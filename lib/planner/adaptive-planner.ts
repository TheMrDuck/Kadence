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
    weekdayCompletionRates?: Record<string, number | null> // Dynamic load calibration rates (null = no history)
    peakHours?: number[]                // Hours (0-23) when user is most productive
    lowHours?: number[]                 // Hours (0-23) when user is least productive
    afternoonCompletionRate?: number    // 0-1, completion rate for afternoon blocks (12pm+)
    moodCompletionCorrelation?: {       // Mood + completion correlation
        goodMoodCompletionRate: number  // 0-1, completion rate when mood >= 4
        badMoodCompletionRate: number   // 0-1, completion rate when mood <= 2
        moodSwingDays: number           // Days with 2+ mood changes
    }
    goalAverageMinutes?: Record<string, number> // goalId → rolling avg of last 10 actual session minutes
    recentSessions?: { durationMinutes: number; startTime: Date; hasBlock: boolean }[] // Last 14 days of focus sessions for daily capacity
    sessionStats?: Record<string, { planned: number; unplanned: number }> // goalId → planned vs unplanned session counts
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
    energyMultiplier?: number // 1.0=lecture, 1.3=lab, 0.7=seminar, 0.8=meeting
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
    lowEnergySlot?: boolean        // True if this block should be placed during low-energy hours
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
    structuredExplanation: PlanExplanation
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

/** Structured plan explanation for transparency */
export interface PlanExplanation {
    summary: string
    timeBudget: {
        intensity: string
        dailyHours: number
        weeklyHours: number
        description: string
    }
    scheduleAwareness: {
        hasClasses: boolean
        classDays: string[]
        timeReduced: number
        description: string
    }
    taskPriorities: {
        topGoal: string
        reason: string
        examBoosts: { goal: string; daysUntil: number; boost: number }[]
    }
    cognitiveBalance: {
        heavyDays: number
        lightDays: number
        recoveryDays: string[]
        description: string
    }
    adjustments: string[]
    energyShift?: string
    midWeekAdjustment?: {
        isMidWeek: boolean
        generatedDay: string
        pastDays: string[]
        remainingDays: string[]
        remainingDaysCount: number
        scaledTargetNotice: string
    }
}

// ============================================================================
// CONSTANTS
// ============================================================================

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

/**
 * Cognitive load defined as ACTUAL TIME COST per task type.
 * Based on focus research: ~4h deep work/day max, diminishing returns after 90min blocks.
 *
 * Each task type = study time + mandatory recovery before the next task.
 * This is what actually limits how many tasks fit in a day.
 */
const TASK_COST = {
    'LIGHT':  { studyMinutes: 25,  recoveryMinutes: 5  },  // Quick review, organizing, light reading
    'MEDIUM': { studyMinutes: 50,  recoveryMinutes: 10 },  // Problem sets, writing, focused reading
    'HEAVY':  { studyMinutes: 80,  recoveryMinutes: 20 },  // New concepts, coding, deep analysis
} as const

/** Total time cost (study + recovery) for scheduling decisions */
function totalCost(load: 'LIGHT' | 'MEDIUM' | 'HEAVY'): number {
    const t = TASK_COST[load]
    return t.studyMinutes + t.recoveryMinutes
}

/** Study-only time (what actually gets计入 productive minutes) */
function studyTime(load: 'LIGHT' | 'MEDIUM' | 'HEAVY', averageMinutes?: number): number {
    // If we have historical data for this goal, use the user's actual pace
    if (averageMinutes && averageMinutes > 0) {
        // Clamp to reasonable bounds: at least 15min, at most 120min
        return Math.max(15, Math.min(120, Math.round(averageMinutes)))
    }
    // Fall back to cognitive load default
    return TASK_COST[load].studyMinutes
}

/**
 * Compute daily capacity from recent focus sessions.
 * Groups sessions by day, averages total minutes per day over last 14 days.
 * Falls back to DAILY_CAPACITY_MINUTES if no data.
 */
function computeDailyCapacityFromSessions(
    sessions: { durationMinutes: number; startTime: Date }[],
    intensity: 'light' | 'normal' | 'intense'
): number {
    if (!sessions || sessions.length === 0) {
        return DAILY_CAPACITY_MINUTES[intensity]
    }

    // Group sessions by day (YYYY-MM-DD)
    const byDay = new Map<string, number>()
    for (const s of sessions) {
        const dayKey = s.startTime.toISOString().split('T')[0]
        byDay.set(dayKey, (byDay.get(dayKey) || 0) + s.durationMinutes)
    }

    // Average daily total over the days we have data for
    const dailyTotals = Array.from(byDay.values())
    if (dailyTotals.length === 0) return DAILY_CAPACITY_MINUTES[intensity]

    const avgDaily = dailyTotals.reduce((a, b) => a + b, 0) / dailyTotals.length

    // Use 80th percentile (not max, not mean) to avoid outliers
    dailyTotals.sort((a, b) => a - b)
    const p80Index = Math.floor(dailyTotals.length * 0.8)
    const p80Daily = dailyTotals[p80Index]

    // Blend: 60% percentile, 40% average — stays close to actual but smooths spikes
    const blended = p80Daily * 0.6 + avgDaily * 0.4

    // Clamp to sane bounds
    return Math.max(60, Math.min(480, Math.round(blended)))
}

/**
 * Daily capacity in study minutes, by intensity level.
 * Based on research: average person can do 2-6h of focused study per day.
 * These are TOTAL STUDY MINUTES (recovery time is added on top).
 */
const DAILY_CAPACITY_MINUTES = {
    light: 120,    // 2 hours — gentle pace, good for recovery days
    normal: 240,   // 4 hours — sustainable for most people
    intense: 360,  // 6 hours — aggressive, only with high energy
} as const

/** Class attendance costs ~40 min of mental energy per hour (passive but draining) */
const CLASS_ENERGY_COST_PER_HOUR = 40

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
    const momentumScore = calculateMomentumScore(goal, performance)
    const stagnationRiskScore = calculateStagnationScore(goal, performance)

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
 * Now based on actual time cost, adjusted by user performance.
 * HEAVY = 8 (80min study), MEDIUM = 5 (50min), LIGHT = 2 (25min)
 * The score represents relative mental demand for balancing purposes.
 */
function calculateCognitiveLoadScore(
    goal: Goal,
    performance: PerformanceContext
): number {
    const baseLoad = goal.cognitiveLoad === 'HEAVY' ? 8 : goal.cognitiveLoad === 'MEDIUM' ? 5 : 2

    // If user is struggling (low completion), reduce effective load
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
 * Based on session completion ratio - higher = more momentum
 * Unplanned sessions count at 50% weight
 */
function calculateMomentumScore(goal: Goal, performance: PerformanceContext): number {
    const completed = goal.totalSessionsCompleted || 0
    const scheduled = goal.totalSessionsScheduled || 0

    // Compute effective sessions (planned = 1.0, unplanned = 0.5)
    let effectiveCompleted = completed
    const stats = performance.sessionStats?.[goal.id]
    if (stats) {
        effectiveCompleted = stats.planned + stats.unplanned * 0.5
    }

    // Never started
    if (effectiveCompleted === 0) return 30

    // No scheduled sessions yet — use raw completion count
    if (scheduled === 0) {
        if (effectiveCompleted >= 10) return 90
        if (effectiveCompleted >= 5) return 70
        if (effectiveCompleted >= 2) return 50
        return 40
    }

    // Good momentum: completing most sessions
    const ratio = effectiveCompleted / scheduled
    if (ratio >= 0.8) return 90
    if (ratio >= 0.6) return 70
    if (ratio >= 0.4) return 50
    return 30
}

/**
 * Stagnation Risk Score (0-100)
 * Higher = more risk of giving up
 * Unplanned sessions count at 50% weight
 */
function calculateStagnationScore(goal: Goal, performance: PerformanceContext): number {
    const completed = goal.totalSessionsCompleted || 0
    const scheduled = goal.totalSessionsScheduled || 0

    // Compute effective sessions (planned = 1.0, unplanned = 0.5)
    let effectiveCompleted = completed
    const stats = performance.sessionStats?.[goal.id]
    if (stats) {
        effectiveCompleted = stats.planned + stats.unplanned * 0.5
    }

    // Never started = high risk
    if (effectiveCompleted === 0) return 80

    // Low completion ratio = high risk
    if (scheduled > 0) {
        const ratio = effectiveCompleted / scheduled
        if (ratio < 0.3) return 70
        if (ratio < 0.5) return 50
        return 20
    }

    // Few sessions completed without a schedule
    if (effectiveCompleted <= 2) return 60
    return 20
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
        const g = b.goal
        return sum + (g ? (g.cognitiveLoad === 'HEAVY' ? 8 : g.cognitiveLoad === 'MEDIUM' ? 5 : 2) : 5)
    }, 0)

    // If yesterday was heavy, prefer light today
    const goalLoad = goal.cognitiveLoad === 'HEAVY' ? 8 : goal.cognitiveLoad === 'MEDIUM' ? 5 : 2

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
 * Returns study minutes consumed, energy cost, and available time windows per day
 */
function computeScheduleLoad(scheduleItems: ScheduleItemInput[]): Record<string, { studyMinutes: number; energyCost: number; availableWindows: { start: number; end: number }[] }> {
    const loadByDay: Record<string, { studyMinutes: number; energyCost: number; availableWindows: { start: number; end: number }[] }> = {}

    // Default available hours: 8am-22pm (14 hours)
    const DAY_START_HOUR = 8
    const DAY_END_HOUR = 22

    for (const item of scheduleItems) {
        if (!loadByDay[item.dayOfWeek]) {
            loadByDay[item.dayOfWeek] = { studyMinutes: 0, energyCost: 0, availableWindows: [] }
        }

        // Parse start/end times to calculate duration
        const [startH, startM] = item.startTime.split(':').map(Number)
        const [endH, endM] = item.endTime.split(':').map(Number)
        const durationMinutes = (endH * 60 + endM) - (startH * 60 + startM)

        if (durationMinutes > 0) {
            loadByDay[item.dayOfWeek].studyMinutes += durationMinutes
            // Energy cost varies by activity type
            const multiplier = item.energyMultiplier || 1.0
            loadByDay[item.dayOfWeek].energyCost += Math.round((durationMinutes / 60) * CLASS_ENERGY_COST_PER_HOUR * multiplier)
        }
    }

    // Compute available windows for each day with schedule items
    for (const dayOfWeek of Object.keys(loadByDay)) {
        const dayItems = scheduleItems
            .filter(s => s.dayOfWeek === dayOfWeek)
            .map(s => {
                const [sh, sm] = s.startTime.split(':').map(Number)
                const [eh, em] = s.endTime.split(':').map(Number)
                return { start: sh * 60 + sm, end: eh * 60 + em }
            })
            .sort((a, b) => a.start - b.start)

        const windows: { start: number; end: number }[] = []
        let cursor = DAY_START_HOUR * 60

        for (const item of dayItems) {
            if (cursor < item.start) {
                windows.push({ start: cursor, end: item.start })
            }
            cursor = Math.max(cursor, item.end)
        }

        if (cursor < DAY_END_HOUR * 60) {
            windows.push({ start: cursor, end: DAY_END_HOUR * 60 })
        }

        loadByDay[dayOfWeek].availableWindows = windows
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

    // Factor 5: Mood-completion correlation
    if (performance.moodCompletionCorrelation) {
        const { goodMoodCompletionRate, badMoodCompletionRate, moodSwingDays } = performance.moodCompletionCorrelation

        // Bad mood + low completion = recovery signal
        if (badMoodCompletionRate < 0.4 && goodMoodCompletionRate > 0.6) {
            burnoutRisk = burnoutRisk === 'high' ? 'high' : 'medium'
            adjustments.push({
                type: 'reduced_intensity',
                reason: `Mood-completion correlation: Low completion (${Math.round(badMoodCompletionRate * 100)}%) during bad mood days — reducing intensity.`,
                affectedGoals: []
            })
        }

        // Good mood + high completion = flow signal (can push harder)
        if (goodMoodCompletionRate > 0.85 && badMoodCompletionRate < 0.3) {
            adjustments.push({
                type: 'increased_challenge',
                reason: `Mood-completion correlation: High completion (${Math.round(goodMoodCompletionRate * 100)}%) during good mood — can handle more.`,
                affectedGoals: []
            })
        }

        // Mood swings = instability signal
        if (moodSwingDays >= 3) {
            adjustments.push({
                type: 'reduced_intensity',
                reason: `Mood trajectory: ${moodSwingDays} days with mood swings — lighter load for stability.`,
                affectedGoals: []
            })
        }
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
        activeDays?: string[]
        scheduleItems?: ScheduleItemInput[]
        exams?: ExamInput[]
        weekStart?: Date
        referenceDate?: Date
    }
): AdaptiveWeekPlan {
    const now = userPreferences.referenceDate ? new Date(userPreferences.referenceDate) : new Date()
    const weekStart = userPreferences.weekStart ? getMonday(new Date(userPreferences.weekStart)) : getMonday(now)
    weekStart.setHours(0, 0, 0, 0)
    const weekNumber = getWeekNumber(weekStart)
    const year = weekStart.getFullYear()

    // Determine today at midnight for temporal boundary check
    const today = new Date(now)
    today.setHours(0, 0, 0, 0)

    // Identify past days vs remaining days within this scheduled week
    const pastDays: string[] = []
    const remainingDays: string[] = []

    for (const d of DAYS_OF_WEEK) {
        const dDate = getDateForDay(weekStart, d)
        dDate.setHours(0, 0, 0, 0)
        if (dDate.getTime() < today.getTime()) {
            pastDays.push(d)
        } else {
            remainingDays.push(d)
        }
    }

    const isMidWeek = pastDays.length > 0 && remainingDays.length > 0
    const dayOfWeekIndex = now.getDay() === 0 ? 6 : now.getDay() - 1
    const generatedDay = DAYS_OF_WEEK[dayOfWeekIndex]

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

    // Use actual session data for daily capacity if available, else fallback to defaults
    const dailyStudyMinutes = performance.recentSessions && performance.recentSessions.length > 0
        ? computeDailyCapacityFromSessions(performance.recentSessions, intensity)
        : DAILY_CAPACITY_MINUTES[intensity]

    // Energy-aware adjustment: boost budget on peak hours days, reduce on low hours days
    const hasPeakHours = performance.peakHours && performance.peakHours.length > 0
    const hasLowHours = performance.lowHours && performance.lowHours.length > 0

    // If user has strong energy patterns, adjust the daily budget
    // Peak hours mean they can handle slightly more cognitive load
    const energyBoost = hasPeakHours ? 1.1 : 1.0  // 10% boost if we know their peak times
    const adjustedDailyStudyMinutes = Math.round(dailyStudyMinutes * energyBoost)

    // If afternoon completion is low, flag secondary blocks for low-energy slots
    const lowAfternoonCompletion = performance.afternoonCompletionRate != null && performance.afternoonCompletionRate < 0.5
    if (lowAfternoonCompletion) {
        adjustments.push({
            type: 'reduced_intensity',
            reason: `Afternoon completion rate is ${Math.round((performance.afternoonCompletionRate || 0) * 100)}% — routing secondary tasks to low-energy windows.`,
            affectedGoals: []
        })
    }

    // 4. Pre-compute schedule load per day from classes
    const scheduleItems = userPreferences.scheduleItems || []
    const scheduleLoadByDay = computeScheduleLoad(scheduleItems)

    // 5. Generate daily plans
    const days: AdaptiveDay[] = []
    const restDays = userPreferences.restDays || ['Sunday']
    const activeDays = userPreferences.activeDays || []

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
    const staticStudyByDay = new Map<string, number>()
    const staticTimeByDay = new Map<string, number>()
    DAYS_OF_WEEK.forEach(d => {
        staticBlocksByDay.set(d, [])
        staticStudyByDay.set(d, 0)
        staticTimeByDay.set(d, 0)
    })

    for (const sg of staticGoals) {
        const preferred = sg.goal.preferredDays && sg.goal.preferredDays.length > 0
            ? sg.goal.preferredDays
            : ['Monday', 'Wednesday', 'Friday'] // Fallback if no preferred days set

        for (const day of preferred) {
            if (restDays.includes(day)) continue // Don't schedule on rest days
            if (isMidWeek && pastDays.includes(day)) continue // Don't schedule on days that have already passed
            const existingBlocks = staticBlocksByDay.get(day) || []
            // Don't add the same goal twice on the same day
            if (existingBlocks.some(b => b.goal.id === sg.goal.id)) continue

            const currentStudy = staticStudyByDay.get(day) || 0
            const currentTotal = staticTimeByDay.get(day) || 0
            const goalType = sg.goal.cognitiveLoad as 'LIGHT' | 'MEDIUM' | 'HEAVY'
            const avgMinutes = performance.goalAverageMinutes?.[sg.goal.id]
            const goalStudyTime = studyTime(goalType, avgMinutes)
            const goalTotalTime = totalCost(goalType)

            // Dynamic capacity calibration based on historical weekday completion rates
            const dayRate = performance.weekdayCompletionRates?.[day]
            const isFailingDay = dayRate != null && dayRate < 0.45
            const dayBudget = isFailingDay ? Math.round(dailyStudyMinutes * 0.65) : dailyStudyMinutes

            // Only add if it fits in the daily study budget
            if (currentStudy + goalStudyTime <= dayBudget) {
                existingBlocks.push({
                    goal: sg.goal,
                    blockType: existingBlocks.length === 0 ? 'PRIMARY' : 'SECONDARY',
                    plannedMinutes: goalStudyTime,
                    cognitiveLoad: sg.cognitiveLoadScore,
                    order: existingBlocks.length,
                    reasoning: `static goal, fixed to ${day}`
                })
                staticBlocksByDay.set(day, existingBlocks)
                staticStudyByDay.set(day, currentStudy + goalStudyTime)
                staticTimeByDay.set(day, currentTotal + goalTotalTime)
                scheduledGoals.set(sg.goal.id, (scheduledGoals.get(sg.goal.id) || 0) + 1)
            }
        }
    }

    // Get previous day load for balancing
    let previousDayLoad = 0
    let previousDayWasRecovery = false

    // Count non-rest active days (accounting for mid-week passed days)
    const activeRemainingDays = DAYS_OF_WEEK.filter(d => !restDays.includes(d) && (!isMidWeek || !pastDays.includes(d)))
    const minActiveDays = Math.min(2, activeRemainingDays.length)
    let recoveryConvertedCount = 0

    for (const dayOfWeek of DAYS_OF_WEEK) {
        const isRestDay = restDays.includes(dayOfWeek)
        const isPastDay = isMidWeek && pastDays.includes(dayOfWeek)
        const date = getDateForDay(weekStart, dayOfWeek)

        if (isPastDay) {
            // Days that already passed are left empty (0 tasks)
            days.push({
                dayOfWeek,
                date,
                blocks: [],
                totalMinutes: 0,
                cognitiveLoadSum: 0,
                cognitiveLoadLabel: 'light',
                isRecoveryDay: false,
                primaryFocus: null
            })
            dayLoads[dayOfWeek] = 0
            previousDayLoad = 0
            previousDayWasRecovery = false
            continue
        }

        // Dynamic capacity calibration based on historical weekday completion rates
        const weekdayRate = performance.weekdayCompletionRates?.[dayOfWeek]
        const isFailingWeekday = weekdayRate != null && weekdayRate < 0.45
        let dayStudyBudget = isFailingWeekday ? Math.round(adjustedDailyStudyMinutes * 0.65) : adjustedDailyStudyMinutes

        // Subtract class energy cost from available study budget
        const daySchedule = scheduleLoadByDay[dayOfWeek]
        if (daySchedule && daySchedule.energyCost > 0) {
            dayStudyBudget = Math.max(30, dayStudyBudget - daySchedule.energyCost)

            if (!adjustments.some(a => a.type === 'reduced_intensity' && a.reason.includes(dayOfWeek) && a.reason.includes('classes'))) {
                const classHours = Math.round(daySchedule.studyMinutes / 60)
                adjustments.push({
                    type: 'reduced_intensity',
                    reason: `${dayOfWeek} has ${classHours}h of classes — reducing study budget by ${daySchedule.energyCost}min (energy cost).`,
                    affectedGoals: []
                })
            }
        } else if (activeDays.includes(dayOfWeek)) {
            // Active day without explicit schedule items — still busier than usual
            const activeDayReduction = 30
            dayStudyBudget = Math.max(30, dayStudyBudget - activeDayReduction)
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
        let isRecoveryDay = shouldBeRecoveryDay(dayOfWeek, previousDayLoad, dayLoads, previousDayWasRecovery)

        // Enforce minimum active days: skip recovery if it would leave < minActiveDays
        if (isRecoveryDay && !isRestDay) {
            const activeDaysSoFar = activeRemainingDays.filter(d => {
                const idx = DAYS_OF_WEEK.indexOf(d)
                const idxCurrent = DAYS_OF_WEEK.indexOf(dayOfWeek)
                return idx < idxCurrent
            }).length - recoveryConvertedCount
            const remainingNonRest = activeRemainingDays.filter(d => DAYS_OF_WEEK.indexOf(d) > DAYS_OF_WEEK.indexOf(dayOfWeek)).length

            if (activeDaysSoFar + remainingNonRest <= minActiveDays) {
                isRecoveryDay = false // Skip recovery to preserve minimum active days
            }
        }

        if (isRestDay || isRecoveryDay) {
            if (isRecoveryDay) recoveryConvertedCount++
            // Even on recovery/rest days, preserve pre-placed STATIC goals
            const preplacedStatic = staticBlocksByDay.get(dayOfWeek) || []
            const staticStudy = staticStudyByDay.get(dayOfWeek) || 0
            const staticTotal = staticTimeByDay.get(dayOfWeek) || 0

            days.push({
                dayOfWeek,
                date,
                blocks: isRestDay ? [] : [...preplacedStatic], // Rest days (Sunday) = empty, recovery days keep static
                totalMinutes: isRestDay ? 0 : staticStudy,
                cognitiveLoadSum: isRestDay ? 0 : staticTotal,
                cognitiveLoadLabel: 'light',
                isRecoveryDay: true,
                primaryFocus: null
            })
            dayLoads[dayOfWeek] = isRestDay ? 0 : staticTotal
            previousDayLoad = isRestDay ? 0 : staticTotal
            previousDayWasRecovery = true
            continue
        }

        // Start with any static blocks pre-placed on this day
        const preplacedBlocks = staticBlocksByDay.get(dayOfWeek) || []
        const dayBlocks: AdaptiveBlock[] = [...preplacedBlocks]
        let dayStudyUsed = staticStudyByDay.get(dayOfWeek) || 0
        let dayTimeUsed = staticTimeByDay.get(dayOfWeek) || 0
        let order = preplacedBlocks.length

        // Log available windows for this day
        const dayWindows = scheduleLoadByDay[dayOfWeek]?.availableWindows || []
        if (dayWindows.length > 0) {
            const windowDesc = dayWindows.map(w => {
                const startH = Math.floor(w.start / 60)
                const startM = w.start % 60
                const endH = Math.floor(w.end / 60)
                const endM = w.end % 60
                return `${String(startH).padStart(2, '0')}:${String(startM).padStart(2, '0')}-${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`
            }).join(', ')
            console.debug(`[Planner] ${dayOfWeek} available windows: ${windowDesc} (${dayStudyBudget}min budget)`)
        }

        // Get available DYNAMIC goals for this day (static goals already placed above)
        let availableGoals = dynamicGoals.filter(sg => {
            const timesScheduled = scheduledGoals.get(sg.goal.id) || 0
            const prefersDay = sg.goal.preferredDays?.includes(dayOfWeek) ?? true
            const maxTimes = getMaxScheduledTimes(sg.goal.type, dynamicGoals.length, intensity, activeRemainingDays.length)

            // If goal has no preferred days available (all are rest days), allow full scheduling on any day
            const hasAnyPreferredAvailable = sg.goal.preferredDays?.some(d => !restDays.includes(d)) ?? false
            if (!hasAnyPreferredAvailable && sg.goal.preferredDays && sg.goal.preferredDays.length > 0) {
                return timesScheduled < maxTimes
            }

            return timesScheduled < maxTimes && (prefersDay || timesScheduled < maxTimes - 1)
        })

        // Sort by final weight (highest priority first)
        availableGoals.sort((a, b) => b.finalWeight - a.finalWeight)

        // PRIMARY BLOCK: Highest weighted goal
        if (availableGoals.length > 0 && dayStudyUsed < dayStudyBudget) {
            const primary = availableGoals[0]
            const primaryType = primary.goal.cognitiveLoad as 'LIGHT' | 'MEDIUM' | 'HEAVY'
            const primaryAvg = performance.goalAverageMinutes?.[primary.goal.id]
            const primaryStudy = studyTime(primaryType, primaryAvg)
            const primaryTotal = totalCost(primaryType)

            // Smart load management: Don't stack 2 HEAVY goals on same day
            const alreadyHasHeavy = dayBlocks.some(b => b.cognitiveLoad >= 7)
            if (alreadyHasHeavy && primary.cognitiveLoadScore >= 7) {
                // Skip this heavy goal, try a lighter one instead
                availableGoals = availableGoals.filter(g => g.cognitiveLoadScore < 7)
                if (availableGoals.length === 0) {
                    // No lighter goals available, skip this day
                    previousDayLoad = dayTimeUsed
                    previousDayWasRecovery = false
                    continue
                }
            }

            const finalPrimary = availableGoals[0]
            const finalType = finalPrimary.goal.cognitiveLoad as 'LIGHT' | 'MEDIUM' | 'HEAVY'
            const finalAvg = performance.goalAverageMinutes?.[finalPrimary.goal.id]
            const finalStudy = studyTime(finalType, finalAvg)
            const finalTotal = totalCost(finalType)

            // Check if adding this would exceed the daily study budget
            if (dayStudyUsed + finalStudy <= dayStudyBudget) {
                const reasoning = generateBlockReasoning(primary, dayOfWeek, scheduledGoals, 'primary')
                dayBlocks.push({
                    goal: primary.goal,
                    blockType: 'PRIMARY',
                    plannedMinutes: finalStudy,
                    cognitiveLoad: primary.cognitiveLoadScore,
                    order: order++,
                    reasoning
                })
                dayStudyUsed += finalStudy
                dayTimeUsed += finalTotal
                scheduledGoals.set(primary.goal.id, (scheduledGoals.get(primary.goal.id) || 0) + 1)
            }
        }

        // SECONDARY BLOCKS: Fill remaining time with lighter tasks
        // Mark secondary/recovery blocks as low-energy suitable when lowHours are known
        const hasLowHours = performance.lowHours && performance.lowHours.length > 0
        const lowAfternoonCompletion = performance.afternoonCompletionRate != null && performance.afternoonCompletionRate < 0.5
        for (let i = 1; i < availableGoals.length && i < 5; i++) {
            const sg = availableGoals[i]
            const sgType = sg.goal.cognitiveLoad as 'LIGHT' | 'MEDIUM' | 'HEAVY'
            const sgAvg = performance.goalAverageMinutes?.[sg.goal.id]
            const sgStudy = studyTime(sgType, sgAvg)
            const sgTotal = totalCost(sgType)

            if (dayStudyUsed + sgStudy > dayStudyBudget) break

            const reasoning = generateBlockReasoning(sg, dayOfWeek, scheduledGoals, 'secondary')
            // Flag for low-energy slot if: user has known low hours, OR afternoon completion is poor
            const isLowEnergyCandidate = (hasLowHours && (sg.cognitiveLoadScore <= 3 || sg.goal.type === 'SATELLITE'))
                || lowAfternoonCompletion
            dayBlocks.push({
                goal: sg.goal,
                blockType: 'SECONDARY',
                plannedMinutes: sgStudy,
                cognitiveLoad: sg.cognitiveLoadScore,
                order: order++,
                reasoning,
                lowEnergySlot: isLowEnergyCandidate || undefined
            })
            dayStudyUsed += sgStudy
            dayTimeUsed += sgTotal
            scheduledGoals.set(sg.goal.id, (scheduledGoals.get(sg.goal.id) || 0) + 1)
        }

        // Determine cognitive load label based on study time used
        let loadLabel: 'light' | 'moderate' | 'heavy' = 'light'
        if (dayStudyUsed >= 200) loadLabel = 'heavy'
        else if (dayStudyUsed >= 100) loadLabel = 'moderate'

        days.push({
            dayOfWeek,
            date,
            blocks: dayBlocks,
            totalMinutes: dayStudyUsed,
            cognitiveLoadSum: dayTimeUsed,
            cognitiveLoadLabel: loadLabel,
            isRecoveryDay: false,
            primaryFocus: dayBlocks[0] ? availableGoals[0] : null
        })

        dayLoads[dayOfWeek] = dayTimeUsed
        previousDayLoad = dayTimeUsed
        previousDayWasRecovery = false
    }

    // 5. Calculate metrics
    let metrics = calculateWeekMetrics(days, adjustments, burnoutRisk)

    // 5.5. Buffer recovery block injection for high-stress days
    if (burnoutRisk === 'high' || metrics.completionRatePrediction < 0.70) {
        const bufferGoalObj = goals.find(g => g.isBuffer)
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
                const alreadyHasBuffer = targetDay.blocks.some(b => b.goal.isBuffer)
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
                    
                    if (!adjustments.some(a => a.type === 'catch_up' && a.reason.includes('Buffer'))) {
                        adjustments.push({
                            type: 'catch_up',
                            reason: `Injected 30-min Buffer recovery block on ${targetDay.dayOfWeek} (highest load day) to prevent burnout.`,
                            affectedGoals: [bufferGoalObj.name]
                        })
                    }

                    // Re-calculate metrics with updated day structure and adjustments
                    metrics = calculateWeekMetrics(days, adjustments, burnoutRisk)
                }
            }
        }
    }

    const midWeekInfo = {
        isMidWeek,
        generatedDay,
        pastDays,
        remainingDays,
    }

    if (isMidWeek) {
        const remainingCount = remainingDays.length
        const totalPlannedHours = Math.round((metrics.totalPlannedMinutes / 60) * 10) / 10
        const isHighCompletion = (performance.lastWeekCompletionRate ?? 0) >= 0.70 || performance.energyLevel === 'high'
        const completionPct = Math.round((performance.lastWeekCompletionRate ?? 0) * 100)

        let reason = `Mid-week schedule calibration: Generated on ${generatedDay}. Scheduled exclusively across ${remainingCount} remaining days (${remainingDays[0]} to ${remainingDays[remainingDays.length - 1]}). Past days (${pastDays.join(', ')}) have 0 tasks.`
        if (isHighCompletion) {
            reason += ` Your strong completion rate (${completionPct}%) is recognized; the reduced weekly target (${totalPlannedHours}h) is strictly due to the shortened remaining window, not reduced capacity or fatigue.`
        }

        adjustments.unshift({
            type: 'reduced_intensity',
            reason,
            affectedGoals: []
        })
    }

    // 6. Generate explanation
    const explanation = generateExplanation(days, metrics, adjustments, burnoutRisk)

    // 7. Generate structured explanation
    const structuredExplanation = generateStructuredExplanation(
        days, metrics, adjustments, burnoutRisk,
        userPreferences.timeAvailable,
        intensity,
        scheduleItems,
        scoredGoals,
        performance,
        midWeekInfo
    )

    return {
        weekStart,
        weekNumber,
        year,
        days,
        metrics,
        adjustments,
        explanation,
        structuredExplanation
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
    intensity: 'light' | 'normal' | 'intense',
    availableActiveDaysCount: number = 7
): number {
    // CORE goals get more slots per week, satellites get fewer
    // Based on: light=2h/day, normal=4h/day, intense=6h/day
    // With ~25-80min per task, this means:
    let base = 2
    if (goalType === 'CORE') {
        base = intensity === 'light' ? 2 : intensity === 'normal' ? 3 : 4
    } else {
        base = intensity === 'light' ? 1 : intensity === 'normal' ? 2 : 3
    }

    return Math.max(1, Math.min(base, availableActiveDaysCount))
}

function shouldBeRecoveryDay(
    dayOfWeek: string,
    previousDayLoad: number,
    allDayLoads: Record<string, number>,
    previousDayWasRecovery: boolean = false
): boolean {
    // After heavy days, suggest recovery — but require sustained heavy load
    const dayIndex = DAYS_OF_WEEK.indexOf(dayOfWeek)
    
    // Cooldown: can't have 2 recovery days in a row
    if (previousDayWasRecovery) return false

    // Require previous day to be very heavy (>= 15) for immediate recovery
    if (previousDayLoad >= 15) return true

    // OR require at least 2 of the last 3 days to be heavy (>= 12 each)
    let heavyDayCount = 0
    for (let i = 1; i <= 3; i++) {
        const checkIndex = dayIndex - i
        if (checkIndex >= 0) {
            const checkDay = DAYS_OF_WEEK[checkIndex]
            const checkLoad = allDayLoads[checkDay] || 0
            if (checkLoad >= 12) heavyDayCount++
        }
    }
    if (heavyDayCount >= 2) return true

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

    // Time-based thresholds: heavy = 200+ min study, light = <80 min or recovery
    const heavyDays = days.filter(d => d.totalMinutes >= 200).length
    const lightDays = days.filter(d => d.totalMinutes < 80 || d.isRecoveryDay).length

    const coreGoalDays = days.reduce((sum, d) =>
        sum + d.blocks.filter(b => b.goal.type === 'CORE').length, 0
    )
    const satelliteGoalDays = days.reduce((sum, d) =>
        sum + d.blocks.filter(b => b.goal.type === 'SATELLITE').length, 0
    )

    // Predict completion based on study time distribution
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

function generateStructuredExplanation(
    days: AdaptiveDay[],
    metrics: WeekMetrics,
    adjustments: PlanAdjustment[],
    burnoutRisk: 'low' | 'medium' | 'high',
    userTimeAvailable: 'light' | 'normal' | 'intense',
    finalIntensity: 'light' | 'normal' | 'intense',
    scheduleItems: ScheduleItemInput[],
    scoredGoals: ScoredGoal[],
    performance: PerformanceContext,
    midWeekInfo?: {
        isMidWeek: boolean
        generatedDay: string
        pastDays: string[]
        remainingDays: string[]
    }
): PlanExplanation {
    // Mid-week adjustment calculation
    let midWeekAdjustment: PlanExplanation['midWeekAdjustment'] = undefined
    if (midWeekInfo?.isMidWeek) {
        const remainingCount = midWeekInfo.remainingDays.length
        const totalPlannedHours = Math.round((metrics.totalPlannedMinutes / 60) * 10) / 10
        const isHighCompletion = (performance.lastWeekCompletionRate ?? 0) >= 0.70
        const completionPct = Math.round((performance.lastWeekCompletionRate ?? 0) * 100)

        let notice = `Plan generated on ${midWeekInfo.generatedDay}: Tasks are scheduled only across the ${remainingCount} remaining day${remainingCount !== 1 ? 's' : ''} (${midWeekInfo.remainingDays.join(', ')}). Past days (${midWeekInfo.pastDays.join(', ')}) have zero new tasks scheduled.`

        if (isHighCompletion) {
            notice += ` Target Clarification: Your completion rate was strong (${completionPct}%). The reduced weekly target (${totalPlannedHours}h) is solely due to the shortened remaining window (${remainingCount} days), NOT because of fatigue, burnout, or reduced capacity.`
        } else {
            notice += ` Target hours have been calibrated to ${totalPlannedHours}h to match the remaining days of the week.`
        }

        midWeekAdjustment = {
            isMidWeek: true,
            generatedDay: midWeekInfo.generatedDay,
            pastDays: midWeekInfo.pastDays,
            remainingDays: midWeekInfo.remainingDays,
            remainingDaysCount: remainingCount,
            scaledTargetNotice: notice
        }
    }

    // Time budget
    const dailyHours = DAILY_CAPACITY_MINUTES[finalIntensity] / 60
    const activeDaysCount = midWeekAdjustment ? midWeekAdjustment.remainingDaysCount : 7
    const weeklyHours = Math.round(dailyHours * activeDaysCount * 10) / 10
    const intensityShifted = userTimeAvailable !== finalIntensity
    let timeBudgetDesc = intensityShifted
        ? `You chose ${userTimeAvailable} but we adjusted to ${finalIntensity} based on your energy and burnout risk.`
        : `Based on your ${finalIntensity} setting, you have ${dailyHours}h of study per day.`

    if (midWeekAdjustment?.isMidWeek) {
        timeBudgetDesc += ` (Calibrated for ${midWeekAdjustment.remainingDaysCount} remaining day${midWeekAdjustment.remainingDaysCount !== 1 ? 's' : ''} of the week)`
    }

    // Schedule awareness
    const classDays = [...new Set(scheduleItems.map(s => s.dayOfWeek))]
    const totalClassMinutes = scheduleItems.reduce((sum, s) => {
        const [startH, startM] = s.startTime.split(':').map(Number)
        const [endH, endM] = s.endTime.split(':').map(Number)
        return sum + ((endH * 60 + endM) - (startH * 60 + startM))
    }, 0)
    const scheduleDesc = classDays.length > 0
        ? `You have classes on ${classDays.join(', ')} totaling ${Math.round(totalClassMinutes / 60)}h. These days have reduced study time.`
        : 'No classes detected — full study capacity every day.'

    // Task priorities
    const topGoal = scoredGoals.length > 0 ? scoredGoals[0] : null
    const examBoosts = scoredGoals
        .filter(g => g.examBoost && g.examBoost > 0)
        .map(g => ({
            goal: g.goal.name,
            daysUntil: (g.examBoost || 0) === 30 ? 1 : (g.examBoost || 0) === 20 ? 3 : (g.examBoost || 0) === 10 ? 5 : 8,
            boost: g.examBoost || 0
        }))

    // Cognitive balance
    const recoveryDays = days.filter(d => d.isRecoveryDay).map(d => d.dayOfWeek)
    const balanceDesc = `Heavy days (200+ min): ${metrics.heavyDays}. Light/recovery days: ${metrics.lightDays}. Recovery is built in after heavy days.`

    // Energy shift
    let energyShift: string | undefined
    if (intensityShifted) {
        energyShift = `Intensity adjusted from ${userTimeAvailable} to ${finalIntensity} due to ${burnoutRisk === 'high' ? 'high burnout risk' : performance.energyLevel === 'low' ? 'low energy level' : 'energy considerations'}.`
    }

    // Energy patterns
    let energyPatterns: string | undefined
    if (performance.peakHours && performance.peakHours.length > 0) {
        const peakDesc = performance.peakHours.map(h => `${h}:00`).join(', ')
        energyPatterns = `Peak focus hours detected: ${peakDesc}. Harder tasks scheduled during these windows.`
    }

    // Adjustments
    const adjDescriptions = adjustments.map(a => a.reason)

    // Summary
    const totalStudyMinutes = days.reduce((sum, d) => sum + d.totalMinutes, 0)
    let summary = `This week has ${dailyHours}h of daily study time, ${metrics.heavyDays} heavy days, and ${recoveryDays.length > 0 ? recoveryDays.join(', ') : 'no'} recovery day${recoveryDays.length !== 1 ? 's' : ''}. Total: ${Math.round(totalStudyMinutes / 60)}h planned.`
    if (midWeekAdjustment?.isMidWeek) {
        summary = `Generated on ${midWeekAdjustment.generatedDay}: Scheduled across the remaining ${midWeekAdjustment.remainingDaysCount} days with ${Math.round(totalStudyMinutes / 60)}h planned. Past days (${midWeekAdjustment.pastDays.join(', ')}) have 0 tasks.`
    }

    return {
        summary,
        timeBudget: {
            intensity: finalIntensity,
            dailyHours,
            weeklyHours,
            description: timeBudgetDesc
        },
        scheduleAwareness: {
            hasClasses: classDays.length > 0,
            classDays,
            timeReduced: totalClassMinutes,
            description: scheduleDesc
        },
        taskPriorities: {
            topGoal: topGoal?.goal.name || 'No goals',
            reason: topGoal ? `Scored highest (${Math.round(topGoal.finalWeight)} pts) based on priority, momentum, and deadlines.` : '',
            examBoosts
        },
        cognitiveBalance: {
            heavyDays: metrics.heavyDays,
            lightDays: metrics.lightDays,
            recoveryDays,
            description: balanceDesc
        },
        adjustments: adjDescriptions,
        energyShift,
        midWeekAdjustment
    }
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
        weekdayCompletionRates: {},
        peakHours: [],
        lowHours: [],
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
