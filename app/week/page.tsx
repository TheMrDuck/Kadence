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
            <div className="max-w-6xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center">
                            <CalendarDays className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                            <h1 className="font-serif text-2xl text-foreground italic">Weekly Plan</h1>
                            <p className="text-xs text-foreground/60 tabular-mono">Week {weekNumber} · {year}</p>
                        </div>
                    </div>
                    <Link href="/" className="flex items-center gap-1.5 text-sm text-muted-foreground/60 hover:text-foreground transition-colors min-h-[44px] py-2">
                        <ArrowLeft size={14} />
                        Dashboard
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
                    <div className="section-card p-5">
                        <WeeklyReview weeklyPlanId={plan.id} />
                    </div>
                )}
            </div>
        </ParchmentWrapper>
    )
}
