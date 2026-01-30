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
        <main className="min-h-screen bg-background text-foreground p-3 md:p-8 transition-colors duration-300">
            <div className="max-w-7xl mx-auto space-y-4 md:space-y-6">
                {/* Header */}
                <header className="text-center mb-6 md:mb-8 animate-fade-in">
                    <h1 className="text-3xl md:text-5xl font-bold text-foreground mb-2">
                        Daily Tracking Dashboard
                    </h1>
                    <p className="text-muted-foreground text-sm md:text-lg">
                        Track your progress, maintain your streaks, achieve your goals
                    </p>
                </header>

                {/* Global Streak - Prominent Display */}
                <GlobalStreakSection initialData={globalStreak} />

                {/* Main Grid Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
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
