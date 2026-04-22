/**
 * Goals Service - Database operations for Learning OS goals
 */

import { prisma } from '@/lib/prisma'
import { Goal, GoalWithSubGoals, GoalType, CognitiveLoad, GoalStatus, ProgressType } from '@/types'
import { checkAndResetStreak, calculateStreak } from '@/lib/streak-calculator'

const DEFAULT_USER_ID = 'default-user'

/**
 * Check and reset goal streaks if they've gone stale (>1 day gap)
 * Uses centralized streak-calculator service
 */
async function checkAndResetGoalStreaks(goals: { id: string; lastWorkedAt: Date | null | undefined; currentStreak: number; longestStreak: number }[]) {
    for (const goal of goals) {
        const lastWorkedAt = goal.lastWorkedAt ?? null
        const resetData = checkAndResetStreak(
            lastWorkedAt,
            goal.currentStreak,
            goal.longestStreak
        )
        
        if (resetData && resetData.currentStreak === 0 && goal.currentStreak > 0) {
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
 * Uses centralized streak-calculator service
 */
export async function markGoalWorked(goalId: string, minutesWorked?: number): Promise<Goal> {
    const goal = await prisma.goal.findUnique({ where: { id: goalId } })
    if (!goal) throw new Error('Goal not found')

    const now = new Date()
    const lastWorkedAt = goal.lastWorkedAt ?? null

    // Use centralized streak calculation
    const streakData = calculateStreak(
        lastWorkedAt,
        goal.currentStreak,
        goal.longestStreak
    )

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
            currentStreak: streakData.currentStreak,
            longestStreak: streakData.longestStreak,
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

/**
 * Calculate hybrid progress (subGoals + minutes)
 */
export async function calculateHybridProgress(goalId: string): Promise<number> {
    const goal = await prisma.goal.findUnique({
        where: { id: goalId },
        include: { subGoals: true }
    })
    if (!goal || !goal.useHybridProgress) return goal?.progressValue || 0

    const totalSubGoals = goal.subGoals.length
    if (totalSubGoals === 0) return goal.progressValue

    const completedSubGoals = goal.subGoals.filter(s => s.isCompleted).length
    const subGoalPercent = (completedSubGoals / totalSubGoals) * 100

    // Minutes contribution (60%) + subGoals contribution (40%)
    const minutesPercent = goal.progressValue
    const hybridProgress = (subGoalPercent * 0.4) + (minutesPercent * 0.6)

    return Math.min(100, hybridProgress)
}

/**
 * Recalculate and update goal's hybrid progress
 */
export async function updateHybridProgress(goalId: string): Promise<Goal> {
    const hybridProgress = await calculateHybridProgress(goalId)
    
    return prisma.goal.update({
        where: { id: goalId },
        data: {
            progressValue: hybridProgress,
            subGoalProgress: hybridProgress > 0 ? hybridProgress : undefined,
        },
    }) as Promise<Goal>
}
