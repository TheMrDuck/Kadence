import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { checkRateLimit, getClientIP } from '@/lib/rateLimit'

// GET - Fetch all habits
export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        const habits = await prisma.habit.findMany({
            where: { userId },
            orderBy: { createdAt: 'asc' },
        })

        return NextResponse.json({
            success: true,
            data: habits,
        })
    } catch (error) {
        console.error('Error fetching habits:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to fetch habits' },
            { status: 500 }
        )
    }
}

// POST - Create a new habit
export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { title, category } = body

        // Rate limit: 10 creates per minute
        const ip = getClientIP(request.headers)
        if (!await checkRateLimit(`habit-create:${userId}:${ip}`, 10, 60 * 1000)) {
            return NextResponse.json(
                { success: false, error: 'Too many requests. Please try again later.' },
                { status: 429 }
            )
        }

        if (!title?.trim()) {
            return NextResponse.json(
                { success: false, error: 'Title is required' },
                { status: 400 }
            )
        }

        if (title.trim().length > 200) {
            return NextResponse.json(
                { success: false, error: 'Title must be 200 characters or less' },
                { status: 400 }
            )
        }

        const habit = await prisma.habit.create({
            data: {
                userId,
                title: title.trim(),
                category: category?.trim() || null,
            },
        })

        return NextResponse.json({
            success: true,
            data: habit,
        })
    } catch (error) {
        console.error('Error creating habit:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to create habit' },
            { status: 500 }
        )
    }
}

// PATCH - Toggle habit completion
export async function PATCH(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        // Accept both 'id' and 'habitId' for compatibility
        const { id, habitId, completed } = body
        const habitIdValue = habitId ?? id

        if (!habitIdValue) {
            return NextResponse.json(
                { success: false, error: 'Habit ID is required' },
                { status: 400 }
            )
        }

        const habit = await prisma.habit.findUnique({
            where: { id: habitIdValue },
        })

        if (!habit) {
            return NextResponse.json(
                { success: false, error: 'Habit not found' },
                { status: 404 }
            )
        }

        if (habit.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        const today = new Date()
        today.setHours(0, 0, 0, 0)

        const isCompleting = completed ?? !habit.completed

        if (isCompleting) {
            // Atomic conditional transition: only a request that flips
            // completed false → true (count === 1) wins the race and may log
            // HABIT_COMPLETED. Repeat/ concurrent checks are no-ops.
            const transition = await prisma.habit.updateMany({
                where: { id: habitIdValue, userId, completed: false },
                data: {
                    completed: true,
                    lastCompletedAt: today,
                },
            })

            if (transition.count === 1) {
                await prisma.activityLog.create({
                    data: {
                        userId,
                        action: 'HABIT_COMPLETED',
                        entityId: habitIdValue,
                        metadata: { title: habit.title },
                    },
                })
            }
        } else {
            // true → false: no activity log is created
            await prisma.habit.updateMany({
                where: { id: habitIdValue, userId, completed: true },
                data: { completed: false },
            })
        }

        // Post-transition read so the client receives the canonical row
        const updatedHabit = await prisma.habit.findUnique({
            where: { id: habitIdValue },
        })

        return NextResponse.json({
            success: true,
            data: updatedHabit,
        })
    } catch (error) {
        console.error('Error updating habit:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to update habit' },
            { status: 500 }
        )
    }
}

// DELETE - Delete a habit
export async function DELETE(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const { searchParams } = new URL(request.url)
        // Accept both 'habitId' and 'id' for compatibility
        const habitId = searchParams.get('habitId') ?? searchParams.get('id')

        if (!habitId) {
            return NextResponse.json(
                { success: false, error: 'Habit ID is required' },
                { status: 400 }
            )
        }

        const habit = await prisma.habit.findUnique({
            where: { id: habitId },
        })

        if (!habit) {
            return NextResponse.json(
                { success: false, error: 'Habit not found' },
                { status: 404 }
            )
        }

        if (habit.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        await prisma.habit.delete({
            where: { id: habitId },
        })

        return NextResponse.json({
            success: true,
            message: 'Habit deleted',
        })
    } catch (error) {
        console.error('Error deleting habit:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to delete habit' },
            { status: 500 }
        )
    }
}