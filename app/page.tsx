import {
    getSchedule,
    getPrayerTimes,
    getGlobalStreak,
    getExamsWithCountdown,
    getLearningPathsWithStreaks,
    getTechnicalCoursesWithStreaks,
    getTranslationTask,
    getTodos
} from '@/lib/data'
import ScheduleSection from '@/components/ScheduleSection'
import PrayerTimesSection from '@/components/PrayerTimesSection'
import ExamCountdownSection from '@/components/ExamCountdownSection'
import LanguageLearningSection from '@/components/LanguageLearningSection'
import TechnicalCoursesSection from '@/components/TechnicalCoursesSection'
import TranslationTaskSection from '@/components/TranslationTaskSection'
import GlobalStreakSection from '@/components/GlobalStreakSection'
import TodoListSection from '@/components/TodoListSection'

export const dynamic = 'force-dynamic'

export default async function Home() {
    const userId = 'default-user' // In a real app, from auth session

    // Parallel data fetching for maximum performance
    const [
        schedule,
        prayerTimes,
        globalStreak,
        examsData,
        learningPaths,
        technicalCourses,
        translationTask,
        todos
    ] = await Promise.all([
        getSchedule(),
        getPrayerTimes(),
        getGlobalStreak(),
        getExamsWithCountdown(),
        getLearningPathsWithStreaks(),
        getTechnicalCoursesWithStreaks(),
        getTranslationTask(),
        getTodos(userId)
    ])

    return (
        <main className="min-h-screen bg-fixed bg-gradient-to-br from-indigo-50 via-white to-cyan-50 dark:from-slate-900 dark:via-purple-900 dark:to-slate-900 p-4 md:p-8 transition-colors duration-500">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Header */}
                <header className="text-center mb-8 animate-fade-in">
                    <h1 className="text-4xl md:text-5xl font-bold text-slate-800 dark:text-white mb-2 bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-pink-600 dark:from-purple-400 dark:to-pink-600">
                        Daily Tracking Dashboard
                    </h1>
                    <p className="text-slate-600 dark:text-gray-300 text-lg">
                        Track your progress, maintain your streaks, achieve your goals
                    </p>
                </header>

                {/* Global Streak - Prominent Display */}
                <GlobalStreakSection initialData={globalStreak} />

                {/* Main Grid Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Schedule */}
                    <ScheduleSection schedule={schedule} />

                    {/* Prayer Times */}
                    <PrayerTimesSection initialData={prayerTimes} />
                </div>

                {/* Exam Countdown */}
                <ExamCountdownSection initialData={examsData} />

                {/* Language Learning Paths */}
                <LanguageLearningSection initialData={learningPaths} />

                {/* Technical Courses */}
                <TechnicalCoursesSection initialData={technicalCourses} />

                {/* Translation Task */}
                <TranslationTaskSection initialData={translationTask} />

                {/* To-Do List */}
                <TodoListSection initialData={todos} />
            </div>
        </main>
    )
}
