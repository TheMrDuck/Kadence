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
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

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
        console.error('Error fetching goals:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to fetch goals' },
            { status: 500 }
        )
    }
}

// POST /api/goals - Create a new goal
export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()

        const { name, description, category, type, cognitiveLoad, progressType, targetValue, preferredDays, isDynamic, estimatedMinutes, deadline, totalModules } = body

        // For quick-add scenarios, provide defaults
        const goalType = type || 'HABIT'
        const goalCognitiveLoad = cognitiveLoad || 'LIGHT'

        if (!name || !goalType) {
            return NextResponse.json(
                { success: false, error: 'Missing required fields: name, type' },
                { status: 400 }
            )
        }

        const goal = await createGoal({
            userId,
            name,
            description,
            category,
            type: goalType,
            cognitiveLoad: goalCognitiveLoad,
            progressType,
            targetValue,
            totalModules,
            preferredDays,
            isDynamic,
            estimatedMinutes,
            deadline: deadline ? new Date(deadline) : undefined,
        })

        return NextResponse.json({
            success: true,
            data: goal,
        })
    } catch (error) {
        console.error('Error creating goal:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to create goal' },
            { status: 500 }
        )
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
        
        if (existingGoal && existingGoal.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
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
        console.error('Error updating goal:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to update goal' },
            { status: 500 }
        )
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
        
        if (existingGoal && existingGoal.userId !== userId) {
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
        console.error('Error deleting goal:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to delete goal' },
            { status: 500 }
        )
    }
}
