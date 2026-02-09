/**
 * Learning OS - Week Page
 * Weekly planning and view
 */

import WeeklyPlanner from '@/components/planner/WeeklyPlanner'
import WeeklyReview from '@/components/planner/WeeklyReview'
import SmartRescheduler from '@/components/planner/SmartRescheduler'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'

async function getCurrentWeekPlan() {
    // Calculate week start (Monday) correctly
    const now = new Date()
    const day = now.getDay()
    // If Sunday (0), go back 6 days. Otherwise, go back (day - 1) days to get Monday
    const daysToSubtract = day === 0 ? 6 : day - 1
    const weekStart = new Date(now)
    weekStart.setDate(now.getDate() - daysToSubtract)
    weekStart.setHours(0, 0, 0, 0)

    const plan = await prisma.weeklyPlan.findFirst({
        where: {
            userId: 'default-user',
            weekStart: weekStart,
        },
        include: {
            days: {
                include: { goal: true },
                orderBy: [{ date: 'asc' }, { order: 'asc' }],
            },
        },
    })

    return plan
}

export default async function WeekPage() {
    const plan = await getCurrentWeekPlan()

    return (
        <main className="min-h-screen bg-background text-foreground p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-6">
                {/* Navigation */}
                <nav className="flex items-center justify-between">
                    <Link href="/" className="text-muted-foreground hover:text-foreground transition-colors">
                        ← Back to Dashboard
                    </Link>
                    <div className="flex items-center gap-2">
                        {plan && <WeeklyReview weeklyPlanId={plan.id} />}
                        <span className="text-xs text-muted-foreground hidden md:inline">
                            Press <kbd className="px-1 bg-secondary rounded">?</kbd> for shortcuts
                        </span>
                    </div>
                </nav>

                {/* Smart Rescheduler - Shows missed blocks */}
                {plan && <SmartRescheduler weeklyPlanId={plan.id} />}

                {/* Weekly Planner */}
                <WeeklyPlanner initialPlan={plan ? JSON.parse(JSON.stringify(plan)) : null} />
            </div>
        </main>
    )
}

