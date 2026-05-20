import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { calculateStreak } from '@/lib/streak-calculator'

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

        if (!title?.trim()) {
            return NextResponse.json(
                { success: false, error: 'Title is required' },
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
        const { habitId, completed } = body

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

        const today = new Date()
        today.setHours(0, 0, 0, 0)

        const isCompleting = completed ?? !habit.completed

        // Calculate proper streak using centralized calculator
        const newStreak = isCompleting
            ? calculateStreak(habit.lastCompletedAt, habit.currentStreak, habit.longestStreak).currentStreak
            : Math.max(0, habit.currentStreak - 1)

        const updatedHabit = await prisma.habit.update({
            where: { id: habitId },
            data: {
                completed: isCompleting,
                lastCompletedAt: isCompleting ? today : habit.lastCompletedAt,
                currentStreak: newStreak,
            },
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
        const habitId = searchParams.get('habitId')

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