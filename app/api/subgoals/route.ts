/**
 * SubGoals API - Manage subtasks within goals
 * PATCH - Toggle subtask completion (daily reset via completedAt comparison)
 * POST  - Add a new subtask to a goal
 * DELETE - Remove a subtask
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { updateHybridProgress } from '@/lib/services/goals'

// PATCH /api/subgoals - Toggle subtask completion
export async function PATCH(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const { subGoalId, isCompleted, dailyBlockId } = await request.json()

        if (!subGoalId) {
            return NextResponse.json(
                { success: false, error: 'subGoalId is required' },
                { status: 400 }
            )
        }

        const existing = await prisma.subGoal.findUnique({ 
            where: { id: subGoalId },
            include: { goal: true }
        })
        
        if (!existing) {
            return NextResponse.json(
                { success: false, error: 'SubGoal not found' },
                { status: 404 }
            )
        }

        // Ownership check
        if (existing.goal?.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        const now = new Date()

        // Per-block completion via junction table
        if (dailyBlockId) {
            if (isCompleted) {
                await prisma.dailyBlockSubGoal.upsert({
                    where: { dailyBlockId_subGoalId: { dailyBlockId, subGoalId } },
                    update: { isCompleted: true, completedAt: now },
                    create: { dailyBlockId, subGoalId, isCompleted: true, completedAt: now },
                })
            } else {
                await prisma.dailyBlockSubGoal.deleteMany({
                    where: { dailyBlockId, subGoalId },
                })
            }

            // Update parent goal's hybrid progress
            if (existing.goalId) {
                await updateHybridProgress(existing.goalId).catch(console.error)
            }

            return NextResponse.json({ success: true, data: { dailyBlockId, subGoalId, isCompleted } })
        }

        // Legacy fallback: per-goal completion (no blockId)
        if (isCompleted) {
            const updated = await prisma.subGoal.update({
                where: { id: subGoalId },
                data: {
                    isCompleted: true,
                    completedAt: now,
                },
            })

            if (existing.goalId) {
                await updateHybridProgress(existing.goalId).catch(console.error)
            }

            return NextResponse.json({ success: true, data: updated })
        } else {
            const updated = await prisma.subGoal.update({
                where: { id: subGoalId },
                data: {
                    isCompleted: false,
                    completedAt: null,
                },
            })

            if (existing.goalId) {
                await updateHybridProgress(existing.goalId).catch(console.error)
            }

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
        const userId = await requireAuth(request)
        const { goalId, name, description } = await request.json()

        if (!goalId || !name) {
            return NextResponse.json(
                { success: false, error: 'goalId and name are required' },
                { status: 400 }
            )
        }

        // Verify ownership of the parent goal
        const goal = await prisma.goal.findUnique({ where: { id: goalId } })
        if (!goal) {
            return NextResponse.json(
                { success: false, error: 'Goal not found' },
                { status: 404 }
            )
        }

        if (goal.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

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
        const userId = await requireAuth(request)
        const { searchParams } = new URL(request.url)
        const subGoalId = searchParams.get('id')

        if (!subGoalId) {
            return NextResponse.json(
                { success: false, error: 'id is required' },
                { status: 400 }
            )
        }

        // Verify ownership before deletion
        const existing = await prisma.subGoal.findUnique({
            where: { id: subGoalId },
            include: { goal: true }
        })

        if (!existing) {
            return NextResponse.json(
                { success: false, error: 'SubGoal not found' },
                { status: 404 }
            )
        }

        if (existing.goal?.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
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