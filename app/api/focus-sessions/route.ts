import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { checkRateLimit, getClientIP } from '@/lib/rateLimit'
import { recordDailyCompletion } from '@/lib/services/streaks'
import { startOfDay } from 'date-fns'

interface FocusSessionData {
    durationMinutes: number
    completed: boolean
}

// GET - Retrieve focus sessions
export async function GET(request: NextRequest) {
    const userId = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '20')
    const goalId = searchParams.get('goalId')

    try {
        const where: Record<string, unknown> = { userId }
        if (goalId) {
            where.tag = goalId
        }

        const sessions = await prisma.focusSession.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            take: limit,
        })

        // Calculate stats
        const totalMinutes = sessions.reduce((sum: number, s: FocusSessionData) => sum + s.durationMinutes, 0)
        const completedSessions = sessions.filter((s: FocusSessionData) => s.completed).length

        return NextResponse.json({
            success: true,
            data: sessions,
            stats: {
                totalSessions: sessions.length,
                totalMinutes,
                completedSessions,
                averageMinutes: sessions.length > 0 ? Math.round(totalMinutes / sessions.length) : 0,
            }
        })
    } catch (error) {
        console.error('Error fetching focus sessions:', error)
        return NextResponse.json({ success: false, error: 'Failed to fetch sessions' }, { status: 500 })
    }
}

