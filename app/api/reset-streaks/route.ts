import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { logAudit } from '@/lib/audit'
import { checkRateLimit, getRateLimitInfo } from '@/lib/rateLimit'

export const dynamic = 'force-dynamic'

/**
 * POST /api/reset-streaks
 * Reset stale daily completion streaks for the authenticated user only.
 * Requires confirmation via `confirm: true` in request body.
 */
export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        const rateLimitKey = `streak-reset:${userId}`
        if (!await checkRateLimit(rateLimitKey, 3, 60 * 60 * 1000)) {
            const info = await getRateLimitInfo(rateLimitKey, 3, 60 * 60 * 1000)
            return NextResponse.json(
                { success: false, error: 'Too many requests. Try again later.' },
                { status: 429, headers: info.headers }
            )
        }

        let body: { confirm?: boolean } = {}
        try {
            body = await request.json()
        } catch {
            // Empty body is fine
        }
        if (!body.confirm) {
            return NextResponse.json(
                { success: false, error: 'Confirmation required. Send { "confirm": true }.' },
                { status: 400 }
            )
        }

        // Reset habit completion status for stale habits
        const habits = await prisma.habit.findMany({
            where: { userId },
            select: { id: true, lastCompletedAt: true, completed: true }
        })

        let resetCount = 0
        const now = new Date()

        for (const habit of habits) {
            if (!habit.completed || !habit.lastCompletedAt) continue
            const lastCompleted = new Date(habit.lastCompletedAt)
            const hoursSince = (now.getTime() - lastCompleted.getTime()) / (1000 * 60 * 60)

            if (hoursSince > 24) {
                await prisma.habit.update({
                    where: { id: habit.id },
                    data: { completed: false }
                })
                resetCount++
            }
        }

        await logAudit({
            userId,
            action: 'UPDATE',
            entity: 'SESSION',
            entityId: userId,
            metadata: { type: 'streak_reset', resetCount }
        })

        return NextResponse.json({
            success: true,
            message: `Reset ${resetCount} stale habits`,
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
