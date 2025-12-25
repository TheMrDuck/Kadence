import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { calculateStreak, isCompletedToday } from '@/lib/streak-calculator'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const userId = searchParams.get('userId') || 'default-user'

        // Fetch all learning paths with their streaks
        const learningPaths = await prisma.learningPath.findMany({
            where: {
                userId,
            },
            include: {
                streaks: true,
            },
        })

        return NextResponse.json({
            success: true,
            data: learningPaths,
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
        const body = await request.json()
        const { userId = 'default-user', learningPathId, progress } = body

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
