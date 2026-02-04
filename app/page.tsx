
import {
    getPrayerTimes,
    getExamsWithCountdown,
    getTechnicalCoursesWithStreaks,
    getTodos,
    getHabits,
    getAllScheduleItems,
    getActivityHistory,
    getLearningPathsWithStreaks
} from '@/lib/data'
import { maintainStreaks } from './actions'
import HabitSection from '@/components/HabitSection'
import ScheduleSection from '@/components/ScheduleSection'
import PrayerTimesSection from '@/components/PrayerTimesSection'
import ExamCountdownSection from '@/components/ExamCountdownSection'
import LanguageLearningSection from '@/components/LanguageLearningSection'
import TechnicalCoursesSection from '@/components/TechnicalCoursesSection'
import TodoListSection from '@/components/TodoListSection'
import ContributionGraph from '@/components/ContributionGraph'

export const dynamic = 'force-dynamic' // Ensured dynamic for dashboard/mutation logic

export default async function Home() {
    const userId = 'default-user' // In a real app, from auth session

    // 1. Maintain Data Integrity (Reset streaks if needed)
    // This is a "Write" operation, separate from the "Read" operations below.
    await maintainStreaks(userId)

    // 2. Parallel data fetching    // Parallel data fetching
    const [
        scheduleItems,
        prayerTimes,
        examsData,
        learningPaths,
        technicalCourses,
        todos,
        habits,
        activityHistory
    ] = await Promise.all([
        getAllScheduleItems(),
        getPrayerTimes(),
        getExamsWithCountdown(),
        getLearningPathsWithStreaks(),
        getTechnicalCoursesWithStreaks(),
        getTodos(userId),
        getHabits(userId),
        getActivityHistory(userId)
    ])

    return (
        <main className="min-h-screen bg-background text-foreground p-4 md:p-8 transition-colors duration-300">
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
                {/* <GlobalStreakSection initialData={globalStreak} /> */} {/* Removed as per new layout */}

                {/* Dashboard Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">

                    {/* 1. Activity History (Visuals) */}
                    <div className="md:col-span-2 xl:col-span-3">
                        <ContributionGraph data={activityHistory} />
                    </div>

                    {/* 2. Weekly Schedule (Calendar) */}
                    <div className="md:col-span-2 xl:col-span-2">
                        <ScheduleSection items={JSON.parse(JSON.stringify(scheduleItems))} />
                    </div>

                    {/* 3. Daily Habits & Prayer (Right Column on large screens) */}
                    <div className="space-y-6">
                        <PrayerTimesSection initialData={prayerTimes} />
                        <HabitSection initialHabits={JSON.parse(JSON.stringify(habits))} />
                    </div>

                    {/* Exams */}
                    <ExamCountdownSection initialData={JSON.parse(JSON.stringify(examsData))} />

                    {/* Technical Courses */}
                    <TechnicalCoursesSection initialData={JSON.parse(JSON.stringify(technicalCourses))} />

                    {/* Language Learning */}
                    <LanguageLearningSection initialData={JSON.parse(JSON.stringify(learningPaths))} />

                    {/* To-Do List */}
                    <TodoListSection initialData={JSON.parse(JSON.stringify(todos))} />
                </div>
            </div>
        </main>
    )
}
