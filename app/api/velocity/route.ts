import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { calculateVelocity, getWeeklySummary } from '@/lib/planner/velocity'

// GET /api/velocity - Get learning velocity and weekly summary
export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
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
