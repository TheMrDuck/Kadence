import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        // Get the global streak record
        const globalStreak = await prisma.globalStreak.upsert({
            where: { userId },
            update: { lastUpdatedAt: new Date() },
            create: { userId, currentStreak: 0, longestStreak: 0 },
        })

        return NextResponse.json({
            success: true,
            data: {
                currentStreak: globalStreak.currentStreak,
                longestStreak: globalStreak.longestStreak,
                activitiesCompleted: 0,
                totalActivities: 0,
                weeklySummary: [],
            },
        })
    } catch (error) {
        console.error('Error fetching global streak:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to fetch global streak',
            },
            { status: 500 }
        )
    }
}
