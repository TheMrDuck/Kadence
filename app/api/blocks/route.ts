/**
 * Daily Blocks API - Mark blocks as complete
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { recordDailyCompletion, recalculateGoalStreak } from '@/lib/services/streaks'
import { requireUser, handleApiError, successResponse } from '@/lib/api-helpers'
import { AuthorizationError, ValidationError } from '@/lib/api-errors'

// GET - Fetch blocks for a date range
export async function GET(request: NextRequest) {
    try {
        const userId = await requireUser()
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

        return successResponse({ data: blocks })
    } catch (error) {
        return handleApiError(error)
    }
}

// PATCH - Mark a block as completed
export async function PATCH(request: NextRequest) {
    try {
        const userId = await requireUser()
        const data = await request.json()
        const { blockId, isCompleted, actualMinutes } = data

        if (!blockId) {
            throw new ValidationError('Block ID is required')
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
            return NextResponse.json({ success: false, message: 'Block not found' }, { status: 404 })
        }

        // Ownership check - verify user owns the associated goal
        if (block.goal?.userId !== userId) {
             throw new AuthorizationError()
        }

        // Update block completion status
        const todayDayOfWeek = new Date().toLocaleDateString('en-US', { weekday: 'long' })
        const updatedBlock = await prisma.dailyBlock.update({
            where: { id: blockId },
            data: {
                isCompleted: isCompleted ?? true,
                actualMinutes: actualMinutes ?? block.plannedMinutes,
                completedAt: isCompleted ? new Date() : null,
                completedDayOfWeek: isCompleted ? todayDayOfWeek : null,
            },
        })

        // Recalculate goal-specific agenda-aware streak
        if (block.goalId) {
            await recalculateGoalStreak(block.goalId)
        }

        // Update weekly plan actual hours
        if (block.weeklyPlan) {
            // Re-calculate with the updated block
            const completedMinutes = block.weeklyPlan.days
                .map((b: { id: string; isCompleted: boolean; actualMinutes: number | null; plannedMinutes: number }) =>
                    b.id === blockId
                        ? { ...b, isCompleted: true, actualMinutes: actualMinutes ?? b.plannedMinutes }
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

        return successResponse({ data: updatedBlock })
    } catch (error) {
        return handleApiError(error)
    }
}

// PUT - Reschedule a block to a different date
export async function PUT(request: NextRequest) {
    try {
        const userId = await requireUser()
        const { blockId, targetDate, dateString, dayOfWeek: clientDayOfWeek } = await request.json()

        if (!blockId || (!targetDate && !dateString)) {
             throw new ValidationError('blockId and targetDate/dateString are required')
        }

        const block = await prisma.dailyBlock.findUnique({
            where: { id: blockId },
            include: { goal: true, weeklyPlan: true }
        })

        if (!block) {
            return NextResponse.json({ success: false, message: 'Block not found' }, { status: 404 })
        }

        // Ownership check - verify user owns the associated goal
        if (block.goal?.userId !== userId) {
             throw new AuthorizationError()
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

        if (updatedBlock.goalId) {
            await recalculateGoalStreak(updatedBlock.goalId)
        }

        return successResponse({ data: updatedBlock })
    } catch (error) {
        return handleApiError(error)
    }
}

