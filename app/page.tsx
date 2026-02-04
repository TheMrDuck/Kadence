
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

                {/* Dashboard Grid - Bento Layout */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 auto-rows-min">

                    {/* 1. Activity History (Full Width) */}
                    <div className="md:col-span-2 xl:col-span-4">
                        <ContributionGraph data={activityHistory} />
                    </div>

                    {/* 2. Weekly Schedule (Large Block) */}
                    <div className="md:col-span-2 xl:col-span-2 row-span-2 h-full">
                        <div className="h-full">
                            <ScheduleSection items={JSON.parse(JSON.stringify(scheduleItems))} />
                        </div>
                    </div>

                    {/* 3. Daily Habits (Tall Tower) */}
                    <div className="md:col-span-1 xl:col-span-1 row-span-2 h-full">
                        <div className="h-full">
                            <HabitSection initialHabits={JSON.parse(JSON.stringify(habits))} />
                        </div>
                    </div>

                    {/* 4. Prayer Times (Compact) */}
                    <div className="md:col-span-1 xl:col-span-1">
                        <PrayerTimesSection initialData={prayerTimes} />
                    </div>

                    {/* 5. Exams (Compact) */}
                    <div className="md:col-span-1 xl:col-span-1">
                        <ExamCountdownSection initialData={JSON.parse(JSON.stringify(examsData))} />
                    </div>

                    {/* 6. Technical Courses (Wide) */}
                    <div className="md:col-span-2 xl:col-span-2">
                        <TechnicalCoursesSection initialData={JSON.parse(JSON.stringify(technicalCourses))} />
                    </div>

                    {/* 7. Language Learning (Compact) */}
                    <div className="md:col-span-1 xl:col-span-1">
                        <LanguageLearningSection initialData={JSON.parse(JSON.stringify(learningPaths))} />
                    </div>

                    {/* 8. To-Do List (Remaining) */}
                    <div className="md:col-span-1 xl:col-span-1">
                        <TodoListSection initialData={JSON.parse(JSON.stringify(todos))} />
                    </div>
                </div>
            </div>
        </main>
    )
}
