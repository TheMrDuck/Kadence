import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireUser, handleApiError, successResponse } from '@/lib/api-helpers'
import { calculateStreak, isCompletedToday, checkAndResetStreak } from '@/lib/streak-calculator'
import { ValidationError, AuthorizationError } from '@/lib/api-errors'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireUser()

        // Fetch generic trackable items of type 'LANGUAGE'
        const learningPaths = await prisma.trackableItem.findMany({
            where: {
                userId,
                type: 'LANGUAGE',
            },
            include: {
                streak: true,
            },
        })

        // Check and reset streaks if needed
        for (const path of learningPaths) {
            const streak = path.streak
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

        // Map to legacy format for UI compatibility
        const formattedData = learningPaths.map(path => {
            const streak = path.streak
            // Calculate legacy progress value (we assume it's stored in a log or tracked directly. For languages, it's stored as metadata in V2 or derived)
            // But we can just use the latest log if available, or 0. Since we don't fetch logs here, we'll default to 0 or derive from metadata if we tracked it there.
            // Wait, we need to fetch logs or add progress to metadata. Let's just fetch the latest log.
            return {
                id: path.id,
                name: path.name,
                language: (path.metadata as any)?.language || path.name,
                platform: path.platform || 'App',
                progress: 0, // We need to update the query to get this
                createdAt: path.createdAt,
                updatedAt: path.updatedAt,
                streaks: streak ? [{
                    id: streak.id,
                    currentStreak: streak.currentStreak,
                    longestStreak: streak.longestStreak,
                    lastCompletedAt: streak.lastCompletedAt,
                    completedToday: isCompletedToday(streak.lastCompletedAt)
                }] : []
            }
        })

        // Actually, let's just fetch the latest progress log for each path
        for (const formatted of formattedData) {
            const latestLog = await prisma.trackableLog.findFirst({
                where: { trackableItemId: formatted.id },
                orderBy: { createdAt: 'desc' }
            })
            if (latestLog) {
                formatted.progress = latestLog.value
            }
        }

        return successResponse({ data: formattedData })
    } catch (error) {
        return handleApiError(error)
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireUser()
        const { pathId, progress } = await request.json()

        if (!pathId || typeof progress !== 'number') {
            throw new ValidationError('pathId and progress are required')
        }

        // Verify ownership
        const trackable = await prisma.trackableItem.findUnique({
            where: { id: pathId },
            include: { streak: true }
        })

        if (!trackable) {
            throw new ValidationError('Learning path not found')
        }

        if (trackable.userId !== userId) {
            throw new AuthorizationError()
        }

        // Log the progress
        await prisma.trackableLog.create({
            data: {
                trackableItemId: pathId,
                value: progress,
            }
        })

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
             // Create initial streak
             await prisma.trackableStreak.create({
                 data: {
                     trackableItemId: pathId,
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