// POST - Create a new focus session or track active session
export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { action, duration, goalId, goalName, completed = true, note, deviceId } = body

        // Rate limit: 20 creates per minute
        const ip = getClientIP(request.headers)
        if (!checkRateLimit(`focus-session:${userId}:${ip}`, 20, 60 * 1000)) {
            return NextResponse.json(
                { success: false, error: 'Too many requests. Please try again later.' },
                { status: 429 }
            )
        }

        // Handle start/stop actions for active session tracking
        if (action === 'start') {
            // Mark any previous active sessions from this device as inactive
            if (deviceId) {
                await prisma.focusSession.updateMany({
                    where: { userId, deviceId, isActive: true },
                    data: { isActive: false }
                })
            }
            
            // Create a new active session record
            const session = await prisma.focusSession.create({
                data: {
                    userId,
                    startTime: new Date(),
                    durationMinutes: duration || 25,
                    completed: false,
                    deviceId,
                    isActive: true,
                    tag: goalId || null,
                }
            })
            
            return NextResponse.json({ success: true, data: { sessionId: session.id, action: 'started' } })
        }

        if (action === 'stop') {
            // Mark active session from this device as stopped
            if (deviceId) {
                await prisma.focusSession.updateMany({
                    where: { userId, deviceId, isActive: true },
                    data: { isActive: false }
                })
            }
            
            return NextResponse.json({ success: true, action: 'stopped' })
        }

        // Original session creation logic
        if (!duration || duration < 1) {
            return NextResponse.json({ success: false, error: 'Invalid duration' }, { status: 400 })
        }

        if (duration > 480) {
            return NextResponse.json({ success: false, error: 'Duration cannot exceed 480 minutes (8 hours)' }, { status: 400 })
        }

        const { dailyBlockId } = body

        const session = await prisma.focusSession.create({
            data: {
                userId,
                startTime: new Date(Date.now() - duration * 60 * 1000), // Calculate start time
                endTime: new Date(),
                durationMinutes: duration,
                completed,
                tag: goalId || (goalName ? goalName : null),
                note: note || null,
                isActive: false,
                dailyBlockId: dailyBlockId || null,
            }
        })

        // If linked to a daily block, update actualMinutes and mark completed
        if (dailyBlockId) {
            const block = await prisma.dailyBlock.findUnique({
                where: { id: dailyBlockId },
                include: { weeklyPlan: true, goal: true },
            })
            if (block && block.goal?.userId === userId) {
                await prisma.dailyBlock.update({
                    where: { id: dailyBlockId },
                    data: {
                        actualMinutes: duration,
                        isCompleted: true,
                        completedAt: new Date(),
                        completedDayOfWeek: new Date().toLocaleDateString('en-US', { weekday: 'long' }),
                    },
                })

                // Mark all subtasks as completed for this block
                if (block.goalId) {
                    const subGoals = await prisma.subGoal.findMany({
                        where: { goalId: block.goalId },
                    })
                    for (const sg of subGoals) {
                        await prisma.dailyBlockSubGoal.upsert({
                            where: { dailyBlockId_subGoalId: { dailyBlockId, subGoalId: sg.id } },
                            update: { isCompleted: true, completedAt: new Date() },
                            create: { dailyBlockId, subGoalId: sg.id, isCompleted: true, completedAt: new Date() },
                        })
                        // Also update legacy per-goal completion field for UI compatibility
                        await prisma.subGoal.update({
                            where: { id: sg.id },
                            data: { isCompleted: true, completedAt: new Date() },
                        })
                    }
                }

                // Recalculate weekly plan actualHours
                if (block.weeklyPlan) {
                    const allBlocks = await prisma.dailyBlock.findMany({
                        where: { weeklyPlanId: block.weeklyPlanId },
                    })
                    const completedMinutes = allBlocks
                        .map(b => b.id === dailyBlockId ? duration : (b.actualMinutes || 0))
                        .reduce((sum, m) => sum + m, 0)
                    await prisma.weeklyPlan.update({
                        where: { id: block.weeklyPlanId },
                        data: { actualHours: completedMinutes / 60 },
                    })
                }
            }
        }

        // No block linked — find/create one and record streak
        if (!dailyBlockId && goalId) {
            const today = startOfDay(new Date())
            const todayDayOfWeek = new Date().toLocaleDateString('en-US', { weekday: 'long' })
            const firstCompletionTime = new Date().toTimeString().slice(0, 5)

            // Find the user's active weekly plan
            const activePlan = await prisma.weeklyPlan.findFirst({
                where: { userId, status: 'ACTIVE' },
                orderBy: { createdAt: 'desc' },
            })

            if (activePlan) {
                // Check if there's already a block for today + this goal
                const existingBlock = await prisma.dailyBlock.findFirst({
                    where: {
                        weeklyPlanId: activePlan.id,
                        goalId,
                        date: today,
                    },
                })

                if (existingBlock) {
                    // Update existing block
                    await prisma.dailyBlock.update({
                        where: { id: existingBlock.id },
                        data: {
                            actualMinutes: (existingBlock.actualMinutes || 0) + duration,
                            isCompleted: true,
                            completedAt: new Date(),
                            completedDayOfWeek: todayDayOfWeek,
                        },
                    })
                } else {
                    // Get max order for today
                    const maxOrder = await prisma.dailyBlock.findFirst({
                        where: { weeklyPlanId: activePlan.id, dayOfWeek: todayDayOfWeek },
                        orderBy: { order: 'desc' },
                        select: { order: true },
                    })

                    // Auto-create a focus session block
                    await prisma.dailyBlock.create({
                        data: {
                            weeklyPlanId: activePlan.id,
                            goalId,
                            date: today,
                            dayOfWeek: todayDayOfWeek,
                            order: (maxOrder?.order ?? -1) + 1,
                            plannedMinutes: Math.max(1, duration),
                            actualMinutes: Math.max(1, duration),
                            blockType: 'SECONDARY',
                            isCompleted: true,
                            completedAt: new Date(),
                            completedDayOfWeek: todayDayOfWeek,
                        },
                    })
                }

                // Recalculate weekly plan actualHours
                const allBlocks = await prisma.dailyBlock.findMany({
                    where: { weeklyPlanId: activePlan.id },
                    include: { goal: { select: { type: true } } },
                })
                const completedMinutes = allBlocks
                    .filter(b => b.isCompleted)
                    .reduce((sum, b) => sum + (b.actualMinutes || b.plannedMinutes), 0)
                await prisma.weeklyPlan.update({
                    where: { id: activePlan.id },
                    data: { actualHours: completedMinutes / 60 },
                })

                // Record daily completion for streak tracking
                const todayBlocks = allBlocks.filter(b => {
                    const blockDate = new Date(b.date)
                    return blockDate.getTime() === today.getTime()
                })
                const tasksCompleted = todayBlocks.filter(b => b.isCompleted).length
                const totalTasks = todayBlocks.length
                const categoriesAttempted = [...new Set(todayBlocks.map(b => b.goal?.type).filter(Boolean))] as string[]
                const totalMinutesWorked = todayBlocks.reduce((sum, b) => sum + (b.actualMinutes || 0), 0)

                await recordDailyCompletion(
                    userId,
                    tasksCompleted,
                    totalTasks,
                    categoriesAttempted,
                    firstCompletionTime,
                    totalMinutesWorked
                )
            } else {
                // No active plan — still record streak for free focus sessions
                await recordDailyCompletion(
                    userId,
                    1,
                    1,
                    [],
                    firstCompletionTime,
                    duration
                )
            }
        } else if (!dailyBlockId && !goalId) {
            // Free focus session with no goal — still count for streak
            const firstCompletionTime = new Date().toTimeString().slice(0, 5)
            await recordDailyCompletion(
                userId,
                1,
                1,
                [],
                firstCompletionTime,
                duration
            )
        }

        // If linked to a goal, update totalMinutes and session count
        if (goalId) {
            const goal = await prisma.goal.findUnique({ where: { id: goalId } })
            if (goal && goal.userId === userId) {
                const currentTotalMinutes = goal.totalMinutes || 0
                const newTotalMinutes = currentTotalMinutes + duration

                // Calculate progress from totalMinutes
                let progressValue = goal.progressValue
                if (goal.progressType === 'ARTIFACTS' && goal.targetValue && goal.targetValue > 0) {
                    // ARTIFACTS goals: progress is updated via markGoalWorked, not time-based
                } else if (goal.estimatedMinutes && goal.estimatedMinutes > 0) {
                    const newProgress = Math.min((newTotalMinutes / goal.estimatedMinutes) * 100, 100)
                    progressValue = newProgress
                }

                const updateData: Record<string, unknown> = {
                    totalSessionsCompleted: { increment: 1 },
                    totalMinutes: newTotalMinutes,
                    progressValue,
                }

                // Detect underestimated goal: user studied more than estimated
                if (goal.estimatedMinutes > 0 && newTotalMinutes > goal.estimatedMinutes * 1.2 && goal.status === 'ACTIVE') {
                    updateData.isUnderestimated = true
                }

                await prisma.goal.update({
                    where: { id: goalId },
                    data: updateData,
                })
            }
        }

        return NextResponse.json({ success: true, data: session })
    } catch (error) {
        console.error('Error creating focus session:', error)
        return NextResponse.json({ success: false, error: 'Failed to create session' }, { status: 500 })
    }
}
