import { redirect } from 'next/navigation'
import { getPrayerTimes, getExamsWithCountdown, getTodos, getHabits, getAllScheduleItems } from '@/lib/data'
import { maintainStreaks } from './actions'
import { prisma } from '@/lib/prisma'
import { getUserIdFromCookies } from '@/lib/auth'
import HabitSection from '@/components/HabitSection'
import ScheduleSection from '@/components/ScheduleSection'
import PrayerTimesSection from '@/components/PrayerTimesSection'
import ExamCountdownSection from '@/components/ExamCountdownSection'
import TodoListSection from '@/components/TodoListSection'
import MainNav from '@/components/MainNav'
import TodaysFocus from '@/components/planner/TodaysFocus'
import VelocityInsights from '@/components/planner/VelocityInsights'
import RescheduleSuggestions from '@/components/planner/RescheduleSuggestions'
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
            weekStart: { gte: rangeStart, lte: rangeEnd },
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
        redirect('/login')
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
    ] = await Promise.all([
        getAllScheduleItems(userId),
        getPrayerTimes(),
        getExamsWithCountdown(userId),
        getTodos(userId),
        getHabits(userId),
        getTodaysBlocks(userId),
    ])

    const totalBlocks = todaysBlocks.length
    const totalMinutes = todaysBlocks.reduce((sum: number, b: any) => sum + (b.estimatedMinutes || 60), 0)

    return (
        <ReorderProvider>
            <ParchmentWrapper>
                {/* Mobile: tighter vertical rhythm; Desktop: generous spacing */}
                <div className="max-w-6xl mx-auto space-y-3 md:space-y-8">

                    {/* Day Arc — Hero */}
                    <div className="pt-0.5 md:pt-2">
                        <DayArc
                            completedBlocks={0}
                            totalBlocks={totalBlocks}
                            completedMinutes={0}
                            totalMinutes={totalMinutes}
                        />
                    </div>

                    {/* Navigation — desktop only (mobile uses bottom nav) */}
                    <div data-onboarding="nav" className="hidden md:block">
                        <MainNav />
                    </div>

                    {/* Today's Focus */}
                    <HiddenSectionFilter id="todays-focus" title="Today's Focus">
                        <SectionWrapper title="Today's Focus" id="todays-focus" variant="pinned">
                            <div data-onboarding="today-focus">
                                <TodaysFocus initialBlocks={JSON.parse(JSON.stringify(todaysBlocks))} />
                            </div>
                        </SectionWrapper>
                    </HiddenSectionFilter>

                    {/* Daily Streak */}
                    <HiddenSectionFilter id="daily-streak" title="Daily Streak">
                        <SectionWrapper title="Daily Streak" id="daily-streak" variant="sticky-yellow">
                            <DailyStreakCard />
                        </SectionWrapper>
                    </HiddenSectionFilter>

                    {/* Goals & Velocity */}
                    <HiddenSectionFilter id="velocity-insights" title="Goals & Velocity">
                        <SectionWrapper title="Goals & Velocity" id="velocity-insights" variant="sticky-mint">
                            <VelocityInsights />
                        </SectionWrapper>
                    </HiddenSectionFilter>

                    {/* Smart Reschedule */}
                    <RescheduleSuggestions />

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
