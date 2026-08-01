/**
 * Goals API - CRUD operations for Kadence goals
 */

import { NextRequest, NextResponse } from 'next/server'
import {
    getGoals,
    createGoal,
    updateGoal,
    archiveGoal,
    completeGoal,
    deleteGoal
} from '@/lib/services/goals'
import { GoalStatus } from '@/types'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { createGoalSchema, updateGoalSchema } from '@/lib/validations'
import { handleError } from '@/lib/api-errors'

// GET /api/goals - Get all goals
export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const { searchParams } = new URL(request.url)
        const status = searchParams.get('status') as GoalStatus | null

        const goals = await getGoals(userId, status || undefined)

        return NextResponse.json({
            success: true,
            data: goals,
        })
    } catch (error) {
        return handleError(error)
    }
}

// POST /api/goals - Create a new goal
export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()

        const parsed = createGoalSchema.safeParse(body)
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: 'Validation failed', details: parsed.error.issues },
                { status: 400 }
            )
        }

        const { name, description, category, type, cognitiveLoad, progressType, targetValue, estimatedMinutes, totalModules, preferredDays, isDynamic, deadline } = parsed.data

        const goal = await createGoal({
            userId,
            name,
            description: description || '',
            category: category || '',
            type: type || 'SATELLITE',
            cognitiveLoad: cognitiveLoad || 'MEDIUM',
            progressType: progressType || 'COMPLETION',
            targetValue: targetValue ?? undefined,
            estimatedMinutes: estimatedMinutes || 60,
            totalModules: totalModules || 0,
            preferredDays: preferredDays || [],
            isDynamic: isDynamic ?? true,
            deadline: deadline ? new Date(deadline) : undefined,
        })

        return NextResponse.json({
            success: true,
            data: goal,
        })
    } catch (error: unknown) {
        console.error('[GOALS POST] Error:', error)
        // Handle Prisma unique constraint violation
        if (
            error &&
            typeof error === 'object' &&
            'code' in error &&
            (error as { code: string }).code === 'P2002'
        ) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'A goal with this name already exists. Check your completed goals or use a different name.',
                    details: 'unique_constraint',
                },
                { status: 409 }
            )
        }
        return handleError(error)
    }
}

// PATCH /api/goals - Update a goal
export async function PATCH(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { goalId, action, ...updateData } = body

        if (!goalId) {
            return NextResponse.json(
                { success: false, error: 'Missing goalId' },
                { status: 400 }
            )
        }

        // Verify ownership
        const existingGoal = await prisma?.goal?.findUnique?.({
            where: { id: goalId },
        })

        if (!existingGoal) {
            return NextResponse.json(
                { success: false, error: 'Goal not found' },
                { status: 404 }
            )
        }

        if (existingGoal.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        // Validate update data if provided
        if (Object.keys(updateData).length > 0) {
            const parsed = updateGoalSchema.safeParse(updateData)
            if (!parsed.success) {
                return NextResponse.json(
                    { success: false, error: 'Validation failed', details: parsed.error.issues },
                    { status: 400 }
                )
            }
        }

        let goal

        switch (action) {
            case 'archive':
                goal = await archiveGoal(goalId)
                break
            case 'complete':
                goal = await completeGoal(goalId)
                break
            default:
                goal = await updateGoal(goalId, updateData)
        }

        return NextResponse.json({
            success: true,
            data: goal,
        })
    } catch (error) {
        return handleError(error)
    }
}

// DELETE /api/goals - Delete a goal
export async function DELETE(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const { searchParams } = new URL(request.url)
        const goalId = searchParams.get('goalId')

        if (!goalId) {
            return NextResponse.json(
                { success: false, error: 'Missing goalId' },
                { status: 400 }
            )
        }

        // Verify ownership
        const existingGoal = await prisma.goal.findUnique({
            where: { id: goalId },
        })

        if (!existingGoal) {
            return NextResponse.json(
                { success: false, error: 'Goal not found' },
                { status: 404 }
            )
        }

        if (existingGoal.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        await deleteGoal(goalId)

        return NextResponse.json({
            success: true,
            message: 'Goal deleted',
        })
    } catch (error) {
        return handleError(error)
    }
}
