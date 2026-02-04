// Re-export all services for backward compatibility
// Eventually, consumers should import directly from services

export { getSchedule, getAllScheduleItems } from './services/schedule'
export { getPrayerTimes } from './services/prayer'
export { getHabits } from './services/habit'
export { getActivityHistory, logActivity } from './services/activity'
export { getExamsWithCountdown } from './services/exam'
export { getLearningPathsWithStreaks, getTechnicalCoursesWithStreaks } from './services/learning'
export { getTodos } from './services/todo'

// Legacy exports (deprecated - kept for compatibility)
export { getExamsWithCountdown as getExams } from './services/exam'
export { getLearningPathsWithStreaks as getLearningPaths } from './services/learning'
export { getTechnicalCoursesWithStreaks as getTechnicalCourses } from './services/learning'

// Note: getGlobalStreak and getTranslationTask are deprecated
// GlobalStreak logic moved to app/actions.ts -> maintainStreaks()
// TranslationTask is legacy and should be migrated to Habits
