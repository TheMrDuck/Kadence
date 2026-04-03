import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { calculateStreak, isCompletedToday, checkAndResetStreak } from '@/lib/streak-calculator'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        // Fetch all learning paths with their streaks
        const learningPaths = await prisma.learningPath.findMany({
            where: {
                userId,
            },
            include: {
                streaks: true,
            },
        })

        // Check and reset streaks if needed (when more than 1 day has passed)
        for (const path of learningPaths) {
            const streak = path.streaks[0]
            if (streak) {
                const resetData = checkAndResetStreak(
                    streak.lastCompletedAt,
                    streak.currentStreak,
                    streak.longestStreak
                )

                if (resetData) {
                    // Reset the streak to 0
                    await prisma.learningStreak.update({
                        where: { id: streak.id },
                        data: {
                            currentStreak: 0,
                        },
                    })
                }
            }
        }

        // Fetch updated data after potential resets
        const updatedLearningPaths = await prisma.learningPath.findMany({
            where: {
                userId,
            },
            include: {
                streaks: true,
            },
        })

        return NextResponse.json({
            success: true,
            data: updatedLearningPaths,
        })
    } catch (error) {
        console.error('Error fetching learning paths:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to fetch learning paths',
            },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { learningPathId, progress } = body

        // Get the learning path and its streak
        const learningPath = await prisma.learningPath.findUnique({
            where: {
                id: learningPathId,
            },
            include: {
                streaks: true,
            },
        })

        if (!learningPath) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Learning path not found',
                },
                { status: 404 }
            )
        }

        // Ownership check
        if (learningPath.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        const streak = learningPath.streaks[0]

        // Check if already completed today
        if (streak && isCompletedToday(streak.lastCompletedAt)) {
            return NextResponse.json({
                success: true,
                data: learningPath,
                message: 'Already completed today',
            })
        }

        // Calculate new streak
        const newStreakData = calculateStreak(
            streak?.lastCompletedAt || null,
            streak?.currentStreak || 0,
            streak?.longestStreak || 0
        )

        // Update or create streak
        const updatedStreak = await prisma.learningStreak.upsert({
            where: {
                userId_learningPathId: {
                    userId,
                    learningPathId,
                },
            },
            update: {
                currentStreak: newStreakData.currentStreak,
                longestStreak: newStreakData.longestStreak,
                lastCompletedAt: newStreakData.lastCompletedAt,
            },
            create: {
                userId,
                learningPathId,
                currentStreak: newStreakData.currentStreak,
                longestStreak: newStreakData.longestStreak,
                lastCompletedAt: newStreakData.lastCompletedAt,
            },
        })

        // Update progress if provided
        if (progress !== undefined) {
            await prisma.learningPath.update({
                where: {
                    id: learningPathId,
                },
                data: {
                    progress,
                },
            })
        }

        return NextResponse.json({
            success: true,
            data: {
                ...learningPath,
                streaks: [updatedStreak],
            },
        })
    } catch (error) {
        console.error('Error updating learning path:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to update learning path',
            },
            { status: 500 }
        )
    }
}
