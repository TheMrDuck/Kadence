import { getPrayerTimes,
    getExamsWithCountdown,
    getTodos,
    getHabits,
    getAllScheduleItems,
} from '@/lib/data'
import { maintainStreaks } from './actions'
import { getActiveGoals } from '@/lib/services/goals'
import { prisma } from '@/lib/prisma'
import { getUserIdFromCookies } from '@/lib/auth'
import HabitSection from '@/components/HabitSection'
import ScheduleSection from '@/components/ScheduleSection'
import PrayerTimesSection from '@/components/PrayerTimesSection'
import ExamCountdownSection from '@/components/ExamCountdownSection'
import TodoListSection from '@/components/TodoListSection'
import LearningOSNav from '@/components/LearningOSNav'
import TodaysFocus from '@/components/planner/TodaysFocus'
import FocusTimer from '@/components/planner/FocusTimer'
import ProgressInsights from '@/components/planner/ProgressInsights'
import Link from 'next/link'
import SectionWrapper from '@/components/SectionWrapper'
import MotivationalQuote from '@/components/MotivationalQuote'
import DailyCheckIn from '@/components/DailyCheckIn'
import DailyAchievements from '@/components/DailyAchievements'
import QuestPanel from '@/components/QuestPanel'
import MoodHistory from '@/components/MoodHistory'
import { DailyStreakCard } from '@/components/DailyStreakCard'

export const dynamic = 'force-dynamic'

async function getTodaysBlocks(userId: string) {
    const now = new Date()
    const today = now.toLocaleDateString('en-US', { weekday: 'long' })

    // Get current week's Monday (using UTC to match database storage)
    const day = now.getUTCDay()
    const daysToSubtract = day === 0 ? 6 : day - 1
    const weekStart = new Date(Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() - daysToSubtract,
        0, 0, 0, 0
    ))

    // Use range query to handle timezone drift between server and client
    const rangeStart = new Date(weekStart)
    rangeStart.setUTCDate(rangeStart.getUTCDate() - 1)
    const rangeEnd = new Date(weekStart)
    rangeEnd.setUTCDate(rangeEnd.getUTCDate() + 1)

    const plan = await prisma.weeklyPlan.findFirst({
        where: {
            userId,
            weekStart: {
                gte: rangeStart,
                lte: rangeEnd,
            },
        },
        include: {
            days: {
                where: { dayOfWeek: today },
                include: {
                    goal: {
                        include: { subGoals: { orderBy: { order: 'asc' } } }
                    }
                },
                orderBy: { order: 'asc' },
            },
        },
    })

    return plan?.days || []
}

