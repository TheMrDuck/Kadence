import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { differenceInDays, startOfDay } from 'date-fns'
import { requireAuth } from '@/lib/auth'
import { logAudit } from '@/lib/audit'
import { checkRateLimit, getRateLimitInfo } from '@/lib/rateLimit'

export const dynamic = 'force-dynamic'

/**
 * POST /api/reset-streaks
 * Reset stale streaks for the authenticated user only.
 * Requires confirmation via `confirm: true` in request body.
 * Rate limited to prevent abuse.
 */
export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        // Rate limit: 3 resets per hour per user
        const rateLimitKey = `streak-reset:${userId}`
        if (!checkRateLimit(rateLimitKey, 3, 60 * 60 * 1000)) {
            const info = getRateLimitInfo(rateLimitKey, 3, 60 * 60 * 1000)
            return NextResponse.json(
                { success: false, error: 'Too many requests. Try again later.' },
                { status: 429, headers: info.headers }
            )
        }

        // Require explicit confirmation
        let body: { confirm?: boolean } = {}
        try {
            body = await request.json()
        } catch {
            // Empty body is fine — just means no confirmation
        }
        if (!body.confirm) {
            return NextResponse.json(
                { success: false, error: 'Confirmation required. Send { "confirm": true }.' },
                { status: 400 }
            )
        }

        const now = startOfDay(new Date())
        let resetCount = 0

        // Reset Goal streaks (own data only)
        const goals = await prisma.goal.findMany({
            where: { userId, status: 'ACTIVE' },
            select: { id: true, lastWorkedAt: true, currentStreak: true }
        })

        for (const goal of goals) {
            if (!goal.lastWorkedAt || goal.currentStreak === 0) continue

            const lastWorked = startOfDay(new Date(goal.lastWorkedAt))
            const daysSince = differenceInDays(now, lastWorked)

            if (daysSince > 1) {
                await prisma.goal.update({
                    where: { id: goal.id },
                    data: { currentStreak: 0 }
                })
                resetCount++
            }
        }

        // Reset SubGoal streaks (own data only)
        const subGoals = await prisma.subGoal.findMany({
            where: { goal: { userId } },
            select: { id: true, lastCompletedAt: true, currentStreak: true }
        })

        for (const subGoal of subGoals) {
            if (!subGoal.lastCompletedAt || subGoal.currentStreak === 0) continue

            const lastCompleted = startOfDay(new Date(subGoal.lastCompletedAt))
            const daysSince = differenceInDays(now, lastCompleted)

            if (daysSince > 1) {
                await prisma.subGoal.update({
                    where: { id: subGoal.id },
                    data: { currentStreak: 0 }
                })
                resetCount++
            }
        }

        // Reset TechnicalCourse streaks (own data only)
        const courses = await prisma.technicalCourse.findMany({
            where: { userId },
            include: { streaks: true }
        })

        for (const course of courses) {
            const streak = course.streaks[0]
            if (!streak || streak.currentStreak === 0) continue

            const lastCompleted = streak.lastCompletedAt ? startOfDay(new Date(streak.lastCompletedAt)) : null
            if (!lastCompleted) continue

            const daysSince = differenceInDays(now, lastCompleted)

            if (daysSince > 1) {
                await prisma.technicalCourseStreak.update({
                    where: { id: streak.id },
                    data: { currentStreak: 0 }
                })
                resetCount++
            }
        }

        // Reset LearningPath streaks (own data only)
        const paths = await prisma.learningPath.findMany({
            where: { userId },
            include: { streaks: true }
        })

        for (const path of paths) {
            const streak = path.streaks[0]
            if (!streak || streak.currentStreak === 0) continue

            const lastCompleted = streak.lastCompletedAt ? startOfDay(new Date(streak.lastCompletedAt)) : null
            if (!lastCompleted) continue

            const daysSince = differenceInDays(now, lastCompleted)

            if (daysSince > 1) {
                await prisma.learningStreak.update({
                    where: { id: streak.id },
                    data: { currentStreak: 0 }
                })
                resetCount++
            }
        }

        // Reset Habit streaks (own data only)
        const habits = await prisma.habit.findMany({
            where: { userId },
            select: { id: true, lastCompletedAt: true, currentStreak: true }
        })

        for (const habit of habits) {
            if (!habit.lastCompletedAt || habit.currentStreak === 0) continue

            const lastCompleted = startOfDay(new Date(habit.lastCompletedAt))
            const daysSince = differenceInDays(now, lastCompleted)

            if (daysSince > 1) {
                await prisma.habit.update({
                    where: { id: habit.id },
                    data: { currentStreak: 0 }
                })
                resetCount++
            }
        }

        // Audit log
        await logAudit({
            userId,
            action: 'UPDATE',
            entity: 'SESSION',
            entityId: userId,
            metadata: { type: 'streak_reset', resetCount }
        })

        return NextResponse.json({
            success: true,
            message: `Reset ${resetCount} stale streaks`,
            details: { resetCount }
        })
    } catch (error) {
        console.error('Error resetting streaks:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to reset streaks' },
            { status: 500 }
        )
    }
}
