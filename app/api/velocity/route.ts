import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { calculateVelocity, getWeeklySummary } from '@/lib/planner/velocity'
import { checkRateLimit, getRateLimitInfo, getClientIP } from '@/lib/rateLimit'

// GET /api/velocity - Get learning velocity and weekly summary
export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        // Rate limit: 30 requests per minute per user
        const ip = getClientIP(request.headers)
        const rateLimitKey = `velocity:${userId}:${ip}`
        if (!await checkRateLimit(rateLimitKey, 30, 60 * 1000)) {
            const { headers } = await getRateLimitInfo(rateLimitKey, 30, 60 * 1000)
            return NextResponse.json(
                { success: false, error: 'Too many requests. Please try again later.' },
                { status: 429, headers }
            )
        }

        const { searchParams } = new URL(request.url)
        const weekParam = searchParams.get('week')
        const period = searchParams.get('period') as 'week' | 'month' | null

        let weekStart: Date | undefined
        if (weekParam) {
            weekStart = new Date(weekParam)
        }

        const [velocity, weeklySummary] = await Promise.all([
            calculateVelocity(userId, period || undefined),
            getWeeklySummary(userId, weekStart),
        ])

        return NextResponse.json({
            success: true,
            data: {
                velocity,
                weeklySummary,
            },
        })
    } catch (error) {
        console.error('Error calculating velocity:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to calculate velocity' },
            { status: 500 }
        )
    }
}
