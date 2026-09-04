import { redirect } from 'next/navigation'
import { getPrayerTimes, getExamsWithCountdown, getTodos, getHabits, getAllScheduleItems } from '@/lib/data'
import { maintainStreaks } from '@/app/actions'
import { prisma } from '@/lib/prisma'
import { getUserIdFromCookies } from '@/lib/auth'
import { ReorderProvider } from '@/components/ReorderProvider'
import DashboardCanvas from '@/components/DashboardCanvas'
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

export default async function TodayPage() {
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

    const hour = new Date().getHours()
    const greeting =
        hour < 5  ? 'Good night' :
        hour < 12 ? 'Good morning' :
        hour < 17 ? 'Good afternoon' :
                    'Good evening'

    return (
        <ReorderProvider>
            <JournalPageHeader
                greeting={greeting}
                totalBlocks={totalBlocks}
                totalMinutes={totalMinutes}
            />

            <DashboardCanvas
                scheduleItems={scheduleItems}
                prayerTimes={prayerTimes}
                examsData={examsData}
                todos={todos}
                habits={habits}
                todaysBlocks={todaysBlocks}
            />
        </ReorderProvider>
    )
}