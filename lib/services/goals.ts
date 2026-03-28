/**
 * Goals Service - Database operations for Learning OS goals
 */

import { prisma } from '@/lib/prisma'
import { Goal, GoalWithSubGoals, GoalType, CognitiveLoad, GoalStatus, ProgressType } from '@/types'
import { differenceInDays, startOfDay } from 'date-fns'

const DEFAULT_USER_ID = 'default-user'

/**
 * Check and reset goal streaks if they've gone stale (>1 day gap)
 */
async function checkAndResetGoalStreaks(goals: { id: string; lastWorkedAt: Date | null | undefined; currentStreak: number }[]) {
    const now = startOfDay(new Date())
    
    for (const goal of goals) {
        if (!goal.lastWorkedAt || goal.currentStreak === 0) continue
        
        const lastWorked = startOfDay(new Date(goal.lastWorkedAt))
        const daysSince = differenceInDays(now, lastWorked)
        
        // If more than 1 day has passed, reset streak
        if (daysSince > 1) {
            await prisma.goal.update({
                where: { id: goal.id },
                data: { currentStreak: 0 }
            })
        }
    }
}

/**
 * Get all goals for a user
 */
export async function getGoals(userId: string = DEFAULT_USER_ID, status?: GoalStatus): Promise<GoalWithSubGoals[]> {
    const goals = await prisma.goal.findMany({
        where: { userId, ...(status && { status }) },
        include: { subGoals: { orderBy: { order: 'asc' } } },
        orderBy: [
            { type: 'asc' }, // Core first
            { createdAt: 'asc' },
        ],
    })
    
    // Check and reset stale streaks
    await checkAndResetGoalStreaks(goals as any)
    
    return goals as GoalWithSubGoals[]
}

/**
 * Get active goals only
 */
export async function getActiveGoals(userId: string = DEFAULT_USER_ID): Promise<Goal[]> {
    const goals = await prisma.goal.findMany({
        where: { userId, status: 'ACTIVE' },
        orderBy: [{ type: 'asc' }, { createdAt: 'asc' }],
    })
    
    // Check and reset stale streaks
    await checkAndResetGoalStreaks(goals as any)
    
    return goals as Goal[]
}

/**
 * Get a single goal by ID
 */
export async function getGoalById(goalId: string): Promise<GoalWithSubGoals | null> {
    const goal = await prisma.goal.findUnique({
        where: { id: goalId },
        include: { subGoals: { orderBy: { order: 'asc' } } },
    })
    return goal as GoalWithSubGoals | null
}

/**
 * Create a new goal
 */
export async function createGoal(data: {
    userId?: string
    name: string
    description?: string
    category?: string
    type: GoalType
    cognitiveLoad: CognitiveLoad
    progressType?: ProgressType
    targetValue?: number
    totalModules?: number
    preferredDays?: string[]
    isDynamic?: boolean
    estimatedMinutes?: number
    deadline?: Date
}): Promise<Goal> {
    const userId = data.userId || DEFAULT_USER_ID

    return prisma.goal.create({
        data: {
            userId,
            name: data.name,
            description: data.description,
            category: data.category,
            type: data.type,
            cognitiveLoad: data.cognitiveLoad,
            progressType: data.progressType || 'COMPLETION',
            targetValue: data.targetValue,
            totalModules: data.totalModules || 0,
            preferredDays: data.preferredDays || [],
            isDynamic: data.isDynamic ?? true,
            estimatedMinutes: data.estimatedMinutes || 60,
            deadline: data.deadline,
        },
    }) as unknown as Promise<Goal>
}

/**
 * Update a goal
 */
export async function updateGoal(
    goalId: string,
    data: Partial<{
        name: string
        description: string
        category: string
        type: GoalType
        cognitiveLoad: CognitiveLoad
        status: GoalStatus
        progressType: ProgressType
        progressValue: number
        targetValue: number
        totalModules: number
        preferredDays: string[]
        isDynamic: boolean
        estimatedMinutes: number
        deadline: Date | null
    }>
): Promise<Goal> {
    return prisma.goal.update({
        where: { id: goalId },
        data,
    }) as Promise<Goal>
}

/**
 * Mark work done on a goal (updates streak and lastWorkedAt)
 */
export async function markGoalWorked(goalId: string, minutesWorked?: number): Promise<Goal> {
    const goal = await prisma.goal.findUnique({ where: { id: goalId } })
    if (!goal) throw new Error('Goal not found')

    const now = new Date()
    const lastWorked = goal.lastWorkedAt ? new Date(goal.lastWorkedAt) : null

    // Calculate streak
    let newStreak = goal.currentStreak
    if (lastWorked) {
        const daysDiff = Math.floor((now.getTime() - lastWorked.getTime()) / (1000 * 60 * 60 * 24))
        if (daysDiff <= 1) {
            // Continue streak
            newStreak = goal.currentStreak + 1
        } else {
            // Streak broken, but no punishment - just restart
            newStreak = 1
        }
    } else {
        newStreak = 1
    }

    // Update progress if tracking artifacts
    let progressValue = goal.progressValue
    if (goal.progressType === 'ARTIFACTS' && minutesWorked) {
        // For translation task: assume ~6 sentences per 10 minutes
        progressValue += Math.floor(minutesWorked / 10) * 6
    }

    return prisma.goal.update({
        where: { id: goalId },
        data: {
            lastWorkedAt: now,
            currentStreak: newStreak,
            longestStreak: Math.max(newStreak, goal.longestStreak),
            progressValue,
        },
    }) as Promise<Goal>
}

/**
 * Archive a goal
 */
export async function archiveGoal(goalId: string): Promise<Goal> {
    return prisma.goal.update({
        where: { id: goalId },
        data: { status: 'ARCHIVED' },
    }) as Promise<Goal>
}

/**
 * Complete a goal
 */
export async function completeGoal(goalId: string): Promise<Goal> {
    return prisma.goal.update({
        where: { id: goalId },
        data: {
            status: 'COMPLETED',
            progressValue: 100,
        },
    }) as Promise<Goal>
}

/**
 * Delete a goal
 */
export async function deleteGoal(goalId: string): Promise<void> {
    await prisma.goal.delete({ where: { id: goalId } })
}

/**
 * Get week template for user
 */
export async function getWeekTemplate(userId: string = DEFAULT_USER_ID) {
    const template = await prisma.weekTemplate.findFirst({
        where: { userId, isActive: true },
    })
    return template
}

/**
 * Update week template
 */
export async function updateWeekTemplate(
    userId: string = DEFAULT_USER_ID,
    structure: Record<string, { primary?: string | null; secondary?: string | null; recovery?: string | null }>
) {
    return prisma.weekTemplate.upsert({
        where: { userId_name: { userId, name: 'Default' } },
        update: { structure },
        create: {
            userId,
            name: 'Default',
            isActive: true,
            structure,
        },
    })
}
