import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireUser, handleApiError, successResponse } from '@/lib/api-helpers'
import { calculateStreak, isCompletedToday, checkAndResetStreak } from '@/lib/streak-calculator'
import { AuthorizationError } from '@/lib/api-errors'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireUser()

        let task = await prisma.trackableItem.findFirst({
            where: {
                userId,
                type: 'DAILY_TASK',
                name: 'Renshuu UI Translation (10 sentences)'
            },
            include: { streak: true, progressLogs: { orderBy: { createdAt: 'desc' }, take: 1 } }
        })

        if (!task) {
            task = await prisma.trackableItem.create({
                data: {
                    userId,
                    type: 'DAILY_TASK',
                    name: 'Renshuu UI Translation (10 sentences)',
                    targetValue: 10,
                    unit: 'sentences',
                },
                include: { streak: true, progressLogs: true }
            })
        }

        const streak = task.streak
        let completedToday = false

        if (streak) {
            const resetData = checkAndResetStreak(
                streak.lastCompletedAt,
                streak.currentStreak,
                streak.longestStreak
            )

            if (resetData) {
                await prisma.trackableStreak.update({
                    where: { id: streak.id },
                    data: { currentStreak: 0 }
                })
                streak.currentStreak = 0
            } else {
                completedToday = isCompletedToday(streak.lastCompletedAt)
            }
        }

        const legacyTask = {
            id: task.id,
            name: task.name,
            targetSentences: task.targetValue || 10,
            completedToday,
            currentStreak: streak?.currentStreak || 0,
            longestStreak: streak?.longestStreak || 0,
            lastCompletedAt: streak?.lastCompletedAt || null,
        }

        return successResponse({ data: legacyTask })
    } catch (error) {
        return handleApiError(error)
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireUser()

        const task = await prisma.trackableItem.findFirst({
            where: {
                userId,
                type: 'DAILY_TASK',
            },
            include: { streak: true }
        })

        if (!task) {
            return handleApiError(new Error('Translation task not found'))
        }

        await prisma.trackableLog.create({
            data: {
                trackableItemId: task.id,
                value: task.targetValue || 10,
                note: 'Completed daily translation task'
            }
        })

        const now = new Date()
        const streak = task.streak

        if (streak) {
            const streakUpdates = calculateStreak(
                streak.lastCompletedAt,
                streak.currentStreak,
                streak.longestStreak
            )

            await prisma.trackableStreak.update({
                where: { id: streak.id },
                data: streakUpdates
            })
        } else {
             await prisma.trackableStreak.create({
                 data: {
                     trackableItemId: task.id,
                     userId,
                     currentStreak: 1,
                     longestStreak: 1,
                 }
             })
        }

        return successResponse({ message: 'Task marked as completed' })
    } catch (error) {
        return handleApiError(error)
    }
}
