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
import { getActiveGoals, getWeekTemplate } from '@/lib/services/goals'
import { prisma } from '@/lib/prisma'
import HabitSection from '@/components/HabitSection'
import ScheduleSection from '@/components/ScheduleSection'
import PrayerTimesSection from '@/components/PrayerTimesSection'
import ExamCountdownSection from '@/components/ExamCountdownSection'
import LanguageLearningSection from '@/components/LanguageLearningSection'
import TechnicalCoursesSection from '@/components/TechnicalCoursesSection'
import TodoListSection from '@/components/TodoListSection'
import LearningOSNav from '@/components/LearningOSNav'
import TodaysFocus from '@/components/planner/TodaysFocus'
import FocusTimer from '@/components/planner/FocusTimer'
import ProgressInsights from '@/components/planner/ProgressInsights'
import Link from 'next/link'

export const dynamic = 'force-dynamic' // Ensured dynamic for dashboard/mutation logic

async function getTodaysBlocks() {
    const now = new Date()
    const today = now.toLocaleDateString('en-US', { weekday: 'long' })

    // Get current week's Monday
    const day = now.getDay()
    const diff = now.getDate() - day + (day === 0 ? -6 : 1)
    const weekStart = new Date(now)
    weekStart.setDate(diff)
    weekStart.setHours(0, 0, 0, 0)

    const plan = await prisma.weeklyPlan.findFirst({
        where: { userId: 'default-user', weekStart },
        include: {
            days: {
                where: { dayOfWeek: today },
                include: { goal: true },
                orderBy: { order: 'asc' },
            },
        },
    })

    return plan?.days || []
}

export default async function Home() {
    const userId = 'default-user'

    // 1. Maintain Data Integrity (Reset streaks if needed)
    await maintainStreaks(userId)

    // 2. Parallel data fetching
    const [
        scheduleItems,
        prayerTimes,
        examsData,
        learningPaths,
        technicalCourses,
        todos,
        habits,
        todaysBlocks,
        activeGoals,
    ] = await Promise.all([
        getAllScheduleItems(),
        getPrayerTimes(),
        getExamsWithCountdown(),
        getLearningPathsWithStreaks(),
        getTechnicalCoursesWithStreaks(),
        getTodos(userId),
        getHabits(userId),
        getTodaysBlocks(),
        getActiveGoals(userId),
    ])

    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' })
    const formattedDate = new Date().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
    })

    return (
        <main className="min-h-screen bg-background text-foreground p-4 md:p-8 transition-colors duration-300">
            <div className="max-w-6xl mx-auto space-y-6">
                {/* Header with Learning OS branding */}
                <header className="text-center mb-4 animate-fade-in">
                    <div className="flex items-center justify-center gap-4">
                        <h1 className="text-3xl md:text-4xl font-bold text-foreground">
                            Personal Learning OS
                        </h1>
                        <FocusTimer />
                    </div>
                    <p className="text-muted-foreground text-sm md:text-base mt-2">
                        {today} · {formattedDate}
                    </p>
                </header>

                {/* Learning OS Navigation */}
                <LearningOSNav />

                {/* Today's Focus - Interactive Component */}
                <TodaysFocus initialBlocks={JSON.parse(JSON.stringify(todaysBlocks))} />

                {/* Progress Insights */}
                <ProgressInsights />

                {/* Goals Overview */}
                <div className="bg-secondary/30 rounded-2xl p-4 border border-border">
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="font-semibold text-foreground flex items-center gap-2">
                            <span>🎯</span> Active Goals
                        </h3>
                        <Link href="/goals" className="text-primary text-sm hover:underline">
                            View all →
                        </Link>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {activeGoals.slice(0, 6).map((goal: any) => (
                            <div
                                key={goal.id}
                                className={`px-3 py-1.5 rounded-full text-sm font-medium border
                                    ${goal.type === 'CORE'
                                        ? 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                                        : 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                                    }`}
                            >
                                {goal.type === 'CORE' ? '🎯' : '🛰️'} {goal.name}
                                {goal.currentStreak > 0 && (
                                    <span className="ml-1 text-amber-500">🔥{goal.currentStreak}</span>
                                )}
                            </div>
                        ))}
                        {activeGoals.length > 6 && (
                            <span className="text-muted-foreground text-sm py-1.5">
                                +{activeGoals.length - 6} more
                            </span>
                        )}
                    </div>
                </div>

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
