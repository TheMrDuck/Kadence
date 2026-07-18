import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { differenceInDays, startOfDay } from 'date-fns'
import { requireAuth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        const now = startOfDay(new Date())

        // Fetch all deadlines
        const deadlines = await prisma.deadline.findMany({
            where: {
                userId,
            },
            orderBy: {
                dueDate: 'asc',
            },
        })

        // Calculate countdown for each deadline
        const deadlinesWithCountdown = deadlines.map((deadline) => {
            const daysUntil = differenceInDays(new Date(deadline.dueDate), now)
            return {
                ...deadline,
                daysUntil: daysUntil >= 0 ? daysUntil : 0,
            }
        })

        // Determine if section should be hidden
        // Hide only if ALL deadlines are in the past
        let hideSection = false
        if (deadlines.length > 0) {
            const allDeadlinesPast = deadlines.every((deadline) => {
                return new Date(deadline.dueDate) < now
            })
            hideSection = allDeadlinesPast
        }

        return NextResponse.json({
            success: true,
            data: {
                deadlines: deadlinesWithCountdown,
                hideSection,
            },
        })
    } catch (error) {
        console.error('Error fetching deadlines:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to fetch deadlines',
            },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { name, dueDate, deadlineType = 'mid' } = body

        if (!name || !dueDate) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Name and due date are required',
                },
                { status: 400 }
            )
        }

        const deadline = await prisma.deadline.create({
            data: {
                userId,
                name,
                dueDate: new Date(dueDate),
                deadlineType,
            },
        })

        return NextResponse.json({
            success: true,
            data: deadline,
        })
    } catch (error) {
        console.error('Error creating deadline:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to create deadline',
            },
            { status: 500 }
        )
    }
}

// PUT - Update deadline (edit)
export async function PUT(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { deadlineId, name, dueDate, deadlineType } = body

        if (!deadlineId) {
            return NextResponse.json(
                { success: false, error: 'deadlineId is required' },
                { status: 400 }
            )
        }

        // Verify ownership
        const deadline = await prisma.deadline.findUnique({ where: { id: deadlineId } })
        if (!deadline) {
            return NextResponse.json(
                { success: false, error: 'Deadline not found' },
                { status: 404 }
            )
        }

        if (deadline.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        // Update with new values (partial update)
        const updateData: any = {}
        if (name !== undefined) updateData.name = name
        if (dueDate !== undefined) updateData.dueDate = new Date(dueDate)
        if (deadlineType !== undefined) updateData.deadlineType = deadlineType

        const updated = await prisma.deadline.update({
            where: { id: deadlineId },
            data: updateData,
        })

        return NextResponse.json({
            success: true,
            data: updated,
        })
    } catch (error) {
        console.error('Error updating deadline:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to update deadline' },
            { status: 500 }
        )
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { deadlineId, isCompleted } = body

        if (!deadlineId) {
            return NextResponse.json(
                { success: false, error: 'deadlineId is required' },
                { status: 400 }
            )
        }

        // Verify ownership
        const deadline = await prisma.deadline.findUnique({ where: { id: deadlineId } })
        if (!deadline) {
            return NextResponse.json(
                { success: false, error: 'Deadline not found' },
                { status: 404 }
            )
        }

        if (deadline.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        const updated = await prisma.deadline.update({
            where: {
                id: deadlineId,
            },
            data: {
                isCompleted,
                completedAt: isCompleted ? new Date() : null,
            },
        })

        return NextResponse.json({
            success: true,
            data: updated,
        })
    } catch (error) {
        console.error('Error updating deadline:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to update deadline',
            },
            { status: 500 }
        )
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const searchParams = request.nextUrl.searchParams
        const deadlineId = searchParams.get('deadlineId')

        if (!deadlineId) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Deadline ID is required',
                },
                { status: 400 }
            )
        }

        // Verify ownership
        const deadline = await prisma.deadline.findUnique({ where: { id: deadlineId } })
        if (!deadline) {
            return NextResponse.json(
                { success: false, error: 'Deadline not found' },
                { status: 404 }
            )
        }

        if (deadline.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        await prisma.deadline.delete({
            where: {
                id: deadlineId,
            },
        })

        return NextResponse.json({
            success: true,
            message: 'Deadline deleted successfully',
        })
    } catch (error) {
        console.error('Error deleting deadline:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to delete deadline',
            },
            { status: 500 }
        )
    }
}
