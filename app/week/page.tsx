export const dynamic = 'force-dynamic'
export const revalidate = 0

import WeeklyPlanner from '@/components/planner/WeeklyPlanner'
import WeeklyReview from '@/components/planner/WeeklyReview'
import SmartRescheduler from '@/components/planner/SmartRescheduler'
import WeekNavigation from '@/components/planner/WeekNavigation'
import { prisma } from '@/lib/prisma'
import { getUserIdFromCookies } from '@/lib/auth'
import Link from 'next/link'
import { ArrowLeft, CalendarDays } from 'lucide-react'
import ParchmentWrapper from '@/components/ParchmentWrapper'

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

    const rangeStart = new Date(weekStart)
    rangeStart.setDate(rangeStart.getDate() - 1)
    const rangeEnd = new Date(weekStart)
    rangeEnd.setDate(rangeEnd.getDate() + 1)

    const plan = await prisma.weeklyPlan.findFirst({
        where: {
            userId,
            weekStart: { gte: rangeStart, lte: rangeEnd },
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
    const params = await searchParams
    const weekParam = params.week

    const now = new Date()
    let currentWeekStart: Date

    if (weekParam) {
        currentWeekStart = getWeekStart(new Date(weekParam + 'T00:00:00Z'))
    } else {
        currentWeekStart = getWeekStart(now)
    }

    const weekNumber = getWeekNumber(currentWeekStart)
    const year = currentWeekStart.getFullYear()

    const plan = await getWeekPlan(currentWeekStart)

    return (
        <ParchmentWrapper>
            <div className="max-w-6xl mx-auto space-y-3 md:space-y-6">
                {/* Mobile-compact page header */}
                <div className="page-header-mobile">
                    <div className="page-header-left">
                        <div className="page-header-icon">
                            <CalendarDays className="w-4 h-4" />
                        </div>
                        <div>
                            <h1 className="page-title-mobile">Weekly Plan</h1>
                            <p className="page-subtitle-mobile">Week {weekNumber} · {year}</p>
                        </div>
                    </div>
                    <Link
                        href="/"
                        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                        style={{ minHeight: 44, minWidth: 44, display: 'flex', alignItems: 'center' }}
                        aria-label="Back to Dashboard"
                    >
                        <ArrowLeft size={16} />
                        <span className="hidden md:inline">Dashboard</span>
                    </Link>
                </div>

                {/* Week Navigation */}
                <div className="flex justify-center">
                    <WeekNavigation
                        currentWeekStart={currentWeekStart}
                        weekNumber={weekNumber}
                        year={year}
                    />
                </div>

                {/* Smart Rescheduler */}
                {plan && <SmartRescheduler weeklyPlanId={plan.id} />}

                {/* Weekly Planner */}
                <WeeklyPlanner
                    initialPlan={plan ? JSON.parse(JSON.stringify(plan)) : null}
                    weekStart={currentWeekStart.toISOString().split('T')[0]}
                />

                {/* Weekly Review */}
                {plan && (
                    <div className="section-card p-3 md:p-5">
                        <WeeklyReview weeklyPlanId={plan.id} />
                    </div>
                )}
            </div>
        </ParchmentWrapper>
    )
}
