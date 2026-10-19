/**
 * Weekly Plan API - Generate and manage weekly plans
 * Now uses Adaptive Planning Engine v2.0
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getActiveGoals, getWeekTemplate } from '@/lib/services/goals'
import { generateAdaptivePlan, createDefaultPerformanceContext, toLegacyFormat, PerformanceContext, ScheduleItemInput, ExamInput } from '@/lib/planner/adaptive-planner'
import { generateWeeklyAdaptationAdvice } from '@/lib/services/goal-lifecycle'
import { WeekTemplateStructure } from '@/types'
import { requireAuth } from '@/lib/auth'

function getWeekStart(date: Date): Date {
    const day = date.getDay()
    const daysToSubtract = day === 0 ? 6 : day - 1
    const weekStart = new Date(date)
    weekStart.setDate(date.getDate() - daysToSubtract)
    weekStart.setHours(0, 0, 0, 0)
    return weekStart
}

/**
 * Build PerformanceContext from last week's data
 * This is how the system "learns" from your performance
 */
async function buildPerformanceContext(userId: string): Promise<PerformanceContext> {
    const context = createDefaultPerformanceContext()

    // Get last week's plan
    const lastWeekStart = new Date()
    lastWeekStart.setDate(lastWeekStart.getDate() - 7)
    const day = lastWeekStart.getDay()
    const diff = lastWeekStart.getDate() - day + (day === 0 ? -6 : 1)
    lastWeekStart.setDate(diff)
    lastWeekStart.setHours(0, 0, 0, 0)

    const lastWeekPlan = await prisma.weeklyPlan.findFirst({
        where: { userId, weekStart: lastWeekStart },
    })

    if (!lastWeekPlan) {
        return context // Use defaults if no history
    }

    // Get last week's blocks
    const lastWeekBlocks = await prisma.dailyBlock.findMany({
        where: { weeklyPlanId: lastWeekPlan.id },
        include: { goal: true }
    })

    context.lastWeekBlocks = lastWeekBlocks as any

    // Calculate completion rate (scheduled day based - for streaks)
    const totalBlocks = lastWeekBlocks.length
    const completedBlocks = lastWeekBlocks.filter(b => b.isCompleted).length
    context.lastWeekCompletionRate = totalBlocks > 0 ? completedBlocks / totalBlocks : 0.75

    // Scheduled day tracking (current behavior - rewards planning)
    const daysWithBlocks = new Set(lastWeekBlocks.filter(b => b.isCompleted).map(b => b.dayOfWeek))
    
    // Actual day tracking (new - for better analytics)
    const actualDaysWithBlocks = new Set(
        lastWeekBlocks
            .filter(b => b.isCompleted && b.completedDayOfWeek)
            .map(b => b.completedDayOfWeek!)
    )

    const allDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    
    // Hybrid missed days: use scheduled day BUT factor in actual completion for adaptation
    context.missedDays = allDays.filter(d => !daysWithBlocks.has(d))
    
    // Track late completions (completed on different day than scheduled)
    const lateCompletions = lastWeekBlocks.filter(
        b => b.isCompleted && b.completedDayOfWeek && b.dayOfWeek !== b.completedDayOfWeek
    ).length
    const lateCompletionRate = totalBlocks > 0 ? lateCompletions / totalBlocks : 0
    context.lateCompletionRate = lateCompletionRate
    
    // Adjust burnout risk if user frequently completes late (struggling indicator)
    if (lateCompletionRate > 0.3) {
        context.burnoutRisk = context.burnoutRisk === 'low' ? 'medium' : context.burnoutRisk
    }

    // Determine burnout risk based on completion
    if (context.lastWeekCompletionRate < 0.4) {
        context.burnoutRisk = 'high'
    } else if (context.lastWeekCompletionRate < 0.6) {
        context.burnoutRisk = 'medium'
    } else {
        context.burnoutRisk = 'low'
    }

    // Calculate average for last 4 weeks (true rolling average)
    const fourWeeksAgo = new Date()
    fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 28)
    fourWeeksAgo.setHours(0, 0, 0, 0)

    const last4WeekPlans = await prisma.weeklyPlan.findMany({
        where: {
            userId,
            weekStart: { gte: fourWeeksAgo },
            status: 'ACTIVE',
        },
        orderBy: { weekStart: 'desc' },
        take: 4,
    })

    if (last4WeekPlans.length > 0) {
        // For each plan, get its blocks and compute completion rate
        const completionRates: number[] = []
        for (const plan of last4WeekPlans) {
            const blocks = await prisma.dailyBlock.findMany({
                where: { weeklyPlanId: plan.id },
            })
            const total = blocks.length
            const completed = blocks.filter(b => b.isCompleted).length
            if (total > 0) {
                completionRates.push(completed / total)
            }
        }
        context.averageCompletionLast4Weeks = completionRates.length > 0
            ? completionRates.reduce((a, b) => a + b, 0) / completionRates.length
            : context.lastWeekCompletionRate
    } else {
        context.averageCompletionLast4Weeks = context.lastWeekCompletionRate
    }

    // Determine energy level
    if (context.lastWeekCompletionRate > 0.85 && context.missedDays.length <= 1) {
        context.energyLevel = 'high'
    } else if (context.lastWeekCompletionRate < 0.5 || context.missedDays.length >= 3) {
        context.energyLevel = 'low'
    } else {
        context.energyLevel = 'normal'
    }

    // Calculate weekday completion rates for dynamic calibration
    const weekdayCompletionRates: Record<string, number | null> = {}
    const weekdayTotal: Record<string, number> = {}
    const weekdayCompleted: Record<string, number> = {}
    const allDaysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    
    for (const d of allDaysOfWeek) {
        weekdayTotal[d] = 0
        weekdayCompleted[d] = 0
    }

    for (const block of lastWeekBlocks) {
        const d = block.dayOfWeek
        weekdayTotal[d] = (weekdayTotal[d] || 0) + 1
        if (block.isCompleted) {
            weekdayCompleted[d] = (weekdayCompleted[d] || 0) + 1
        }
    }

    for (const d of allDaysOfWeek) {
        if (weekdayTotal[d] > 0) {
            weekdayCompletionRates[d] = weekdayCompleted[d] / weekdayTotal[d]
        } else {
            weekdayCompletionRates[d] = null // Unknown — don't treat as 100% capacity
        }
    }
    context.weekdayCompletionRates = weekdayCompletionRates

    // Analyze energy patterns from focus sessions (last 4 weeks)
    const energyWindowStart = new Date()
    energyWindowStart.setDate(energyWindowStart.getDate() - 28)

    const focusSessions = await prisma.focusSession.findMany({
        where: {
            userId,
            completed: true,
            startTime: { gte: energyWindowStart },
        },
        select: { startTime: true, durationMinutes: true },
    })

    if (focusSessions.length >= 5) {
        const hourData: Record<number, { count: number; totalMinutes: number }> = {}

        for (const session of focusSessions) {
            const hour = new Date(session.startTime).getHours()
            if (!hourData[hour]) hourData[hour] = { count: 0, totalMinutes: 0 }
            hourData[hour].count++
            hourData[hour].totalMinutes += session.durationMinutes
        }

        // Sort hours by total focus minutes (descending)
        const sortedHours = Object.entries(hourData)
            .map(([hour, data]) => ({
                hour: parseInt(hour),
                avgMinutes: data.totalMinutes / data.count,
                count: data.count,
            }))
            .filter(h => h.count >= 2) // Need at least 2 sessions to be reliable
            .sort((a, b) => b.avgMinutes - a.avgMinutes)

        if (sortedHours.length >= 3) {
            // Peak hours: top 3 hours with highest avg focus duration
            context.peakHours = sortedHours.slice(0, 3).map(h => h.hour)
            // Low hours: bottom 3 hours
            context.lowHours = sortedHours.slice(-3).map(h => h.hour)
        }
    }

    // Mood-completion correlation analysis (non-critical — wrapped in try-catch)
    try {
        const moodWindowStart = new Date()
        moodWindowStart.setDate(moodWindowStart.getDate() - 28)

        const moodEntries = await prisma.moodEntry.findMany({
            where: {
                userId,
                createdAt: { gte: moodWindowStart },
            },
            orderBy: { createdAt: 'asc' },
        })

        if (moodEntries.length >= 3) {
            // Group mood entries by date
            const moodByDate: Record<string, number[]> = {}
            for (const entry of moodEntries) {
                const d = new Date(entry.date)
                const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
                if (!moodByDate[dateKey]) moodByDate[dateKey] = []
                moodByDate[dateKey].push(entry.mood)
            }

            // Compute mood swing days (2+ mood changes in a day)
            let moodSwingDays = 0
            for (const moods of Object.values(moodByDate)) {
                if (moods.length >= 2) {
                    const uniqueMoods = new Set(moods)
                    if (uniqueMoods.size >= 2) moodSwingDays++
                }
            }

            // Correlate mood with focus session completion
            const goodMoodDays = Object.entries(moodByDate)
                .filter(([, moods]) => moods[moods.length - 1] >= 4)
                .map(([date]) => date)
            const badMoodDays = Object.entries(moodByDate)
                .filter(([, moods]) => moods[moods.length - 1] <= 2)
                .map(([date]) => date)

            // Get focus sessions for those days
            const allSessions = await prisma.focusSession.findMany({
                where: {
                    userId,
                    completed: true,
                    startTime: { gte: moodWindowStart },
                },
                select: { startTime: true, completed: true },
            })

            const sessionsByDate: Record<string, number> = {}
            const completedByDate: Record<string, number> = {}
            for (const session of allSessions) {
                const d = new Date(session.startTime)
                const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
                sessionsByDate[dateKey] = (sessionsByDate[dateKey] || 0) + 1
                if (session.completed) {
                    completedByDate[dateKey] = (completedByDate[dateKey] || 0) + 1
                }
            }

            const computeRate = (dates: string[]) => {
                let total = 0
                let completed = 0
                for (const d of dates) {
                    total += sessionsByDate[d] || 0
                    completed += completedByDate[d] || 0
                }
                return total > 0 ? completed / total : 0.75
            }

            context.moodCompletionCorrelation = {
                goodMoodCompletionRate: computeRate(goodMoodDays),
                badMoodCompletionRate: computeRate(badMoodDays),
                moodSwingDays,
            }
        }
    } catch (moodError) {
        // Non-critical — mood correlation is optional, don't break plan generation
        console.warn('[buildPerformanceContext] Mood correlation skipped:', moodError)
    }

    // Build per-goal rolling average minutes from last 10 focus sessions
    try {
        // Focus sessions store goalId in the `tag` field
        const recentSessions = await prisma.focusSession.findMany({
            where: {
                userId,
                completed: true,
                tag: { not: null },
            },
            select: { tag: true, durationMinutes: true, createdAt: true, dailyBlockId: true },
            orderBy: { createdAt: 'desc' },
            take: 200, // Fetch enough to get 10 per goal
        })

        // Group by goal (tag = goalId), keep last 10 per goal
        const sessionsByGoal = new Map<string, number[]>()
        for (const session of recentSessions) {
            const goalId = session.tag!
            if (!sessionsByGoal.has(goalId)) sessionsByGoal.set(goalId, [])
            const arr = sessionsByGoal.get(goalId)!
            if (arr.length < 10) arr.push(session.durationMinutes)
        }

        // Compute averages
        const goalAverageMinutes: Record<string, number> = {}
        for (const [goalId, durations] of sessionsByGoal) {
            if (durations.length >= 2) { // Need at least 2 sessions for reliable average
                const avg = durations.reduce((a, b) => a + b, 0) / durations.length
                goalAverageMinutes[goalId] = Math.round(avg)
            }
        }
        if (Object.keys(goalAverageMinutes).length > 0) {
            context.goalAverageMinutes = goalAverageMinutes
        }

        // Compute planned vs unplanned session stats per goal
        const sessionStats: Record<string, { planned: number; unplanned: number }> = {}
        for (const session of recentSessions) {
            const goalId = session.tag!
            if (!sessionStats[goalId]) sessionStats[goalId] = { planned: 0, unplanned: 0 }
            if (session.dailyBlockId) {
                sessionStats[goalId].planned++
            } else {
                sessionStats[goalId].unplanned++
            }
        }
        if (Object.keys(sessionStats).length > 0) {
            context.sessionStats = sessionStats
        }

        // Add recent sessions for daily capacity calculation
        context.recentSessions = recentSessions.map(s => ({
            durationMinutes: s.durationMinutes,
            startTime: s.createdAt,
            hasBlock: !!s.dailyBlockId,
        }))
    } catch (avgError) {
        console.warn('[buildPerformanceContext] Average minutes calculation skipped:', avgError)
    }

    return context
}

