import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { calculateStreak, isCompletedToday, checkAndResetStreak } from '@/lib/streak-calculator'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        // Fetch all technical courses with their streaks
        const courses = await prisma.technicalCourse.findMany({
            where: {
                userId,
            },
            include: {
                streaks: true,
                progressRecords: {
                    orderBy: {
                        completedAt: 'desc',
                    },
                    take: 10,
                },
            },
        })

        // Check and reset streaks if needed (when more than 1 day has passed)
        for (const course of courses) {
            const streak = course.streaks[0]
            if (streak) {
                const resetData = checkAndResetStreak(
                    streak.lastCompletedAt,
                    streak.currentStreak,
                    streak.longestStreak
                )

                if (resetData) {
                    // Reset the streak to 0
                    await prisma.technicalCourseStreak.update({
                        where: { id: streak.id },
                        data: {
                            currentStreak: 0,
                        },
                    })
                }
            }
        }

        // Fetch updated data after potential resets
        const updatedCourses = await prisma.technicalCourse.findMany({
            where: {
                userId,
            },
            include: {
                streaks: true,
                progressRecords: {
                    orderBy: {
                        completedAt: 'desc',
                    },
                    take: 10,
                },
            },
        })

        return NextResponse.json({
            success: true,
            data: updatedCourses,
        })
    } catch (error) {
        console.error('Error fetching technical courses:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to fetch technical courses',
            },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { technicalCourseId, progress } = body

        // Get the technical course and its streak
        const course = await prisma.technicalCourse.findUnique({
            where: {
                id: technicalCourseId,
            },
            include: {
                streaks: true,
            },
        })

        if (!course) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Technical course not found',
                },
                { status: 404 }
            )
        }

        // Ownership check - verify user owns this course
        if (course.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        const streak = course.streaks[0]

        // Check if already completed today
        if (streak && isCompletedToday(streak.lastCompletedAt)) {
            return NextResponse.json({
                success: true,
                data: course,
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
        const updatedStreak = await prisma.technicalCourseStreak.upsert({
            where: {
                userId_technicalCourseId: {
                    userId,
                    technicalCourseId,
                },
            },
            update: {
                currentStreak: newStreakData.currentStreak,
                longestStreak: newStreakData.longestStreak,
                lastCompletedAt: newStreakData.lastCompletedAt,
            },
            create: {
                userId,
                technicalCourseId,
                currentStreak: newStreakData.currentStreak,
                longestStreak: newStreakData.longestStreak,
                lastCompletedAt: newStreakData.lastCompletedAt,
            },
        })

        // Update progress if provided
        let updatedCourse = course
        if (progress !== undefined) {
            updatedCourse = await prisma.technicalCourse.update({
                where: {
                    id: technicalCourseId,
                },
                data: {
                    progress,
                },
                include: {
                    streaks: true,
                },
            })

            // Record progress history
            await prisma.technicalCourseProgress.create({
                data: {
                    userId,
                    technicalCourseId,
                    progressSnapshot: progress,
                },
            })
        }

        return NextResponse.json({
            success: true,
            data: {
                ...updatedCourse,
                streaks: [updatedStreak],
            },
        })
    } catch (error) {
        console.error('Error updating technical course:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to update technical course',
            },
            { status: 500 }
        )
    }
}