export default async function Home() {
    const { userId, authenticated } = await getUserIdFromCookies()

    // Redirect to login if not authenticated
    if (!authenticated || !userId) {
        // For SSR fallback, show empty state
    }

    // 1. Maintain Data Integrity (Reset streaks if needed) - only if authenticated
    if (userId) {
        await maintainStreaks(userId)
    }

    // 2. Parallel data fetching
    const [
        scheduleItems,
        prayerTimes,
        examsData,
        todos,
        habits,
        todaysBlocks,
        activeGoals,
    ] = await Promise.all([
        getAllScheduleItems(userId),
        getPrayerTimes(),  // No userId - system-wide for all users
        getExamsWithCountdown(userId),
        getTodos(userId),
        getHabits(userId),
        getTodaysBlocks(userId),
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
                        <div data-onboarding="focus-timer">
                            <FocusTimer />
                        </div>
                    </div>
                    <p className="text-muted-foreground text-sm md:text-base mt-2">
                        {today} · {formattedDate}
                    </p>
                </header>

                {/* Learning OS Navigation */}
                <div data-onboarding="nav">
                    <LearningOSNav />
                </div>

                {/* Today's Focus - Interactive Component */}
                <SectionWrapper title="Today's Focus">
                    <div data-onboarding="today-focus">
                        <TodaysFocus initialBlocks={JSON.parse(JSON.stringify(todaysBlocks))} />
                    </div>
                </SectionWrapper>

                {/* Daily Streak Card */}
                <SectionWrapper title="Daily Streak">
                    <DailyStreakCard />
                </SectionWrapper>

                {/* Progress Insights */}
                <SectionWrapper title="Progress Insights">
                    <ProgressInsights />
                </SectionWrapper>

                {/* New Features Showcase */}
                <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-2xl p-6 border border-blue-500/20">
                    <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                        <span>✨</span> New Features
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                        <Link href="/plans" className="p-3 bg-white/5 hover:bg-white/10 rounded-lg border border-blue-400/30 hover:border-blue-400 transition">
                            <div className="text-xl mb-1">📚</div>
                            <div className="text-sm font-medium text-foreground">8-Week Plan</div>
                            <div className="text-xs text-muted-foreground">View curriculum & collaborate</div>
                        </Link>
                        <Link href="/collaborations" className="p-3 bg-white/5 hover:bg-white/10 rounded-lg border border-purple-400/30 hover:border-purple-400 transition">
                            <div className="text-xl mb-1">👥</div>
                            <div className="text-sm font-medium text-foreground">Collaborations</div>
                            <div className="text-xs text-muted-foreground">Work with peers & compete</div>
                        </Link>
                        <Link href="/analytics" className="p-3 bg-white/5 hover:bg-white/10 rounded-lg border border-pink-400/30 hover:border-pink-400 transition">
                            <div className="text-xl mb-1">📊</div>
                            <div className="text-sm font-medium text-foreground">Analytics</div>
                            <div className="text-xs text-muted-foreground">Track performance & trends</div>
                        </Link>
                        <Link href="/achievements" className="p-3 bg-white/5 hover:bg-white/10 rounded-lg border border-amber-400/30 hover:border-amber-400 transition">
                            <div className="text-xl mb-1">🏆</div>
                            <div className="text-sm font-medium text-foreground">Achievements</div>
                            <div className="text-xs text-muted-foreground">Unlock badges & tiers</div>
                        </Link>
                    </div>
                    <div className="flex gap-2 mt-4 text-xs text-muted-foreground">
                        <Link href="/social" className="text-primary hover:underline">
                            👋 Meet users
                        </Link>
                        <span>•</span>
                        <Link href="/leaderboard" className="text-primary hover:underline">
                            🏅 Leaderboard
                        </Link>
                        <span>•</span>
                        <Link href="/profile" className="text-primary hover:underline">
                            👤 My Profile
                        </Link>
                    </div>
                </div>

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

                {/* Main Grid - Mobile single column, tablet/desktop 2-column */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 md:gap-6">

                    {/* Left Column - Mobile order: 1 */}
                    <div className="space-y-4 md:space-y-6 order-1">
                        <SectionWrapper title="To-Do List">
                            <TodoListSection initialData={JSON.parse(JSON.stringify(todos))} />
                        </SectionWrapper>

                        <SectionWrapper title="Schedule">
                            <ScheduleSection items={JSON.parse(JSON.stringify(scheduleItems))} />
                        </SectionWrapper>

                        <SectionWrapper title="Daily Habits">
                            <div data-onboarding="habits">
                                <HabitSection initialHabits={JSON.parse(JSON.stringify(habits))} />
                            </div>
                        </SectionWrapper>
                    </div>

                    {/* Right Column - Mobile order: 2 */}
                    <div className="space-y-4 md:space-y-6 order-2">
                        <SectionWrapper title="Prayer Times">
                            <PrayerTimesSection initialData={prayerTimes} />
                        </SectionWrapper>

                        <MotivationalQuote />

                        <DailyCheckIn />

                        <MoodHistory />

                        <QuestPanel />

                        <SectionWrapper title="Exams">
                            <ExamCountdownSection initialData={JSON.parse(JSON.stringify(examsData))} />
                        </SectionWrapper>
                    </div>

                </div>
            </div>
        </main>
    )
}

