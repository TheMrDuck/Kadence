/**
 * Goals API - CRUD operations for Learning OS goals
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
import { prisma } from '@/lib/prisma'
import { createGoalSchema, updateGoalSchema } from '@/lib/validations'
import { requireUser, handleApiError, successResponse } from '@/lib/api-helpers'
import { AuthorizationError, ValidationError } from '@/lib/api-errors'

// GET /api/goals - Get all goals
export async function GET(request: NextRequest) {
    try {
        const userId = await requireUser()
        const { searchParams } = new URL(request.url)
        const status = searchParams.get('status') as GoalStatus | null

        const goals = await getGoals(userId, status || undefined)
        return successResponse({ data: goals })
    } catch (error) {
        return handleApiError(error)
    }
}

// POST /api/goals - Create a new goal
export async function POST(request: NextRequest) {
    try {
        const userId = await requireUser()
        const body = await request.json()

        const parsed = createGoalSchema.safeParse(body)
        if (!parsed.success) {
            throw new ValidationError('Validation failed', parsed.error.issues as any)
        }

        const { title, description, category, priority, deadline } = parsed.data

        const goal = await createGoal({
            userId,
            name: title,
            description,
            category,
            type: 'CORE',
            cognitiveLoad: 'LIGHT',
            deadline: deadline ? new Date(deadline) : undefined,
        })

        return successResponse({ data: goal }, 201)
    } catch (error) {
        return handleApiError(error)
    }
}

// PATCH /api/goals - Update a goal
export async function PATCH(request: NextRequest) {
    try {
        const userId = await requireUser()
        const body = await request.json()
        const { goalId, action, ...updateData } = body

        if (!goalId) {
            throw new ValidationError('Missing goalId')
        }

        // Verify ownership
        const existingGoal = await prisma.goal.findUnique({
            where: { id: goalId },
        })
        
        if (existingGoal && existingGoal.userId !== userId) {
            throw new AuthorizationError()
        }

        // Validate update data if provided
        if (Object.keys(updateData).length > 0) {
            const parsed = updateGoalSchema.safeParse(updateData)
            if (!parsed.success) {
                 throw new ValidationError('Validation failed', parsed.error.issues as any)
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

        return successResponse({ data: goal })
    } catch (error) {
        return handleApiError(error)
    }
}

// DELETE /api/goals - Delete a goal
export async function DELETE(request: NextRequest) {
    try {
        const userId = await requireUser()
        const { searchParams } = new URL(request.url)
        const goalId = searchParams.get('goalId')

        if (!goalId) {
             throw new ValidationError('Missing goalId')
        }

        // Verify ownership
        const existingGoal = await prisma.goal.findUnique({
            where: { id: goalId },
        })
        
        if (existingGoal && existingGoal.userId !== userId) {
             throw new AuthorizationError()
        }

        await deleteGoal(goalId)

        return successResponse({ message: 'Goal deleted' })
    } catch (error) {
        return handleApiError(error)
    }
}
