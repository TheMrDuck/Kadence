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
import TodaysFocus from '@/components/planner/TodaysFocus'
import VelocityInsights from '@/components/planner/VelocityInsights'
import RescheduleSuggestions from '@/components/planner/RescheduleSuggestions'
import MoodSelector from '@/components/MoodSelector'
import { ReorderProvider } from '@/components/ReorderProvider'
import SectionWrapper from '@/components/SectionWrapper'
import HiddenSectionFilter from '@/components/HiddenSectionFilter'
import { DailyStreakCard } from '@/components/DailyStreakCard'
import JournalPageHeader from '@/components/JournalPageHeader'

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

    const totalBlocks    = todaysBlocks.length
    const totalMinutes   = todaysBlocks.reduce((sum: number, b: any) => sum + (b.estimatedMinutes || 60), 0)

    // Determine current greeting by time of day
    const hour = new Date().getHours()
    const greeting =
        hour < 5  ? 'Good night' :
        hour < 12 ? 'Good morning' :
        hour < 17 ? 'Good afternoon' :
                    'Good evening'

    return (
        <ReorderProvider>
            {/* ── Journal Page Header ── */}
            <JournalPageHeader
                greeting={greeting}
                totalBlocks={totalBlocks}
                totalMinutes={totalMinutes}
            />

            {/* ── Two-column editorial layout ── */}
            <div className="editorial-grid">

                {/* ── Primary column — main journal content ── */}
                <div className="journal-section">

                    {/* Today's Focus — the open page */}
                    <HiddenSectionFilter id="todays-focus" title="Today's Focus">
                        <SectionWrapper title="Today's Focus" id="todays-focus" variant="pinned">
                            <div data-onboarding="today-focus">
                                <TodaysFocus initialBlocks={JSON.parse(JSON.stringify(todaysBlocks))} />
                            </div>
                        </SectionWrapper>
                    </HiddenSectionFilter>

                    {/* Smart Reschedule */}
                    <RescheduleSuggestions />

                    {/* How are you feeling? */}
                    <HiddenSectionFilter id="mood-checkin" title="Mood">
                        <SectionWrapper title="How are you feeling?" id="mood-checkin" variant="default">
                            <MoodSelector compact />
                        </SectionWrapper>
                    </HiddenSectionFilter>

                    {/* Schedule */}
                    <HiddenSectionFilter id="schedule" title="Schedule">
                        <SectionWrapper title="Schedule" id="schedule" variant="default">
                            <ScheduleSection
                                items={scheduleItems}
                            />
                        </SectionWrapper>
                    </HiddenSectionFilter>

                    {/* To-dos */}
                    <HiddenSectionFilter id="todo" title="To-do">
                        <SectionWrapper title="To-do" id="todo" variant="default">
                            <TodoListSection initialData={JSON.parse(JSON.stringify(todos))} />
                        </SectionWrapper>
                    </HiddenSectionFilter>

                    {/* Habits */}
                    <HiddenSectionFilter id="habits" title="Habits">
                        <SectionWrapper title="Habits" id="habits" variant="default">
                            <HabitSection initialHabits={habits} />
                        </SectionWrapper>
                    </HiddenSectionFilter>

                </div>

                {/* ── Secondary column — notes & widgets (desktop) ── */}
                <div className="journal-section">

                    {/* Daily Streak — wheat note */}
                    <HiddenSectionFilter id="daily-streak" title="Daily Streak">
                        <SectionWrapper title="Daily Streak" id="daily-streak" variant="sticky-yellow">
                            <DailyStreakCard />
                        </SectionWrapper>
                    </HiddenSectionFilter>

                    {/* Prayer Times — sky note, always visible, dismissible */}
                    <HiddenSectionFilter id="prayer" title="Prayer Times">
                        <SectionWrapper title="Prayer Times" id="prayer" variant="sticky-blue">
                            <PrayerTimesSection
                                initialData={prayerTimes}
                                isLoading={false}
                            />
                        </SectionWrapper>
                    </HiddenSectionFilter>

                    {/* Exam Countdown — appears contextually based on data */}
                    {examsData && examsData.deadlines && examsData.deadlines.length > 0 && (
                        <HiddenSectionFilter id="exams" title="Upcoming Exams">
                            <SectionWrapper title="Upcoming Exams" id="exams" variant="sticky-pink">
                                <ExamCountdownSection initialData={examsData} />
                            </SectionWrapper>
                        </HiddenSectionFilter>
                    )}

                </div>

            </div>
        </ReorderProvider>
    )
}
