/**
 * Weekly Plan API - Generate and manage weekly plans
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateWeeklyPlan, generateMinimumViableWeek } from '@/lib/planner'
import { getActiveGoals, getWeekTemplate } from '@/lib/services/goals'
import { WeekTemplateStructure } from '@/types'

const DEFAULT_USER_ID = 'default-user'

// GET /api/weekly-plan - Get current week's plan
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const userId = searchParams.get('userId') || DEFAULT_USER_ID

        // Get current week's start (Monday)
        const now = new Date()
        const day = now.getDay()
        const daysToSubtract = day === 0 ? 6 : day - 1
        const weekStart = new Date(now)
        weekStart.setDate(now.getDate() - daysToSubtract)
        weekStart.setHours(0, 0, 0, 0)

        // Find existing plan for this week
        const existingPlan = await prisma.weeklyPlan.findFirst({
            where: {
                userId,
                weekStart: weekStart,
            },
            include: {
                days: {
                    include: {
                        goal: {
                            include: { subGoals: { orderBy: { order: 'asc' } } }
                        }
                    },
                    orderBy: [{ date: 'asc' }, { order: 'asc' }],
                },
            },
        })

        if (existingPlan) {
            return NextResponse.json({
                success: true,
                data: existingPlan,
                generated: false,
            })
        }

        // No plan exists - return null (user should generate one)
        return NextResponse.json({
            success: true,
            data: null,
            message: 'No plan for this week. Generate one using POST.',
        })
    } catch (error) {
        console.error('Error fetching weekly plan:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to fetch weekly plan' },
            { status: 500 }
        )
    }
}

// POST /api/weekly-plan - Generate a new weekly plan
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const {
            userId = DEFAULT_USER_ID,
            minimumViable = false,
            timeAvailable = 'normal',
            energy = 'normal',
            hasDeadlines = false,
        } = body

        // Get goals and template
        const goals = await getActiveGoals(userId)
        const templateRecord = await getWeekTemplate(userId)
        const weekTemplate = (templateRecord?.structure || {}) as WeekTemplateStructure

        if (goals.length === 0) {
            return NextResponse.json(
                { success: false, error: 'No active goals found. Create goals first.' },
                { status: 400 }
            )
        }

        // Get last week's data for recovery analysis
        const lastWeekStart = new Date()
        lastWeekStart.setDate(lastWeekStart.getDate() - 7)
        const day = lastWeekStart.getDay()
        const diff = lastWeekStart.getDate() - day + (day === 0 ? -6 : 1)
        lastWeekStart.setDate(diff)
        lastWeekStart.setHours(0, 0, 0, 0)

        const lastWeekPlan = await prisma.weeklyPlan.findFirst({
            where: { userId, weekStart: lastWeekStart },
        })

        const lastWeekBlocks = lastWeekPlan
            ? await prisma.dailyBlock.findMany({ where: { weeklyPlanId: lastWeekPlan.id } })
            : []

        // Generate plan
        const generatedPlan = minimumViable
            ? generateMinimumViableWeek(goals)
            : generateWeeklyPlan({
                goals,
                weekTemplate,
                lastWeekPlan: lastWeekPlan as any,
                lastWeekBlocks: lastWeekBlocks as any,
                userPreferences: { timeAvailable, energy, hasDeadlines },
            })

        // Save to database
        const savedPlan = await prisma.weeklyPlan.upsert({
            where: {
                userId_weekStart: { userId, weekStart: generatedPlan.weekStart },
            },
            update: {
                isMinimumViable: generatedPlan.isMinimumViable,
                plannedHours: generatedPlan.plannedHours,
                status: 'ACTIVE',
                userTimeAvailable: timeAvailable,
                userEnergy: energy,
            },
            create: {
                userId,
                weekStart: generatedPlan.weekStart,
                weekNumber: generatedPlan.weekNumber,
                year: generatedPlan.year,
                isMinimumViable: generatedPlan.isMinimumViable,
                plannedHours: generatedPlan.plannedHours,
                status: 'ACTIVE',
                userTimeAvailable: timeAvailable,
                userEnergy: energy,
            },
        })

        // Delete existing blocks for this plan (to regenerate)
        await prisma.dailyBlock.deleteMany({
            where: { weeklyPlanId: savedPlan.id },
        })

        // Create daily blocks
        for (const day of generatedPlan.days) {
            for (const block of day.blocks) {
                if (block.goalId) {
                    await prisma.dailyBlock.create({
                        data: {
                            weeklyPlanId: savedPlan.id,
                            goalId: block.goalId,
                            date: day.date,
                            dayOfWeek: day.dayOfWeek,
                            order: block.order,
                            plannedMinutes: block.plannedMinutes,
                            blockType: block.blockType,
                        },
                    })
                }
            }
        }

        // Fetch the complete plan with relations
        const completePlan = await prisma.weeklyPlan.findUnique({
            where: { id: savedPlan.id },
            include: {
                days: {
                    include: {
                        goal: {
                            include: { subGoals: { orderBy: { order: 'asc' } } }
                        }
                    },
                    orderBy: [{ date: 'asc' }, { order: 'asc' }],
                },
            },
        })

        return NextResponse.json({
            success: true,
            data: completePlan,
            generated: true,
            recoveryAnalysis: generatedPlan.recoveryAnalysis,
        })
    } catch (error) {
        console.error('Error generating weekly plan:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to generate weekly plan' },
            { status: 500 }
        )
    }
}

// DELETE /api/weekly-plan - Reset (delete) current week's plan
export async function DELETE(request: NextRequest) {
    try {
        const userId = request.nextUrl.searchParams.get('userId') || 'default-user'

        const now = new Date()
        const day = now.getDay()
        const daysToSubtract = day === 0 ? 6 : day - 1
        const weekStart = new Date(now)
        weekStart.setDate(now.getDate() - daysToSubtract)
        weekStart.setHours(0, 0, 0, 0)

        // Delete the current week's plan (cascade deletes daily blocks)
        const deleted = await prisma.weeklyPlan.deleteMany({
            where: { userId, weekStart },
        })

        return NextResponse.json({
            success: true,
            deletedCount: deleted.count,
            message: deleted.count > 0
                ? 'Weekly plan reset. Click Regenerate to create a new one.'
                : 'No plan found for current week.',
        })
    } catch (error) {
        console.error('Error deleting weekly plan:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to delete weekly plan' },
            { status: 500 }
        )
    }
}
