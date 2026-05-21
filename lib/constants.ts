/**
 * Application-wide constants
 */

// Activity level thresholds for contribution graph
export const ACTIVITY_LEVELS = {
    NONE: 0,
    LOW: 1,      // 1-2 activities
    MEDIUM: 3,   // 3-4 activities
    HIGH: 5,     // 5-7 activities
    MAX: 8,      // 8+ activities
} as const

// Priority levels for todos
export const PRIORITIES = ['low', 'medium', 'high'] as const
export type Priority = typeof PRIORITIES[number]

// Exam types
export const EXAM_TYPES = ['mid', 'final'] as const
export type ExamType = typeof EXAM_TYPES[number]
