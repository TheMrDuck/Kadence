
import {
    getPrayerTimes,
    getExamsWithCountdown,
    getTechnicalCoursesWithStreaks,
    getTodos,
    getHabits,
    getAllScheduleItems,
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

export const dynamic = 'force-dynamic' // Ensured dynamic for dashboard/mutation logic

export default async function Home() {
    const userId = 'default-user' // In a real app, from auth session

    // 1. Maintain Data Integrity (Reset streaks if needed)
    // This is a "Write" operation, separate from the "Read" operations below.
    await maintainStreaks(userId)

    // 2. Parallel data fetching
    const [
        scheduleItems,
        prayerTimes,
        examsData,
        learningPaths,
        technicalCourses,
        todos,
        habits
    ] = await Promise.all([
        getAllScheduleItems(),
        getPrayerTimes(),
        getExamsWithCountdown(),
        getLearningPathsWithStreaks(),
        getTechnicalCoursesWithStreaks(),
        getTodos(userId),
        getHabits(userId)
    ])

    return (
        <main className="min-h-screen bg-background text-foreground p-4 md:p-8 transition-colors duration-300">
            <div className="max-w-6xl mx-auto space-y-6">
                {/* Header */}
                <header className="text-center mb-8 animate-fade-in">
                    <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
                        Daily Tracking Dashboard
                    </h1>
                    <p className="text-muted-foreground text-sm md:text-base">
                        Track your progress, maintain your streaks, achieve your goals
                    </p>
                </header>

                {/* Main Grid - Clean 2-column layout */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                    {/* Left Column */}
                    <div className="space-y-6">
                        {/* Schedule */}
                        <ScheduleSection items={JSON.parse(JSON.stringify(scheduleItems))} />

                        {/* Technical Courses */}
                        <TechnicalCoursesSection initialData={JSON.parse(JSON.stringify(technicalCourses))} />

                        {/* Language Learning */}
                        <LanguageLearningSection initialData={JSON.parse(JSON.stringify(learningPaths))} />
                    </div>

                    {/* Right Column */}
                    <div className="space-y-6">
                        {/* Prayer Times */}
                        <PrayerTimesSection initialData={prayerTimes} />

                        {/* Daily Habits */}
                        <HabitSection initialHabits={JSON.parse(JSON.stringify(habits))} />

                        {/* Exams */}
                        <ExamCountdownSection initialData={JSON.parse(JSON.stringify(examsData))} />

                        {/* To-Do List */}
                        <TodoListSection initialData={JSON.parse(JSON.stringify(todos))} />
                    </div>

                </div>
            </div>
        </main>
    )
}
