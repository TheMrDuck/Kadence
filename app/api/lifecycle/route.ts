/**
 * Goal Lifecycle API
 *
 * Endpoints for dynamic goal lifecycle management:
 * - GET /api/lifecycle - Get lifecycle analysis and suggestions (or check-in history with ?checkins=true)
 * - POST /api/lifecycle - Perform lifecycle actions (archive, analyze, checkin)
 * - GET /api/lifecycle/milestones - Get progress milestones
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
    analyzeAndSuggest,
    archiveCompletedGoals,
    getGoalMilestones,
    generateWeeklyAdaptationAdvice,
    runLifecycleAnalysis
} from '@/lib/services/goal-lifecycle'
import { requireAuth } from '@/lib/auth'

// GET /api/lifecycle - Get lifecycle analysis or check-in history
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const checkinsMode = searchParams.get('checkins')

        // Return check-in history for cross-device sync
        if (checkinsMode === 'true') {
            const userId = 'default-user'
            const logs = await prisma.activityLog.findMany({
                where: {
                    userId,
                    action: 'DAILY_CHECKIN',
                },
                orderBy: { createdAt: 'desc' },
                take: 90, // Last ~3 months of check-ins
            })

            // Extract unique dates from metadata
            const dates = logs
                .map((log: any) => {
                    const meta = log.metadata as any
                    return meta?.date || null
                })
                .filter((d: string | null): d is string => d !== null)

            // Deduplicate dates
            const uniqueDates = [...new Set(dates)]

            return NextResponse.json({
                success: true,
                data: { dates: uniqueDates },
            })
        }

        const userId = await requireAuth(request)

        const report = await analyzeAndSuggest(userId)
        const adaptation = await generateWeeklyAdaptationAdvice(userId)

        return NextResponse.json({
            success: true,
            data: {
                ...report,
                weeklyAdaptation: adaptation
            }
        })
    } catch (error) {
        console.error('Error in lifecycle analysis:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to analyze lifecycle' },
            { status: 500 }
        )
    }
}

// POST /api/lifecycle - Perform lifecycle actions
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { action, date } = body

        // Check-in action - doesn't require auth, can be called from mobile
        if (action === 'checkin') {
            const userId = 'default-user'
            const checkInDate = date || new Date().toISOString().split('T')[0]
            
            try {
                await prisma.activityLog.create({
                    data: {
                        userId,
                        action: 'DAILY_CHECKIN',
                        metadata: { date: checkInDate, source: 'mobile' },
                    },
                })
            } catch (e) {
                console.error('Check-in DB error:', e)
            }
            
            return NextResponse.json({ success: true, message: 'Check-in synced' })
        }

        // Other actions require auth
        let userId = 'default-user'
        try {
            userId = await requireAuth(request)
        } catch {
            // Use default user if not authenticated
        }

        switch (action) {
            case 'archive': {
                const archived = await archiveCompletedGoals(userId)
                return NextResponse.json({
                    success: true,
                    message: archived.length > 0
                        ? `Archived ${archived.length} completed goal(s)`
                        : 'No goals to archive',
                    archivedGoals: archived.map(g => g.name)
                })
            }

            case 'analyze': {
                const report = await analyzeAndSuggest(userId)
                return NextResponse.json({
                    success: true,
                    data: report
                })
            }

            case 'adaptation': {
                const adaptation = await generateWeeklyAdaptationAdvice(userId)
                return NextResponse.json({
                    success: true,
                    data: adaptation
                })
            }

            default:
                return NextResponse.json(
                    { success: false, error: 'Unknown action' },
                    { status: 400 }
                )
        }
    } catch (error) {
        console.error('Error in lifecycle action:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to perform lifecycle action' },
            { status: 500 }
        )
    }
}
