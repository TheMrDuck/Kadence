import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { calculateStreak } from '@/lib/streak-calculator'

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

        // If linked to a goal, update the goal's lastWorkedAt and increment streak
        if (goalId) {
            const goal = await prisma.goal.findUnique({ where: { id: goalId } })
            if (goal && goal.userId === userId) {
                const now = new Date()
                const currentTotalMinutes = goal.totalMinutes || 0
                const newTotalMinutes = currentTotalMinutes + duration

                // Calculate progress from totalMinutes
                let progressValue = goal.progressValue
                if (goal.targetValue && goal.targetValue > 0) {
                    const newProgress = Math.min((newTotalMinutes / goal.targetValue) * 100, 100)
                    progressValue = newProgress
                }

                // Use centralized streak calculator for consistency
                const streakData = calculateStreak(goal.lastWorkedAt, goal.currentStreak, goal.longestStreak)

                await prisma.goal.update({
                    where: { id: goalId },
                    data: {
                        lastWorkedAt: now,
                        currentStreak: streakData.currentStreak,
                        longestStreak: streakData.longestStreak,
                        totalMinutes: newTotalMinutes,
                        progressValue,
                    }
                })
            }
        }

        return NextResponse.json({ success: true, data: session })
    } catch (error) {
        console.error('Error creating focus session:', error)
        return NextResponse.json({ success: false, error: 'Failed to create session' }, { status: 500 })
    }
}
