import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { calculateStreak, isCompletedToday, checkAndResetStreak } from '@/lib/streak-calculator'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        // Fetch the translation task
        let translationTask = await prisma.translationTask.findFirst({
            where: {
                userId,
            },
        })

        if (!translationTask) {
            return NextResponse.json({
                success: true,
                data: null,
            })
        }

        // Check if streak needs to be reset (when more than 1 day has passed)
        const resetData = checkAndResetStreak(
            translationTask.lastCompletedAt,
            translationTask.currentStreak,
            translationTask.longestStreak
        )

        if (resetData) {
            // Reset the streak to 0
            translationTask = await prisma.translationTask.update({
                where: { id: translationTask.id },
                data: {
                    currentStreak: 0,
                },
            })
        }

        // Check if task needs daily reset
        if (translationTask.lastCompletedAt) {
            const completedToday = isCompletedToday(translationTask.lastCompletedAt)

            if (!completedToday && translationTask.isCompleted) {
                // Reset the task for today
                translationTask = await prisma.translationTask.update({
                    where: {
                        id: translationTask.id,
                    },
                    data: {
                        isCompleted: false,
                        completedAt: null,
                    },
                })
            }
        }

        return NextResponse.json({
            success: true,
            data: translationTask,
        })
    } catch (error) {
        console.error('Error fetching translation task:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to fetch translation task',
            },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { taskId } = body

        // Get the translation task
        const task = await prisma.translationTask.findUnique({
            where: {
                id: taskId,
            },
        })

        if (!task) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Translation task not found',
                },
                { status: 404 }
            )
        }

        // Ownership check - verify user owns this task
        if (task.userId !== userId) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Unauthorized',
                },
                { status: 403 }
            )
        }

        // Check if already completed today
        if (isCompletedToday(task.lastCompletedAt)) {
            return NextResponse.json({
                success: true,
                data: task,
                message: 'Already completed today',
            })
        }

        // Calculate new streak
        const newStreakData = calculateStreak(
            task.lastCompletedAt,
            task.currentStreak,
            task.longestStreak
        )

        // Update task
        const updatedTask = await prisma.translationTask.update({
            where: {
                id: taskId,
            },
            data: {
                isCompleted: true,
                completedAt: new Date(),
                currentStreak: newStreakData.currentStreak,
                longestStreak: newStreakData.longestStreak,
                lastCompletedAt: newStreakData.lastCompletedAt,
            },
        })

        return NextResponse.json({
            success: true,
            data: updatedTask,
        })
    } catch (error) {
        console.error('Error completing translation task:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to complete translation task',
            },
            { status: 500 }
        )
    }
}
