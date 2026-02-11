/**
 * SubGoals API - Manage subtasks within goals
 * PATCH - Toggle subtask completion (daily reset via completedAt comparison)
 * POST  - Add a new subtask to a goal
 * DELETE - Remove a subtask
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// PATCH /api/subgoals - Toggle subtask completion
export async function PATCH(request: NextRequest) {
    try {
        const { subGoalId, isCompleted } = await request.json()

        if (!subGoalId) {
            return NextResponse.json(
                { success: false, error: 'subGoalId is required' },
                { status: 400 }
            )
        }

        const now = new Date()

        if (isCompleted) {
            // Check if already completed today
            const existing = await prisma.subGoal.findUnique({ where: { id: subGoalId } })
            if (!existing) {
                return NextResponse.json(
                    { success: false, error: 'SubGoal not found' },
                    { status: 404 }
                )
            }

            // Calculate streak
            const lastCompleted = existing.lastCompletedAt
            let newStreak = 1

            if (lastCompleted) {
                const lastDate = new Date(lastCompleted)
                const yesterday = new Date(now)
                yesterday.setDate(yesterday.getDate() - 1)
                yesterday.setHours(0, 0, 0, 0)
                const lastDateDay = new Date(lastDate)
                lastDateDay.setHours(0, 0, 0, 0)

                if (lastDateDay.getTime() === yesterday.getTime()) {
                    // Completed yesterday - continue streak
                    newStreak = existing.currentStreak + 1
                } else if (lastDateDay.getTime() === new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) {
                    // Already completed today - keep streak
                    newStreak = existing.currentStreak
                }
                // Otherwise streak resets to 1
            }

            const updated = await prisma.subGoal.update({
                where: { id: subGoalId },
                data: {
                    isCompleted: true,
                    completedAt: now,
                    currentStreak: newStreak,
                    lastCompletedAt: now,
                },
            })

            return NextResponse.json({ success: true, data: updated })
        } else {
            // Undo completion
            const updated = await prisma.subGoal.update({
                where: { id: subGoalId },
                data: {
                    isCompleted: false,
                    completedAt: null,
                },
            })

            return NextResponse.json({ success: true, data: updated })
        }
    } catch (error) {
        console.error('Error updating subgoal:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to update subgoal' },
            { status: 500 }
        )
    }
}

// POST /api/subgoals - Add a new subtask
export async function POST(request: NextRequest) {
    try {
        const { goalId, name, description } = await request.json()

        if (!goalId || !name) {
            return NextResponse.json(
                { success: false, error: 'goalId and name are required' },
                { status: 400 }
            )
        }

        // Get current max order
        const maxOrder = await prisma.subGoal.findFirst({
            where: { goalId },
            orderBy: { order: 'desc' },
            select: { order: true },
        })

        const subGoal = await prisma.subGoal.create({
            data: {
                goalId,
                name,
                description: description || null,
                order: (maxOrder?.order ?? -1) + 1,
            },
        })

        return NextResponse.json({ success: true, data: subGoal })
    } catch (error) {
        console.error('Error creating subgoal:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to create subgoal' },
            { status: 500 }
        )
    }
}

// DELETE /api/subgoals - Remove a subtask
export async function DELETE(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const subGoalId = searchParams.get('id')

        if (!subGoalId) {
            return NextResponse.json(
                { success: false, error: 'id is required' },
                { status: 400 }
            )
        }

        await prisma.subGoal.delete({ where: { id: subGoalId } })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Error deleting subgoal:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to delete subgoal' },
            { status: 500 }
        )
    }
}
