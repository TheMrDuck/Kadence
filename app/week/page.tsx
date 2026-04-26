/**
 * Learning OS - Week Page
 * Weekly planning and view
 */

export const dynamic = 'force-dynamic'
export const revalidate = 0

import WeeklyPlanner from '@/components/planner/WeeklyPlanner'
import WeeklyReview from '@/components/planner/WeeklyReview'
import SmartRescheduler from '@/components/planner/SmartRescheduler'
import WeekNavigation from '@/components/planner/WeekNavigation'
import { prisma } from '@/lib/prisma'
import { getUserIdFromCookies } from '@/lib/auth'
import Link from 'next/link'

function getWeekStart(date: Date): Date {
    const day = date.getDay()
    const daysToSubtract = day === 0 ? 6 : day - 1
    const weekStart = new Date(date)
    weekStart.setDate(date.getDate() - daysToSubtract)
    weekStart.setHours(0, 0, 0, 0)
    return weekStart
}

function getWeekNumber(date: Date): number {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
    const dayNum = d.getUTCDay() || 7
    d.setUTCDate(d.getUTCDate() + 4 - dayNum)
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)
}

async function getWeekPlan(weekStart: Date) {
    const { userId } = await getUserIdFromCookies()
    if (!userId) return null
    
    // Use a range query (±1 day) to handle timezone drift between
    // server environments (Vercel in UTC-5 vs user in UTC+3)
    const rangeStart = new Date(weekStart)
    rangeStart.setDate(rangeStart.getDate() - 1)
    const rangeEnd = new Date(weekStart)
    rangeEnd.setDate(rangeEnd.getDate() + 1)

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
                include: {
                    goal: {
                        include: { subGoals: { orderBy: { order: 'asc' } } }
                    }
                },
                orderBy: [{ date: 'asc' }, { order: 'asc' }],
            },
        },
        orderBy: { weekStart: 'desc' },
    })

    return plan
}

export default async function WeekPage({
    searchParams,
}: {
    searchParams: Promise<{ week?: string }>
}) {
    // Await searchParams for Next.js 16
    const params = await searchParams
    const weekParam = params.week
    
    // Debug log
    console.log('[WeekPage] weekParam:', weekParam)
    
    // Get the week from URL or use current week
    const now = new Date()
    let currentWeekStart: Date

    if (weekParam) {
        currentWeekStart = getWeekStart(new Date(weekParam + 'T00:00:00Z'))
        console.log('[WeekPage] parsed weekStart:', currentWeekStart.toISOString())
    } else {
        currentWeekStart = getWeekStart(now)
    }

    const weekNumber = getWeekNumber(currentWeekStart)
    const year = currentWeekStart.getFullYear()

    const plan = await getWeekPlan(currentWeekStart)

    return (
        <main className="min-h-screen bg-background text-foreground p-3 md:p-8">
            <div className="max-w-6xl mx-auto space-y-4 md:space-y-6">
                {/* Navigation */}
                <nav className="flex items-center justify-between">
                    <Link href="/" className="text-muted-foreground hover:text-foreground transition-colors text-sm md:text-base">
                        ← <span className="hidden md:inline">Back to Dashboard</span><span className="md:hidden">Home</span>
                    </Link>
                    <div className="flex items-center gap-2">
                        {plan && <WeeklyReview weeklyPlanId={plan.id} />}
                        <span className="text-xs text-muted-foreground hidden md:inline">
                            Press <kbd className="px-1 bg-secondary rounded">?</kbd> for shortcuts
                        </span>
                    </div>
                </nav>

                {/* Week Navigation */}
                <div className="flex justify-center">
                    <WeekNavigation
                        currentWeekStart={currentWeekStart}
                        weekNumber={weekNumber}
                        year={year}
                    />
                </div>

                {/* Smart Rescheduler - Shows missed blocks */}
                {plan && <SmartRescheduler weeklyPlanId={plan.id} />}

                {/* Weekly Planner */}
                <WeeklyPlanner 
                    initialPlan={plan ? JSON.parse(JSON.stringify(plan)) : null}
                    weekStart={currentWeekStart.toISOString().split('T')[0]}
                />
            </div>
        </main>
    )
}

