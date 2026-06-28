import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireUser, handleApiError, successResponse } from '@/lib/api-helpers'
import { calculateStreak, isCompletedToday, checkAndResetStreak } from '@/lib/streak-calculator'
import { ValidationError, AuthorizationError } from '@/lib/api-errors'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireUser()

        const courses = await prisma.trackableItem.findMany({
            where: {
                userId,
                type: 'COURSE',
            },
            include: {
                streak: true,
                progressLogs: {
                    orderBy: { createdAt: 'desc' },
                    take: 1
                }
            },
        })

        // Check and reset streaks
        for (const course of courses) {
            const streak = course.streak
            if (streak) {
                const resetData = checkAndResetStreak(
                    streak.lastCompletedAt,
                    streak.currentStreak,
                    streak.longestStreak,
                )

                if (resetData) {
                    await prisma.trackableStreak.update({
                        where: { id: streak.id },
                        data: { currentStreak: 0 }
                    })
                    streak.currentStreak = 0
                }
            }
        }

        const formattedData = courses.map(course => {
            const streak = course.streak
            const progress = course.progressLogs.length > 0 ? course.progressLogs[0].value : 0

            return {
                id: course.id,
                name: course.name,
                platform: course.platform || 'Platform',
                progress,
                totalModules: course.targetValue || 0,
                completedModules: (course.metadata as any)?.completedModules || 0,
                courseUrl: course.url,
                createdAt: course.createdAt,
                updatedAt: course.updatedAt,
                streaks: streak ? [{
                    id: streak.id,
                    currentStreak: streak.currentStreak,
                    longestStreak: streak.longestStreak,
                    lastCompletedAt: streak.lastCompletedAt,
                    completedToday: isCompletedToday(streak.lastCompletedAt)
                }] : []
            }
        })

        return successResponse({ data: formattedData })
    } catch (error) {
        return handleApiError(error)
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireUser()
        const { courseId, completedModules, progress } = await request.json()

        if (!courseId) {
            throw new ValidationError('courseId is required')
        }

        const trackable = await prisma.trackableItem.findUnique({
            where: { id: courseId },
            include: { streak: true }
        })

        if (!trackable) {
            throw new ValidationError('Course not found')
        }

        if (trackable.userId !== userId) {
            throw new AuthorizationError()
        }

        let newProgress = progress
        if (completedModules !== undefined && trackable.targetValue) {
             newProgress = Math.round((completedModules / trackable.targetValue) * 100)

             // Update metadata for completed modules
             const metadata = (trackable.metadata as any) || {}
             metadata.completedModules = completedModules

             await prisma.trackableItem.update({
                 where: { id: courseId },
                 data: { metadata }
             })
        }

        if (newProgress !== undefined) {
             await prisma.trackableLog.create({
                 data: {
                     trackableItemId: courseId,
                     value: newProgress,
                 }
             })
        }

        const now = new Date()
        const streak = trackable.streak

        if (streak) {
             const streakUpdates = calculateStreak(
                streak.lastCompletedAt,
                streak.currentStreak,
                streak.longestStreak,
            )

            await prisma.trackableStreak.update({
                where: { id: streak.id },
                data: streakUpdates
            })
        } else {
             await prisma.trackableStreak.create({
                 data: {
                     trackableItemId: courseId,
                     userId,
                     currentStreak: 1,
                     longestStreak: 1,
                 }
             })
        }

        return successResponse({ message: 'Progress updated' })
    } catch (error) {
        return handleApiError(error)
    }
}
