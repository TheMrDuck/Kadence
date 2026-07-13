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
import ProgressInsights from '@/components/planner/ProgressInsights'
import VelocityInsights from '@/components/planner/VelocityInsights'
import RescheduleSuggestions from '@/components/planner/RescheduleSuggestions'
import Link from 'next/link'
import { ReorderProvider } from '@/components/ReorderProvider'
import SectionWrapper from '@/components/SectionWrapper'
import HiddenSectionFilter from '@/components/HiddenSectionFilter'
import DashboardGrid from '@/components/DashboardGrid'
import { DailyStreakCard } from '@/components/DailyStreakCard'
import DayArc from '@/components/DayArc'
import ParchmentWrapper from '@/components/ParchmentWrapper'

export const dynamic = 'force-dynamic'

async function getTodaysBlocks(userId: string) {
    const now = new Date()
    const today = now.toLocaleDateString('en-US', { weekday: 'long' })

    const day = now.getUTCDay()
    const daysToSubtract = day === 0 ? 6 : day - 1
    const weekStart = new Date(Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() - daysToSubtract,
        0, 0, 0, 0
    ))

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

    if (!authenticated || !userId) {
        // For SSR fallback, show empty state
    }

    if (userId) {
        await maintainStreaks(userId)
    }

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
        getPrayerTimes(),
        getExamsWithCountdown(userId),
        getTodos(userId),
        getHabits(userId),
        getTodaysBlocks(userId),
        getActiveGoals(userId),
    ])

    const totalBlocks = todaysBlocks.length
    const totalMinutes = todaysBlocks.reduce((sum: number, b: any) => sum + (b.estimatedMinutes || 60), 0)

    return (
        <ReorderProvider>
            <ParchmentWrapper>
                <div className="max-w-6xl mx-auto space-y-8">
                {/* Day Arc — Hero */}
                <div className="pt-2">
                    <DayArc
                        completedBlocks={0}
                        totalBlocks={totalBlocks}
                        completedMinutes={0}
                        totalMinutes={totalMinutes}
                    />
                </div>

                {/* Navigation */}
                <div data-onboarding="nav">
                    <LearningOSNav />
                </div>

                {/* Today's Focus */}
                <HiddenSectionFilter id="todays-focus">
                    <SectionWrapper title="Today's Focus" id="todays-focus">
                        <div data-onboarding="today-focus">
                            <TodaysFocus initialBlocks={JSON.parse(JSON.stringify(todaysBlocks))} />
                        </div>
                    </SectionWrapper>
                </HiddenSectionFilter>

                {/* Daily Streak */}
                <HiddenSectionFilter id="daily-streak">
                    <SectionWrapper title="Daily Streak" id="daily-streak">
                        <DailyStreakCard />
                    </SectionWrapper>
                </HiddenSectionFilter>

                {/* Progress Insights */}
                <HiddenSectionFilter id="progress-insights">
                    <SectionWrapper title="Progress Insights" id="progress-insights">
                        <ProgressInsights />
                    </SectionWrapper>
                </HiddenSectionFilter>

                {/* Velocity Insights */}
                <HiddenSectionFilter id="velocity-insights">
                    <SectionWrapper title="Learning Velocity" id="velocity-insights">
                        <VelocityInsights />
                    </SectionWrapper>
                </HiddenSectionFilter>

                {/* Smart Reschedule Suggestions */}
                <HiddenSectionFilter id="reschedule-suggestions">
                    <SectionWrapper title="Smart Suggestions" id="reschedule-suggestions">
                        <RescheduleSuggestions />
                    </SectionWrapper>
                </HiddenSectionFilter>

                {/* Quick Links — Editorial Style */}
                <HiddenSectionFilter id="explore">
                    <SectionWrapper title="Explore" id="explore">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 min-w-0">
                            {[
                                { href: '/plans', label: '8-Week Plan', desc: 'Curriculum & collaboration' },
                                { href: '/collaborations', label: 'Collaborations', desc: 'Work with peers' },
                                { href: '/analytics', label: 'Analytics', desc: 'Performance & trends' },
                                { href: '/achievements', label: 'Achievements', desc: 'Badges & tiers' },
                            ].map(link => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className="group p-3 journal-card-sketch-sm journal-paper-shadow paper-grain relative bg-secondary/20 hover:bg-secondary/40 transition-all btn-press overflow-hidden"
                                >
                                    <div className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                                        {link.label}
                                    </div>
                                    <div className="text-xs text-foreground/60 mt-0.5">
                                        {link.desc}
                                    </div>
                                </Link>
                            ))}
                        </div>
                        <div className="flex items-center gap-3 mt-4 text-xs text-muted-foreground">
                            <Link href="/social" className="text-primary hover:underline min-h-[44px] inline-flex items-center">Social</Link>
                            <span className="text-border">·</span>
                            <Link href="/leaderboard" className="text-primary hover:underline min-h-[44px] inline-flex items-center">Leaderboard</Link>
                            <span className="text-border">·</span>
                            <Link href="/profile" className="text-primary hover:underline min-h-[44px] inline-flex items-center">Profile</Link>
                        </div>
                    </SectionWrapper>
                </HiddenSectionFilter>

                {/* Active Goals */}
                <HiddenSectionFilter id="active-goals">
                    <SectionWrapper title="Active Goals" id="active-goals">
                        <div className="flex justify-between items-center mb-3">
                            <Link href="/goals" className="text-primary text-sm hover:underline font-sans min-h-[44px] inline-flex items-center">
                                View all →
                            </Link>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {activeGoals.slice(0, 6).map((goal: any) => (
                                <div
                                    key={goal.id}
                                    className={`px-3 py-1.5 rounded-md text-sm border
                                        ${goal.type === 'CORE'
                                            ? 'bg-primary/10 text-primary border-primary/20'
                                            : 'bg-secondary text-foreground/70 border-border/50'
                                        }`}
                                >
                                    {goal.name}
                                    {goal.currentStreak > 0 && (
                                        <span className="ml-1 text-amber-500 fire-glow">{goal.currentStreak}</span>
                                    )}
                                </div>
                            ))}
                            {activeGoals.length > 6 && (
                                <span className="text-muted-foreground text-sm py-1.5">
                                    +{activeGoals.length - 6} more
                                </span>
                            )}
                        </div>
                    </SectionWrapper>
                </HiddenSectionFilter>

                {/* Main Grid */}
                <DashboardGrid
                    todos={todos}
                    scheduleItems={scheduleItems}
                    habits={habits}
                    prayerTimes={prayerTimes}
                    examsData={examsData}
                />
            </div>
            </ParchmentWrapper>
        </ReorderProvider>
    )
}
