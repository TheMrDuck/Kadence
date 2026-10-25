export const dynamic = 'force-dynamic'
export const revalidate = 0

import WeeklyPlanner from '@/components/planner/WeeklyPlanner'
import WeeklyReview from '@/components/planner/WeeklyReview'
import SmartRescheduler from '@/components/planner/SmartRescheduler'
import WeekNavigation from '@/components/planner/WeekNavigation'
import { prisma } from '@/lib/prisma'
import { getUserIdFromCookies } from '@/lib/auth'

function getWeekStart(date: Date): Date {
    const day = date.getDay()
    const daysToSubtract = day === 0 ? 6 : day - 1
    const weekStart = new Date(date)
    weekStart.setDate(date.getDate() - daysToSubtract)
    weekStart.setHours(0, 0, 0, 0)
    return weekStart
}

// Strict YYYY-MM-DD validation (real calendar dates only)
function isValidCalendarDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
    const [year, month, day] = value.split('-').map(Number)
    const date = new Date(Date.UTC(year, month - 1, day))
    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    )
}

// Local calendar parts → YYYY-MM-DD (never toISOString: that day-shifts
// in non-UTC timezones)
function formatCalendarDate(date: Date): string {
    const year = String(date.getFullYear()).padStart(4, '0')
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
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

    if (weekParam && isValidCalendarDate(weekParam)) {
        currentWeekStart = getWeekStart(new Date(weekParam + 'T00:00:00'))
    } else {
        currentWeekStart = getWeekStart(now)
    }

    const weekNumber = getWeekNumber(currentWeekStart)
    const year = currentWeekStart.getFullYear()
    const weekStartStr = formatCalendarDate(currentWeekStart)

    const plan = await getWeekPlan(currentWeekStart)

    return (
        <div className="notebook-two-page-grid pb-12">
            {/* ── LEFT PAGE (Verso): Overview, Navigation, Reflection & Smart Rescheduling ── */}
            <div className="notebook-page-verso space-y-6">
                {/* Journal Page Header */}
                <div className="journal-page-header">
                    <p className="type-overline mb-1">Weekly Spread</p>
                    <h1 className="journal-page-date">Week {weekNumber} · {year}</h1>
                    <p className="journal-page-entry-line">
                        Map out your week, review accomplishments, and structure your days.
                    </p>
                </div>

                {/* Week Navigation */}
                <div className="flex justify-start">
                    <WeekNavigation
                        currentWeekStart={currentWeekStart}
                        weekNumber={weekNumber}
                        year={year}
                    />
                </div>

                {/* Smart Rescheduler */}
                {plan && <SmartRescheduler weeklyPlanId={plan.id} />}

                {/* Weekly Review & Reflection */}
                {plan ? (
                    <div className="journal-card p-4 md:p-6 paper-grain">
                        <div className="chapter-header mb-4">
                            <span className="chapter-number">§ Review</span>
                            <span className="chapter-title">Weekly Reflection</span>
                        </div>
                        <WeeklyReview weeklyPlanId={plan.id} weekStart={weekStartStr} />
                    </div>
                ) : (
                    <div className="journal-card p-5 md:p-6 paper-grain space-y-3">
                        <div className="chapter-header mb-1">
                            <span className="chapter-number">§ Intention</span>
                            <span className="chapter-title">Planning Ahead</span>
                        </div>
                        <p className="text-sm text-foreground/80 leading-relaxed font-body">
                            Take a moment to establish your priorities for this week. Use the right page to generate a structured timeline that balances deep focus with recovery.
                        </p>
                        <p className="text-xs text-muted-foreground font-mono">
                            Weekly plans dynamically balance your university or work commitments with personal goals.
                        </p>
                    </div>
                )}
            </div>

            {/* ── RIGHT PAGE (Recto): Interactive Weekly Plan & Schedule Grid ── */}
            <div className="notebook-page-recto space-y-6">
                <WeeklyPlanner
                    initialPlan={plan ? JSON.parse(JSON.stringify(plan)) : null}
                    weekStart={currentWeekStart.toISOString().split('T')[0]}
                />
            </div>
        </div>
    )
}
