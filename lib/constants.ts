/**
 * Application-wide constants
 */

// Days the user attends university
export const UNIVERSITY_DAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday'] as const

// Activity level thresholds for contribution graph
export const ACTIVITY_LEVELS = {
    NONE: 0,
    LOW: 1,      // 1-2 activities
    MEDIUM: 3,   // 3-4 activities
    HIGH: 5,     // 5-7 activities
    MAX: 8,      // 8+ activities
} as const

// Default user ID for single-user mode
export const DEFAULT_USER_ID = 'default-user'

// Priority levels for todos
export const PRIORITIES = ['low', 'medium', 'high'] as const
export type Priority = typeof PRIORITIES[number]

// Exam types
export const EXAM_TYPES = ['mid', 'final'] as const
export type ExamType = typeof EXAM_TYPES[number]
