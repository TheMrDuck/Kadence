import { prisma } from '@/lib/prisma'
import { calculateVelocity } from './velocity'

export interface RescheduleSuggestion {
    type: 'reduce_time' | 'increase_time' | 'break_down' | 'move_to_lighter_day' | 'add_recovery' | 'convert_to_dynamic'
    goalId: string
    goalName: string
    reason: string
    currentMinutes: number
    suggestedMinutes?: number
    targetDay?: string
    priority: 'high' | 'medium' | 'low'
}

export async function generateRescheduleSuggestions(userId: string): Promise<RescheduleSuggestion[]> {
    const velocity = await calculateVelocity(userId)
    const suggestions: RescheduleSuggestion[] = []

    // Get current week's plan
    const now = new Date()
    const day = now.getDay()
    const daysToSubtract = day === 0 ? 6 : day - 1
    const weekStart = new Date(now)
    weekStart.setDate(now.getDate() - daysToSubtract)
    weekStart.setHours(0, 0, 0, 0)

    const plan = await prisma.weeklyPlan.findFirst({
        where: {
            userId,
            weekStart: {
                gte: new Date(weekStart.getTime() - 86400000),
                lte: new Date(weekStart.getTime() + 86400000),
            },
        },
        include: {
            days: {
                include: {
                    goal: { select: { id: true, name: true, cognitiveLoad: true } },
                },
            },
        },
    })

    if (!plan) return suggestions

    // Analyze velocity data for suggestions
    for (const v of velocity) {
        // User consistently finishes faster than planned
        if (v.velocityRatio < 0.7 && v.sessionsCount >= 3) {
            const avgActual = v.totalActual / v.sessionsCount
            const suggestedMinutes = Math.max(15, Math.round(avgActual * 1.1)) // 10% buffer

            suggestions.push({
                type: 'reduce_time',
                goalId: v.goalId,
                goalName: v.goalName,
                reason: `You typically finish ${Math.round((1 - v.velocityRatio) * 100)}% faster than planned. Consider reducing block time.`,
                currentMinutes: Math.round(v.totalPlanned / v.sessionsCount),
                suggestedMinutes,
                priority: v.velocityRatio < 0.5 ? 'high' : 'medium',
            })
        }

        // User consistently takes longer than planned
        if (v.velocityRatio > 1.3 && v.sessionsCount >= 3) {
            const avgActual = v.totalActual / v.sessionsCount
            const suggestedMinutes = Math.round(avgActual * 1.1)

            suggestions.push({
                type: 'increase_time',
                goalId: v.goalId,
                goalName: v.goalName,
                reason: `You typically need ${Math.round((v.velocityRatio - 1) * 100)}% more time than planned. Consider increasing block time.`,
                currentMinutes: Math.round(v.totalPlanned / v.sessionsCount),
                suggestedMinutes,
                priority: v.velocityRatio > 1.5 ? 'high' : 'medium',
            })
        }
        // High skip rate with "too_hard" reason
        // Note: skipReason "goal_completed" is benign and ignored below

        if (v.skipReasons['too_hard'] && v.skipReasons['too_hard'] >= 2) {
            suggestions.push({
                type: 'break_down',
                goalId: v.goalId,
                goalName: v.goalName,
                reason: `Skipped ${v.skipReasons['too_hard']}x due to difficulty. Consider breaking into smaller sub-goals.`,
                currentMinutes: Math.round(v.totalPlanned / v.sessionsCount),
                priority: 'high',
            })
        }

        // High skip rate with "tired" reason
        if (v.skipReasons['tired'] && v.skipReasons['tired'] >= 2) {
            suggestions.push({
                type: 'move_to_lighter_day',
                goalId: v.goalId,
                goalName: v.goalName,
                reason: `Skipped ${v.skipReasons['tired']}x due to fatigue. Consider moving to a lighter day.`,
                currentMinutes: Math.round(v.totalPlanned / v.sessionsCount),
                priority: 'medium',
            })
        }

        // High skip rate with "boring" reason
        if (v.skipReasons['boring'] && v.skipReasons['boring'] >= 2) {
            suggestions.push({
                type: 'add_recovery',
                goalId: v.goalId,
                goalName: v.goalName,
                reason: `Skipped ${v.skipReasons['boring']}x due to boredom. Consider pairing with something enjoyable or changing study method.`,
                currentMinutes: Math.round(v.totalPlanned / v.sessionsCount),
                priority: 'low',
            })
        }
    }

    // Check for heavy cognitive load blocks scheduled on consecutive days
    const blocksByDay = plan.days.reduce((acc: Record<string, typeof plan.days>, block) => {
        if (!acc[block.dayOfWeek]) acc[block.dayOfWeek] = []
        acc[block.dayOfWeek].push(block)
        return acc
    }, {} as Record<string, typeof plan.days>)

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    const alreadySuggestedMove = new Set<string>()
    for (let i = 0; i < days.length - 2; i++) {
        const day1 = blocksByDay[days[i]] || []
        const day2 = blocksByDay[days[i + 1]] || []
        const day3 = blocksByDay[days[i + 2]] || []

        const heavy1 = day1.filter((b) => b.goal?.cognitiveLoad === 'HEAVY').length
        const heavy2 = day2.filter((b) => b.goal?.cognitiveLoad === 'HEAVY').length
        const heavy3 = day3.filter((b) => b.goal?.cognitiveLoad === 'HEAVY').length

        if (heavy1 > 0 && heavy2 > 0 && heavy3 > 0) {
            // Find a goal from day2 to suggest moving
            const moveable = day2.find((b) => b.goal?.cognitiveLoad === 'HEAVY')
            if (moveable && moveable.goal && !alreadySuggestedMove.has(moveable.goalId)) {
                alreadySuggestedMove.add(moveable.goalId)
                suggestions.push({
                    type: 'move_to_lighter_day',
                    goalId: moveable.goalId,
                    goalName: moveable.goal.name,
                    reason: `Heavy cognitive load on 3 consecutive days (${days[i]}, ${days[i+1]}, ${days[i+2]}). Consider spreading out.`,
                    currentMinutes: moveable.plannedMinutes,
                    targetDay: days[i + 3] || days[0],
                    priority: 'medium',
                })
            }
        }
    }

    // Suggest converting static goals to dynamic if they're consistently missed
    const threeWeeksAgo = new Date()
    threeWeeksAgo.setDate(threeWeeksAgo.getDate() - 21)

    const staticGoals = await prisma.goal.findMany({
        where: { userId, isDynamic: false, status: 'ACTIVE' },
        select: { id: true, name: true },
    })

    for (const goal of staticGoals) {
        const missedBlocks = await prisma.dailyBlock.count({
            where: {
                goalId: goal.id,
                isCompleted: false,
                isSkipped: true,
                date: { gte: threeWeeksAgo },
            },
        })

        if (missedBlocks >= 3) {
            suggestions.push({
                type: 'convert_to_dynamic',
                goalId: goal.id,
                goalName: goal.name,
                reason: `Skipped ${missedBlocks}x in 3 weeks. This static goal may not fit your preferred days. Converting to dynamic lets the planner find the best slots.`,
                currentMinutes: 0,
                priority: 'medium',
            })
        }
    }

    // Sort by priority
    const priorityOrder = { high: 0, medium: 1, low: 2 }
    suggestions.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])

    return suggestions
}