// GET /api/weekly-plan - Get plan for a specific week
export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        
        // Get week from query param or use current week
        const searchParams = request.nextUrl.searchParams
        const weekParam = searchParams.get('week')
        
        let weekStart: Date
        if (weekParam) {
            weekStart = getWeekStart(new Date(weekParam))
        } else {
            // Get current week's start (Monday)
            const now = new Date()
            const day = now.getDay()
            const daysToSubtract = day === 0 ? 6 : day - 1
            weekStart = new Date(now)
            weekStart.setDate(now.getDate() - daysToSubtract)
            weekStart.setHours(0, 0, 0, 0)
        }

        // Use a range query (±1 day) to handle timezone drift between
        // server environments (Vercel in UTC-5 vs user in UTC+3)
        const rangeStart = new Date(weekStart)
        rangeStart.setDate(rangeStart.getDate() - 1)
        const rangeEnd = new Date(weekStart)
        rangeEnd.setDate(rangeEnd.getDate() + 1)

        // Find existing plan for this week
        const existingPlan = await prisma.weeklyPlan.findFirst({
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
                        },
                        subGoalCompletions: {
                            include: { subGoal: true },
                        },
                    },
                    orderBy: [{ date: 'asc' }, { order: 'asc' }],
                },
            },
            orderBy: { weekStart: 'desc' },
        })

        if (existingPlan) {
            // Also get performance context for insights
            const performance = await buildPerformanceContext(userId)

            // Fetch schedule items (fixed blocks) for display in planner
            const rawSchedule = await prisma.scheduleItem.findMany({
                where: { userId },
                orderBy: { startTime: 'asc' },
            })
            const scheduleItems = rawSchedule.map((s: any) => ({
                id: s.id,
                title: s.title,
                dayOfWeek: s.dayOfWeek,
                startTime: s.startTime,
                endTime: s.endTime,
                type: s.type,
            }))

            return NextResponse.json({
                success: true,
                data: existingPlan,
                generated: false,
                scheduleItems,
                performance: {
                    lastWeekCompletionRate: performance.lastWeekCompletionRate,
                    missedDays: performance.missedDays,
                    burnoutRisk: performance.burnoutRisk,
                    energyLevel: performance.energyLevel,
                    weekdayCompletionRates: performance.weekdayCompletionRates
                }
            })
        }

        // No plan exists - return null (user should generate one)
        return NextResponse.json({
            success: true,
            data: null,
            message: 'No plan for this week. Generate one using POST.',
        })
    } catch (error) {
        console.error('Error fetching weekly plan:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to fetch weekly plan' },
            { status: 500 }
        )
    }
}

