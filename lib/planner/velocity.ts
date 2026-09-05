import { prisma } from '@/lib/prisma'

export interface VelocityData {
    goalId: string
    goalName: string
    totalPlanned: number
    totalActual: number
    velocityRatio: number // actual/planned (1.0 = perfect, <1 = faster, >1 = slower)
    sessionsCount: number
    skipCount: number
    skipReasons: Record<string, number>
    trend: 'faster' | 'slower' | 'consistent'
    suggestedAdjustment: number // percentage to adjust future allocation
}

export async function calculateVelocity(userId: string, period?: 'week' | 'month'): Promise<VelocityData[]> {
    // Build date filter based on period
    const dateFilter: Record<string, Date> = {}
    if (period === 'week') {
        const now = new Date()
        const day = now.getDay()
        const daysToSubtract = day === 0 ? 6 : day - 1
        const weekStart = new Date(now)
        weekStart.setDate(now.getDate() - daysToSubtract)
        weekStart.setHours(0, 0, 0, 0)
        dateFilter.gte = weekStart
    } else if (period === 'month') {
        const now = new Date()
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
        dateFilter.gte = monthStart
    }

    // Get all blocks (completed + skipped) with their planned minutes for this user
    const blocks = await prisma.dailyBlock.findMany({
        where: {
            weeklyPlan: { userId },
            OR: [
                { isCompleted: true, actualMinutes: { not: null } },
                { isSkipped: true },
            ],
            ...(Object.keys(dateFilter).length > 0 ? { date: dateFilter } : {}),
        },
        include: {
            goal: { select: { id: true, name: true } },
            weeklyPlan: { select: { weekStart: true } },
        },
        orderBy: { completedAt: 'desc' },
    })

    // Get skipped blocks
    const skippedBlocks = await prisma.dailyBlock.findMany({
        where: {
            weeklyPlan: { userId },
            isSkipped: true,
            ...(Object.keys(dateFilter).length > 0 ? { date: dateFilter } : {}),
        },
        include: {
            goal: { select: { id: true, name: true } },
        },
    })

    // Group by goal
    const goalMap = new Map<string, {
        goalName: string
        planned: number[]
        actual: number[]
        skips: Record<string, number>
    }>()

    for (const block of blocks) {
        if (!block.goalId || !block.goal) continue
        const existing = goalMap.get(block.goalId) || {
            goalName: block.goal.name,
            planned: [],
            actual: [],
            skips: {} as Record<string, number>,
        }
        existing.planned.push(block.plannedMinutes)
        if (block.isCompleted) {
            existing.actual.push(block.actualMinutes || block.plannedMinutes)
        } else if (block.isSkipped) {
            // Skipped blocks count as 0 actual time (they consumed planned time but produced nothing)
            existing.actual.push(0)
        }
        goalMap.set(block.goalId, existing)
    }

    // Add skip data (avoid double-counting blocks already in the main query)
    for (const block of skippedBlocks) {
        if (!block.goalId || !block.goal) continue
        const existing = goalMap.get(block.goalId) || {
            goalName: block.goal.name,
            planned: [],
            actual: [],
            skips: {} as Record<string, number>,
        }
        const reason = block.skipReason || 'unknown'
        if (reason !== 'goal_completed') {
            existing.skips[reason] = (existing.skips[reason] || 0) + 1
        }
        goalMap.set(block.goalId, existing)
    }

    // Calculate velocity per goal
    const results: VelocityData[] = []

    for (const [goalId, data] of goalMap) {
        if (data.planned.length === 0) continue

        const totalPlanned = data.planned.reduce((a, b) => a + b, 0)
        const totalActual = data.actual.reduce((a, b) => a + b, 0)
        const velocityRatio = totalPlanned > 0 ? totalActual / totalPlanned : 1

        // Calculate trend (compare first half vs second half of sessions)
        const mid = Math.floor(data.planned.length / 2)
        if (mid > 0) {
            const firstHalfPlanned = data.planned.slice(0, mid).reduce((a, b) => a + b, 0)
            const firstHalfActual = data.actual.slice(0, mid).reduce((a, b) => a + b, 0)
            const secondHalfPlanned = data.planned.slice(mid).reduce((a, b) => a + b, 0)
            const secondHalfActual = data.actual.slice(mid).reduce((a, b) => a + b, 0)

            const firstRatio = firstHalfPlanned > 0 ? firstHalfActual / firstHalfPlanned : 1
            const secondRatio = secondHalfPlanned > 0 ? secondHalfActual / secondHalfPlanned : 1

            const diff = secondRatio - firstRatio
            var trend: 'faster' | 'slower' | 'consistent' = Math.abs(diff) < 0.1 ? 'consistent' : diff < 0 ? 'faster' : 'slower'
        } else {
            var trend: 'faster' | 'slower' | 'consistent' = 'consistent'
        }

        // Suggested adjustment: if consistently faster, suggest reducing time
        // If consistently slower, suggest increasing time
        // Cap at ±30%
        let suggestedAdjustment = 0
        if (velocityRatio < 0.8) {
            suggestedAdjustment = Math.max(-30, Math.round((velocityRatio - 1) * 50))
        } else if (velocityRatio > 1.2) {
            suggestedAdjustment = Math.min(30, Math.round((velocityRatio - 1) * 30))
        }

        results.push({
            goalId,
            goalName: data.goalName,
            totalPlanned,
            totalActual,
            velocityRatio: Math.round(velocityRatio * 100) / 100,
            sessionsCount: data.planned.length,
            skipCount: Object.values(data.skips).reduce((a, b) => a + b, 0),
            skipReasons: data.skips,
            trend,
            suggestedAdjustment,
        })
    }

    // Sort by sessions count (most practiced first)
    results.sort((a, b) => b.sessionsCount - a.sessionsCount)

    return results
}

