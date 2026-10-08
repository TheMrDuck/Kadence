import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'

/**
 * Strict calendar-date contract: `week` / `weekStart` are absolute calendar
 * dates (`YYYY-MM-DD`), never localized timestamps. Parsed as UTC midnight so
 * the `userId_weekStart` lookup is deterministic in every timezone.
 */
function parseCalendarDate(value: unknown): Date | null {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return null
    }
    const [year, month, day] = value.split('-').map(Number)
    const date = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0))
    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        return null // e.g. 2026-02-30
    }
    return date
}

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const { searchParams } = new URL(request.url)
        const weekParam = searchParams.get('week')

        if (!weekParam) {
            return NextResponse.json(
                { success: false, error: 'week parameter required' },
                { status: 400 }
            )
        }

        const weekStartDate = parseCalendarDate(weekParam)
        if (!weekStartDate) {
            return NextResponse.json(
                { success: false, error: 'week must be a valid calendar date (YYYY-MM-DD)' },
                { status: 400 }
            )
        }

        const reflection = await prisma.weeklyReflection.findUnique({
            where: {
                userId_weekStart: {
                    userId,
                    weekStart: weekStartDate,
                },
            },
        })

        return NextResponse.json({
            success: true,
            data: reflection || null,
        })
    } catch (error) {
        console.error('Error fetching reflection:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to fetch reflection' },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { weekStart, wentWell, improve, focusNext } = body

        if (!weekStart) {
            return NextResponse.json(
                { success: false, error: 'weekStart required' },
                { status: 400 }
            )
        }

        const weekStartDate = parseCalendarDate(weekStart)
        if (!weekStartDate) {
            return NextResponse.json(
                { success: false, error: 'weekStart must be a valid calendar date (YYYY-MM-DD)' },
                { status: 400 }
            )
        }

        const reflection = await prisma.weeklyReflection.upsert({
            where: {
                userId_weekStart: {
                    userId,
                    weekStart: weekStartDate,
                },
            },
            update: {
                wentWell,
                improve,
                focusNext,
            },
            create: {
                userId,
                weekStart: weekStartDate,
                wentWell,
                improve,
                focusNext,
            },
        })

        // At most one WEEKLY_REFLECTION activity event per user + week:
        // only the first save of a given week may log; later saves are no-ops.
        const existingActivity = await prisma.activityLog.findFirst({
            where: {
                userId,
                action: 'WEEKLY_REFLECTION',
                entityId: weekStart,
            },
        })
        if (!existingActivity) {
            await prisma.activityLog.create({
                data: {
                    userId,
                    action: 'WEEKLY_REFLECTION',
                    entityId: weekStart,
                    metadata: { weekStart },
                },
            })
        }

        return NextResponse.json({
            success: true,
            data: reflection,
        })
    } catch (error) {
        console.error('Error saving reflection:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to save reflection' },
            { status: 500 }
        )
    }
}
