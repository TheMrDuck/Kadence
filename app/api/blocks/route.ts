/**
 * Daily Blocks API - Mark blocks as complete
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { recordDailyCompletion } from '@/lib/services/streaks'
import { isConflictingGoalTodo } from '@/lib/validations'

// GET - Fetch blocks for a date range
export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const searchParams = request.nextUrl.searchParams
        const startDate = searchParams.get('startDate')
        const endDate = searchParams.get('endDate')

        // Build where clause
        const where: any = {
            weeklyPlan: {
                userId: userId
            }
        }
        
        if (startDate && endDate) {
            where.date = {
                gte: new Date(startDate),
                lte: new Date(endDate),
            }
        } else if (startDate) {
            where.date = {
                gte: new Date(startDate),
            }
        }

        const blocks = await prisma.dailyBlock.findMany({
            where,
            include: {
                goal: {
                    select: { id: true, name: true, type: true }
                }
            },
            orderBy: [
                { date: 'asc' },
                { order: 'asc' }
            ]
        })

        return NextResponse.json({
            success: true,
            data: blocks,
        })
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error'
        
        // Authentication errors - return 401
        if (message.includes('Unauthorized') || 
            message.includes('Token expired') ||
            message.includes('log in again') ||
            message.includes('User account deleted')) {
            console.error('[BLOCKS API] Auth error:', message)
            return NextResponse.json({
                success: false,
                error: 'Authentication required',
                data: []
            }, { status: 401 })
        }
        
        // Database errors
        console.error('[BLOCKS API] Error fetching blocks:', error)
        return NextResponse.json({
            success: false,
            error: 'Failed to fetch blocks',
            data: []
        }, { status: 500 })
    }
}

// PATCH - Mark a block as completed or skipped
export async function PATCH(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const data = await request.json()
        const { blockId, isCompleted, actualMinutes, isSkipped, skipReason, plannedMinutes, todoId } = data

        if (!blockId) {
            return NextResponse.json(
                { success: false, error: 'Block ID is required' },
                { status: 400 }
            )
        }

        // Get the block with its goal and weekly plan
        const block = await prisma.dailyBlock.findUnique({
            where: { id: blockId },
            include: {
                goal: true,
                weeklyPlan: { include: { days: true } }
            },
        })

        if (!block) {
            return NextResponse.json(
                { success: false, error: 'Block not found' },
                { status: 404 }
            )
        }

        // Ownership check - verify user owns the associated goal
        if (block.goal?.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        // Optional Goal reference in the payload must also be owned (never trusted)
        if (data.goalId !== undefined && data.goalId !== null) {
            const suppliedGoal = await prisma.goal.findUnique({ where: { id: data.goalId } })
            if (!suppliedGoal) {
                return NextResponse.json(
                    { success: false, error: 'Goal not found' },
                    { status: 404 }
                )
            }
            if (suppliedGoal.userId !== userId) {
                return NextResponse.json(
                    { success: false, error: 'Unauthorized' },
                    { status: 403 }
                )
            }
        }

        // Optional Todo link — ownership verified server-side (null unlinks)
        if (todoId !== undefined && todoId !== null) {
            const todo = await prisma.todoItem.findUnique({ where: { id: todoId } })
            if (!todo) {
                return NextResponse.json(
                    { success: false, error: 'Todo not found' },
                    { status: 404 }
                )
            }
            if (todo.userId !== userId) {
                return NextResponse.json(
                    { success: false, error: 'Unauthorized' },
                    { status: 403 }
                )
            }

            // Relational consistency: todo's Goal must match the goal in play
            const suppliedGoalId = data.goalId !== undefined ? data.goalId : block.goalId
            if (isConflictingGoalTodo(todo.goalId, suppliedGoalId)) {
                return NextResponse.json(
                    {
                        success: false,
                        error: 'Conflicting relationship: todo already belongs to a different goal',
                    },
                    { status: 400 }
                )
            }
        }

        // Update block completion or skip status
        const todayDayOfWeek = new Date().toLocaleDateString('en-US', { weekday: 'long' })
        const updatedBlock = await prisma.dailyBlock.update({
            where: { id: blockId },
            data: {
                ...(plannedMinutes != null ? { plannedMinutes } : {}),
                ...(todoId !== undefined ? { todoId: todoId || null } : {}),
                isCompleted: isSkipped ? false : (isCompleted ?? true),
                isSkipped: isSkipped ?? false,
                skipReason: isSkipped ? (skipReason || null) : null,
                actualMinutes: isSkipped ? null : (actualMinutes ?? block.plannedMinutes),
                completedAt: (isCompleted || isSkipped) ? new Date() : null,
                completedDayOfWeek: (isCompleted || isSkipped) ? todayDayOfWeek : null,
            },
        })

        // Create a FocusSession record so analytics reflect block completions
        // Only if no session already exists for this block or goal today (prevents duplicates)
        if (isCompleted && !isSkipped) {
            const todayStart = new Date()
            todayStart.setHours(0, 0, 0, 0)
            const existingSession = await prisma.focusSession.findFirst({
                where: {
                    OR: [
                        { dailyBlockId: blockId },
                        ...(block.goalId ? [{
                            goalId: block.goalId,
                            userId,
                            startTime: { gte: todayStart },
                        }] : []),
                    ],
                },
            })
            if (!existingSession) {
                const sessionMinutes = Math.max(1, actualMinutes ?? block.plannedMinutes ?? 60)
                await prisma.focusSession.create({
                    data: {
                        userId,
                        startTime: new Date(Date.now() - sessionMinutes * 60 * 1000),
                        endTime: new Date(),
                        durationMinutes: sessionMinutes,
                        completed: true,
                        goalId: block.goalId || null,
                        todoId: block.todoId || null,
                        tag: block.goalId || null, // legacy compatibility field (goalId is canonical)
                        note: null,
                        isActive: false,
                        dailyBlockId: blockId,
                    },
                })
            }
        }

        // Mark all subtasks as completed when block is completed
        if (isCompleted && !isSkipped && block.goalId) {
            const subGoals = await prisma.subGoal.findMany({
                where: { goalId: block.goalId },
            })
            for (const sg of subGoals) {
                await prisma.dailyBlockSubGoal.upsert({
                    where: { dailyBlockId_subGoalId: { dailyBlockId: blockId, subGoalId: sg.id } },
                    update: { isCompleted: true, completedAt: new Date() },
                    create: { dailyBlockId: blockId, subGoalId: sg.id, isCompleted: true, completedAt: new Date() },
                })
                // Also update legacy per-goal completion field for UI compatibility
                await prisma.subGoal.update({
                    where: { id: sg.id },
                    data: { isCompleted: true, completedAt: new Date() },
                })
            }
        }

        // Increment goal session count and totalMinutes — only for completed blocks, NOT skipped
        if (block.goalId && isCompleted && !isSkipped) {
            const goalMinutes = actualMinutes ?? block.plannedMinutes
            const goal = await prisma.goal.findUnique({ where: { id: block.goalId } })
            if (goal) {
                const newTotalMinutes = (goal.totalMinutes || 0) + goalMinutes
                let progressValue = goal.progressValue
                if (goal.progressType === 'ARTIFACTS' && goal.targetValue && goal.targetValue > 0) {
                    // ARTIFACTS goals: progress is updated via markGoalWorked, not time-based
                } else if (goal.estimatedMinutes && goal.estimatedMinutes > 0) {
                    progressValue = Math.min((newTotalMinutes / goal.estimatedMinutes) * 100, 100)
                }

                const updateData: Record<string, unknown> = {
                    totalSessionsCompleted: { increment: 1 },
                    totalMinutes: newTotalMinutes,
                    progressValue,
                }
                if (goal.estimatedMinutes > 0 && newTotalMinutes > goal.estimatedMinutes * 1.2 && goal.status === 'ACTIVE') {
                    updateData.isUnderestimated = true
                }

                await prisma.goal.update({ where: { id: block.goalId }, data: updateData })
            }
        }

        // Update weekly plan actual hours
        if (block.weeklyPlan) {
            // Re-calculate with the updated block
            const completedMinutes = block.weeklyPlan.days
                .map((b: { id: string; isCompleted: boolean; isSkipped?: boolean; actualMinutes: number | null; plannedMinutes: number }) =>
                    b.id === blockId
                        ? { ...b, isCompleted: isSkipped ? false : (isCompleted ?? true), isSkipped: isSkipped ?? false, actualMinutes: isSkipped ? null : (actualMinutes ?? b.plannedMinutes) }
                        : b
                )
                .filter((b: { isCompleted: boolean }) => b.isCompleted)
                .reduce((sum: number, b: { actualMinutes: number | null; plannedMinutes: number }) =>
                    sum + (b.actualMinutes || b.plannedMinutes), 0)

            await prisma.weeklyPlan.update({
                where: { id: block.weeklyPlan.id },
                data: { actualHours: completedMinutes / 60 },
            })
        }

        // Record daily completion for streak tracking
        if (isCompleted && block.weeklyPlan) {
            const today = new Date().toISOString().split('T')[0]
            
            // Get all blocks for today
            const todayBlocks = await prisma.dailyBlock.findMany({
                where: {
                    weeklyPlanId: block.weeklyPlanId,
                    date: {
                        gte: new Date(today),
                        lt: new Date(new Date(today).getTime() + 24 * 60 * 60 * 1000)
                    }
                },
                include: { goal: true }
            })

            const tasksCompleted = todayBlocks.filter(b => b.isCompleted).length
            const totalTasks = todayBlocks.length
            const categoriesAttempted = [...new Set(todayBlocks.map(b => b.goal?.category).filter(Boolean))] as string[]
            const firstCompletedBlock = todayBlocks.find(b => b.isCompleted && b.completedAt)
            const firstCompletionTime = firstCompletedBlock?.completedAt 
                ? firstCompletedBlock.completedAt.toTimeString().slice(0, 5) 
                : undefined
            const totalMinutesWorked = todayBlocks.reduce((sum, b) => sum + (b.actualMinutes || 0), 0)

            await recordDailyCompletion(
                userId,
                tasksCompleted,
                totalTasks,
                categoriesAttempted,
                firstCompletionTime,
                totalMinutesWorked
            )
        }

        return NextResponse.json({
            success: true,
            data: updatedBlock,
        })
    } catch (error) {
        console.error('Error updating block:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to update block' },
            { status: 500 }
        )
    }
}

// PUT - Reschedule a block to a different date
export async function PUT(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const { blockId, targetDate, dateString, dayOfWeek: clientDayOfWeek } = await request.json()

        if (!blockId || (!targetDate && !dateString)) {
            return NextResponse.json(
                { success: false, error: 'blockId and targetDate/dateString are required' },
                { status: 400 }
            )
        }

        const block = await prisma.dailyBlock.findUnique({
            where: { id: blockId },
            include: { goal: true, weeklyPlan: true }
        })

        if (!block) {
            return NextResponse.json(
                { success: false, error: 'Block not found' },
                { status: 404 }
            )
        }

        // Ownership check - verify user owns the associated goal
        if (block.goal?.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        // Construct date in UTC to avoid server timezone issues
        // Prefer explicit dateString (YYYY-MM-DD) from client
        let newDate: Date
        if (dateString) {
            // Parse "2026-03-18" as UTC midnight
            const [year, month, day] = dateString.split('-').map(Number)
            newDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0))
        } else {
            // Fallback: parse ISO string but keep its UTC date
            const parsed = new Date(targetDate)
            newDate = new Date(Date.UTC(
                parsed.getUTCFullYear(),
                parsed.getUTCMonth(),
                parsed.getUTCDate(),
                0, 0, 0, 0
            ))
        }

        // Use client-provided dayOfWeek (reliable) or compute from UTC date
        const dayOfWeek = clientDayOfWeek ||
            newDate.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })

        // Get current max order for the target day
        const maxOrder = await prisma.dailyBlock.findFirst({
            where: {
                weeklyPlanId: block.weeklyPlanId,
                dayOfWeek: dayOfWeek,
            },
            orderBy: { order: 'desc' },
            select: { order: true },
        })

        const updatedBlock = await prisma.dailyBlock.update({
            where: { id: blockId },
            data: {
                date: newDate,
                dayOfWeek,
                order: (maxOrder?.order ?? -1) + 1,
            },
            include: { goal: true },
        })

        return NextResponse.json({
            success: true,
            data: updatedBlock,
        })
    } catch (error) {
        console.error('Error rescheduling block:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to reschedule block' },
            { status: 500 }
        )
    }
}

