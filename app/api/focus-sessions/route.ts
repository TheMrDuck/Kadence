import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'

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
            }
        })

        // If linked to a goal, update the goal's lastWorkedAt and increment streak
        if (goalId) {
            const goal = await prisma.goal.findUnique({ where: { id: goalId } })
            if (goal) {
                const now = new Date()
                const lastWorked = goal.lastWorkedAt
                const isConsecutiveDay = lastWorked &&
                    (now.getTime() - lastWorked.getTime()) < 48 * 60 * 60 * 1000

                // Calculate new total minutes
                const currentTotalMinutes = goal.totalMinutes || 0
                const newTotalMinutes = currentTotalMinutes + duration

                // Calculate progress from totalMinutes
                // If targetValue is set and represents total minutes needed
                let progressValue = goal.progressValue
                if (goal.targetValue && goal.targetValue > 0) {
                    const newProgress = Math.min((newTotalMinutes / goal.targetValue) * 100, 100)
                    progressValue = newProgress
                }

                await prisma.goal.update({
                    where: { id: goalId },
                    data: {
                        lastWorkedAt: now,
                        currentStreak: isConsecutiveDay ? goal.currentStreak + 1 : 1,
                        longestStreak: Math.max(
                            goal.longestStreak,
                            isConsecutiveDay ? goal.currentStreak + 1 : 1
                        ),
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