// POST /api/weekly-plan - Generate a new weekly plan using Adaptive Engine
export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const {
            timeAvailable = 'normal',
            energy = 'normal',
            weekStart: weekStartParam,
        } = body
        
        // Determine which week to generate plan for
        let weekStart: Date
        if (weekStartParam) {
            weekStart = getWeekStart(new Date(weekStartParam))
        } else {
            const now = new Date()
            const day = now.getDay()
            const daysToSubtract = day === 0 ? 6 : day - 1
            weekStart = new Date(now)
            weekStart.setDate(now.getDate() - daysToSubtract)
            weekStart.setHours(0, 0, 0, 0)
        }

        // Check if Buffer goal exists for the user; if not, create it
        let bufferGoal = await prisma.goal.findFirst({
            where: { userId, isBuffer: true }
        })

        if (!bufferGoal) {
            // Fallback: find by name (handles pre-isBuffer orphan goals)
            bufferGoal = await prisma.goal.findFirst({
                where: { userId, name: 'Buffer & Margin Scrap' }
            })
            // Mark it as buffer if found without the flag
            if (bufferGoal && !bufferGoal.isBuffer) {
                bufferGoal = await prisma.goal.update({
                    where: { id: bufferGoal.id },
                    data: { isBuffer: true }
                })
            }
        }

        if (!bufferGoal) {
            bufferGoal = await prisma.goal.create({
                data: {
                    userId,
                    name: 'Buffer & Margin Scrap',
                    description: 'AI catch-up margin buffer for high-stress recovery.',
                    category: 'Mindfulness',
                    type: 'SATELLITE',
                    cognitiveLoad: 'LIGHT',
                    status: 'ACTIVE',
                    progressType: 'COMPLETION',
                    isDynamic: true,
                    isBuffer: true,
                    estimatedMinutes: 30,
                    preferredDays: []
                }
            })
        }

        // Get goals
        let goals = await getActiveGoals(userId)

        if (goals.length === 0) {
            return NextResponse.json(
                { success: false, error: 'No active goals found. Create goals first.' },
                { status: 400 }
            )
        }

        // Ensure buffer goal is in the goals array for scheduling if it is active
        if (bufferGoal.status === 'ACTIVE' && !goals.some(g => g.id === bufferGoal!.id)) {
            goals.push(bufferGoal as any)
        }

        // Build performance context from last week
        const performance = await buildPerformanceContext(userId)

        // Get user settings for rest days and active days
        const settings = await prisma.userSettings.findUnique({
            where: { userId },
            select: { restDays: true, activeDays: true },
        })
        const restDays = settings?.restDays || ['Friday']
        const activeDays = settings?.activeDays || []

        // Fetch schedule items for planner awareness (classes reduce available time)
        const rawSchedule = await prisma.scheduleItem.findMany({
            where: { userId },
        })
        const scheduleItems: ScheduleItemInput[] = rawSchedule.map((s: any) => ({
            dayOfWeek: s.dayOfWeek,
            startTime: s.startTime,
            endTime: s.endTime,
            title: s.title,
            energyMultiplier: s.energyMultiplier ?? 1.0,
        }))

        // Fetch upcoming deadlines for planner awareness (deadlines boost goal priority)
        const now = new Date()
        const sevenDaysFromNow = new Date(now)
        sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 14)
        const rawDeadlines = await prisma.deadline.findMany({
            where: {
                userId,
                dueDate: { gte: now, lte: sevenDaysFromNow },
            },
        })
        const exams: ExamInput[] = rawDeadlines.map((d: any) => {
            const daysUntil = Math.ceil((new Date(d.dueDate).getTime() - now.getTime()) / 86400000)
            return {
                goalId: d.goalId || null,
                goalName: d.name,
                examDate: new Date(d.dueDate),
                daysUntil,
            }
        })

        // Generate adaptive plan
        const adaptivePlan = generateAdaptivePlan(goals, performance, {
            timeAvailable,
            energy,
            restDays,
            activeDays,
            scheduleItems,
            exams,
            weekStart,
            referenceDate: now,
        })

        // Convert to legacy format for database compatibility
        const generatedPlan = toLegacyFormat(adaptivePlan)

        // Save to database
        const savedPlan = await prisma.weeklyPlan.upsert({
            where: {
                userId_weekStart: { userId, weekStart: adaptivePlan.weekStart },
            },
            update: {
                isMinimumViable: adaptivePlan.adjustments.some(a => a.type === 'minimum_viable'),
                plannedHours: adaptivePlan.metrics.totalPlannedMinutes / 60,
                status: 'ACTIVE',
                userTimeAvailable: timeAvailable,
                userEnergy: energy,
                explanation: JSON.parse(JSON.stringify(adaptivePlan.structuredExplanation)),
            },
            create: {
                userId,
                weekStart: adaptivePlan.weekStart,
                weekNumber: adaptivePlan.weekNumber,
                year: adaptivePlan.year,
                isMinimumViable: adaptivePlan.adjustments.some(a => a.type === 'minimum_viable'),
                plannedHours: adaptivePlan.metrics.totalPlannedMinutes / 60,
                status: 'ACTIVE',
                userTimeAvailable: timeAvailable,
                userEnergy: energy,
                explanation: JSON.parse(JSON.stringify(adaptivePlan.structuredExplanation)),
            },
        })

        // Delete existing uncompleted blocks for this plan (to regenerate while preserving completed progress)
        await prisma.dailyBlock.deleteMany({
            where: {
                weeklyPlanId: savedPlan.id,
                isCompleted: false,
            },
        })

        // Create daily blocks from adaptive plan
        for (const day of adaptivePlan.days) {
            for (const block of day.blocks) {
                if (block.goal.id) {
                    await prisma.dailyBlock.create({
                        data: {
                            weeklyPlanId: savedPlan.id,
                            goalId: block.goal.id,
                            date: day.date,
                            dayOfWeek: day.dayOfWeek,
                            order: block.order,
                            plannedMinutes: block.plannedMinutes,
                            blockType: block.blockType,
                        },
                    })
                }
            }
        }

        // Fetch the complete plan with relations
        const completePlan = await prisma.weeklyPlan.findUnique({
            where: { id: savedPlan.id },
            include: {
                days: {
                    include: {
                        goal: {
                            include: { subGoals: { orderBy: { order: 'asc' } } }
                        },
                        subGoalCompletions: {
                            include: { subGoal: true },
                        },
                    },
                    orderBy: [{ date: 'asc' }, { order: 'asc' }],
                },
            },
        })

        // Return schedule items alongside the plan
        const displayScheduleItems = rawSchedule.map((s: any) => ({
            id: s.id,
            title: s.title,
            dayOfWeek: s.dayOfWeek,
            startTime: s.startTime,
            endTime: s.endTime,
            type: s.type,
        }))

        return NextResponse.json({
            success: true,
            data: completePlan,
            generated: true,
            scheduleItems: displayScheduleItems,
            // Return adaptive-specific data
            adaptive: {
                metrics: adaptivePlan.metrics,
                adjustments: adaptivePlan.adjustments,
                explanation: adaptivePlan.explanation,
                structuredExplanation: adaptivePlan.structuredExplanation,
                performanceContext: {
                    lastWeekCompletionRate: performance.lastWeekCompletionRate,
                    missedDays: performance.missedDays,
                    burnoutRisk: performance.burnoutRisk,
                    energyLevel: performance.energyLevel,
                    weekdayCompletionRates: performance.weekdayCompletionRates
                }
            }
        })
    } catch (error) {
        console.error('Error generating weekly plan:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to generate weekly plan' },
            { status: 500 }
        )
    }
}

// DELETE /api/weekly-plan - Reset (delete) current week's plan
export async function DELETE(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        const now = new Date()
        const day = now.getDay()
        const daysToSubtract = day === 0 ? 6 : day - 1
        const weekStart = new Date(now)
        weekStart.setDate(now.getDate() - daysToSubtract)
        weekStart.setHours(0, 0, 0, 0)

        // Use range to handle timezone drift
        const rangeStart = new Date(weekStart)
        rangeStart.setDate(rangeStart.getDate() - 1)
        const rangeEnd = new Date(weekStart)
        rangeEnd.setDate(rangeEnd.getDate() + 1)

        // Delete the current week's plan (cascade deletes daily blocks)
        const deleted = await prisma.weeklyPlan.deleteMany({
            where: {
                userId,
                weekStart: {
                    gte: rangeStart,
                    lte: rangeEnd,
                },
            },
        })

        return NextResponse.json({
            success: true,
            deletedCount: deleted.count,
            message: deleted.count > 0
                ? 'Weekly plan reset. Click Regenerate to create a new one.'
                : 'No plan found for current week.',
        })
    } catch (error) {
        console.error('Error deleting weekly plan:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to delete weekly plan' },
            { status: 500 }
        )
    }
}
