// Database Models
export interface User {
    id: string
    email: string
    name?: string
    createdAt: Date
    updatedAt: Date
}

export interface ScheduleItem {
    id: string
    userId: string
    dayOfWeek: string
    title: string
    startTime: string
    endTime: string
    type: string
    createdAt: Date
    updatedAt: Date
}

export interface PrayerTime {
    id: string
    userId: string
    date: Date
    fajr: string
    dhuhr: string
    asr: string
    maghrib: string
    isha: string
    createdAt: Date
    updatedAt: Date
}

export interface Exam {
    id: string
    userId: string
    subject: string
    examDate: Date
    examType: string
    isCompleted: boolean
    completedAt?: Date | null
    createdAt: Date
    updatedAt: Date
}

export interface LearningPath {
    id: string
    userId: string
    name: string
    platform: string
    language: string
    progress: number
    createdAt: Date
    updatedAt: Date
}

export interface LearningStreak {
    id: string
    userId: string
    learningPathId: string
    currentStreak: number
    longestStreak: number
    lastCompletedAt?: Date | null
    createdAt: Date
    updatedAt: Date
}

export interface TechnicalCourse {
    id: string
    userId: string
    name: string
    platform: string
    progress: number
    createdAt: Date
    updatedAt: Date
}

export interface TechnicalCourseProgress {
    id: string
    userId: string
    technicalCourseId: string
    completedAt: Date
    progressSnapshot: number
    createdAt: Date
}

export interface TechnicalCourseStreak {
    id: string
    userId: string
    technicalCourseId: string
    currentStreak: number
    longestStreak: number
    lastCompletedAt?: Date | null
    createdAt: Date
    updatedAt: Date
}

export interface DailyTask {
    id: string
    userId: string
    name: string
    isCompleted: boolean
    completedAt?: Date | null
    currentStreak: number
    longestStreak: number
    lastCompletedAt?: Date | null
    createdAt: Date
    updatedAt: Date
}

export interface TaskHistory {
    id: string
    userId: string
    dailyTaskId: string
    completedAt: Date
    createdAt: Date
}

export interface TranslationTask {
    id: string
    userId: string
    name: string
    targetCount: number
    isCompleted: boolean
    completedAt?: Date | null
    currentStreak: number
    longestStreak: number
    lastCompletedAt?: Date | null
    createdAt: Date
    updatedAt: Date
}

export interface GlobalStreak {
    id: string
    userId: string
    currentStreak: number
    longestStreak: number
    lastUpdatedAt: Date
    createdAt: Date
    updatedAt: Date
}

export interface TodoItem {
    id: string
    userId: string
    title: string
    description?: string | null
    isCompleted: boolean
    completedAt?: Date | null
    dueDate?: Date | null
    priority: string
    order: number

    // Recurring fields
    isRecurring?: boolean
    recurrenceType?: 'daily' | 'weekly' | null
    recurrenceDays?: string[]
    lastRecurrence?: Date | null

    createdAt: Date
    updatedAt: Date
}

// API Response Types
export interface ApiResponse<T> {
    success: boolean
    data?: T
    error?: string
}

export interface ScheduleResponse {
    items: ScheduleItem[]
    dayOfWeek: string
}

export interface PrayerTimesResponse {
    fajr: string
    dhuhr: string
    asr: string
    maghrib: string
    isha: string
    lastUpdated: Date
}

export interface ExamWithCountdown extends Exam {
    daysUntil: number
}

export interface LearningPathWithStreak extends LearningPath {
    streaks: LearningStreak[]
}

export interface TechnicalCourseWithStreak extends TechnicalCourse {
    streaks: TechnicalCourseStreak[]
}

export interface GlobalStreakSummary {
    currentStreak: number
    longestStreak: number
    activitiesCompleted: number
    totalActivities: number
    weeklySummary: {
        day: string
        completed: boolean
    }[]
    xp: number
    level: number
    nextLevelXp: number
}

// ============================================
// LEARNING OS TYPES
// ============================================

// Enums
export type GoalType = 'CORE' | 'SATELLITE'
export type CognitiveLoad = 'LIGHT' | 'MEDIUM' | 'HEAVY'
export type GoalStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'ARCHIVED'
export type ProgressType = 'COMPLETION' | 'PERCENTAGE' | 'ARTIFACTS'
export type PlanStatus = 'DRAFT' | 'ACTIVE' | 'COMPLETED'
export type BlockType = 'PRIMARY' | 'SECONDARY' | 'RECOVERY'

// Goal - Core of the Learning OS
export interface Goal {
    id: string
    userId: string
    name: string
    description?: string | null
    category?: string | null
    type: GoalType
    cognitiveLoad: CognitiveLoad
    status: GoalStatus
    progressType: ProgressType
    progressValue: number
    targetValue?: number | null

    // New fields
    milestones?: Record<string, boolean> | null
    totalModules?: number
    totalMinutes?: number

    preferredDays: string[]
    isDynamic: boolean
    estimatedMinutes: number
    currentStreak: number
    longestStreak: number
    lastWorkedAt?: Date | null
    deadline?: Date | null
    createdAt: Date
    updatedAt: Date
    subGoals?: SubGoal[]
}

// SubGoal - For language subtasks
export interface SubGoal {
    id: string
    goalId: string
    name: string
    description?: string | null
    order: number
    isCompleted: boolean
    completedAt?: Date | null
    currentStreak: number
    lastCompletedAt?: Date | null
    createdAt: Date
    updatedAt: Date
}

// WeeklyPlan - AI-generated or manual week plan
export interface WeeklyPlan {
    id: string
    userId: string
    weekStart: Date
    weekNumber: number
    year: number
    isMinimumViable: boolean
    plannedHours: number
    actualHours: number
    status: PlanStatus
    userTimeAvailable?: string | null
    userEnergy?: string | null
    createdAt: Date
    updatedAt: Date
    days?: DailyBlock[]
}

// DailyBlock - Individual task block
export interface DailyBlock {
    id: string
    weeklyPlanId: string
    goalId: string
    goal?: Goal
    date: Date
    dayOfWeek: string
    order: number
    plannedMinutes: number
    actualMinutes?: number | null
    startTime?: string | null
    isCompleted: boolean
    completedAt?: Date | null
    notes?: string | null
    blockType: BlockType
    createdAt: Date
    updatedAt: Date
}

// WeekTemplate - Configurable weekly structure
export interface WeekTemplate {
    id: string
    userId: string
    name: string
    isActive: boolean
    structure: WeekTemplateStructure
    createdAt: Date
    updatedAt: Date
}

// Week template structure format
export interface WeekTemplateStructure {
    [day: string]: {
        primary?: string | null
        secondary?: string | null
        recovery?: string | null
    }
}

// API Response types for Learning OS
export interface GoalWithSubGoals extends Goal {
    subGoals: SubGoal[]
}

export interface WeeklyPlanWithBlocks extends WeeklyPlan {
    days: DailyBlock[]
}

export interface DailyBlockWithGoal extends DailyBlock {
    goal: Goal
}

// Planner context for AI decision making
export interface PlannerContext {
    previousDayWasHeavy: boolean
    consecutiveHeavyDays: number
    lastWeekCompletionRate: number
    needsRecovery: boolean
    availableHours: number
    userEnergy: string
}
