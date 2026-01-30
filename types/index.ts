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