export interface WeeklySummary {
    totalPlanned: number
    totalActual: number
    completedBlocks: number
    skippedBlocks: number
    totalBlocks: number
    goalBreakdown: {
        goalId: string
        goalName: string
        planned: number
        actual: number
        completed: number
        skipped: number
    }[]
}

export async function getWeeklySummary(userId: string, weekStart?: Date): Promise<WeeklySummary | null> {
    // Get current week's plan
    const now = new Date()
    const day = now.getDay()
    const daysToSubtract = day === 0 ? 6 : day - 1
    const defaultWeekStart = new Date(now)
    defaultWeekStart.setDate(now.getDate() - daysToSubtract)
    defaultWeekStart.setHours(0, 0, 0, 0)

    const targetWeek = weekStart || defaultWeekStart

    const plan = await prisma.weeklyPlan.findFirst({
        where: {
            userId,
            weekStart: {
                gte: new Date(targetWeek.getTime() - 86400000),
                lte: new Date(targetWeek.getTime() + 86400000),
            },
        },
        include: {
            days: {
                include: {
                    goal: { select: { id: true, name: true } },
                },
            },
        },
    })

    if (!plan) return null

    const blocks = plan.days as Array<{
        plannedMinutes: number
        actualMinutes: number | null
        isCompleted: boolean
        isSkipped: boolean
        goalId: string | null
        goal: { id: string; name: string } | null
    }>
    const totalPlanned = blocks.reduce((sum: number, b) => sum + b.plannedMinutes, 0)
    const totalActual = blocks.reduce((sum: number, b) => {
        if (!b.isCompleted || b.isSkipped) return sum // Only completed blocks contribute actual time
        return sum + (b.actualMinutes || b.plannedMinutes)
    }, 0)
    const completedBlocks = blocks.filter((b) => b.isCompleted).length
    const skippedBlocks = blocks.filter((b) => b.isSkipped).length

    // Group by goal
    const goalMap = new Map<string, {
        goalName: string
        planned: number
        actual: number
        completed: number
        skipped: number
    }>()

    for (const block of blocks) {
        const goalId = block.goalId || 'unknown'
        const existing = goalMap.get(goalId) || {
            goalName: block.goal?.name || 'Unknown',
            planned: 0,
            actual: 0,
            completed: 0,
            skipped: 0,
        }
        existing.planned += block.plannedMinutes
        if (block.isCompleted && !block.isSkipped) {
            existing.actual += block.actualMinutes || block.plannedMinutes
        }
        if (block.isCompleted) existing.completed++
        if (block.isSkipped) existing.skipped++
        goalMap.set(goalId, existing)
    }

    return {
        totalPlanned,
        totalActual,
        completedBlocks,
        skippedBlocks,
        totalBlocks: blocks.length,
        goalBreakdown: Array.from(goalMap.entries()).map(([goalId, data]) => ({
            goalId,
            ...data,
        })),
    }
}
