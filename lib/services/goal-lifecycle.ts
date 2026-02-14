/**
 * Goal Lifecycle Service
 *
 * Manages the dynamic lifecycle of goals:
 * - Detects completion
 * - Archives completed goals
 * - Suggests next steps
 * - Handles mid-week additions
 * - Tracks milestones
 */

import { PrismaClient, Goal, GoalStatus } from '@prisma/client'

const prisma = new PrismaClient()

// ============================================================================
// TYPES
// ============================================================================

export interface GoalMilestone {
    goalId: string
    goalName: string
    progressType: 'PERCENTAGE' | 'ARTIFACTS' | 'COMPLETION'
    progressValue: number
    targetValue: number
    percentageComplete: number
    isComplete: boolean
    lastUpdated: Date
}

export interface CompletedGoal {
    goal: Goal
    completedAt: Date
    totalTimeSpent: number // minutes
    artifactsCreated?: number
    suggestions: string[]
}

export interface GoalSuggestion {
    type: 'new_goal' | 'archive' | 'milestone' | 'review'
    priority: 'high' | 'medium' | 'low'
    title: string
    description: string
    action?: string
    goalId?: string
}

export interface LifecycleReport {
    completedGoals: CompletedGoal[]
    activeGoals: Goal[]
    archivedGoals: Goal[]
    suggestions: GoalSuggestion[]
    milestones: GoalMilestone[]
    needsAttention: GoalSuggestion[]
}

// ============================================================================
// CHECK COMPLETION
// ============================================================================

/**
 * Check if any goals have reached completion
 * Returns goals that are effectively complete
 */
export async function checkGoalCompletion(userId: string): Promise<CompletedGoal[]> {
    const activeGoals = await prisma.goal.findMany({
        where: { userId, status: 'ACTIVE' }
    })

    const completed: CompletedGoal[] = []

    for (const goal of activeGoals) {
        const isComplete = isGoalComplete(goal)

        if (isComplete) {
            // Get total time spent on this goal
            const blocks = await prisma.dailyBlock.findMany({
                where: {
                    goalId: goal.id,
                    isCompleted: true,
                    actualMinutes: { not: null }
                }
            })

            const totalTime = blocks.reduce((sum, b) => sum + (b.actualMinutes || 0), 0)

            // Get artifacts created (subgoals completed)
            const artifactsCreated = await prisma.subGoal.count({
                where: {
                    goalId: goal.id,
                    isCompleted: true
                }
            })

            completed.push({
                goal,
                completedAt: new Date(),
                totalTimeSpent: totalTime,
                artifactsCreated,
                suggestions: generateCompletionSuggestions(goal, totalTime, artifactsCreated)
            })
        }
    }

    return completed
}

/**
 * Determine if a goal is complete based on its progress type
 */
function isGoalComplete(goal: Goal): boolean {
    switch (goal.progressType) {
        case 'PERCENTAGE':
            return goal.progressValue >= (goal.targetValue || 100)

        case 'ARTIFACTS':
            return goal.progressValue >= (goal.targetValue || 1)

        case 'COMPLETION':
            return goal.progressValue >= 1

        default:
            return false
    }
}

/**
 * Generate suggestions when a goal is completed
 */
function generateCompletionSuggestions(goal: Goal, totalTime: number, artifacts: number): string[] {
    const suggestions: string[] = []

    // Time-based suggestions
    if (totalTime > 600) { // 10+ hours
        suggestions.push('Impressive dedication! You invested over 10 hours in this skill.')
    }

    // Type-based suggestions
    if (goal.type === 'CORE') {
        suggestions.push('🎓 Career skill complete! Consider how this connects to your portfolio.')
        suggestions.push('What\'s the next step for your career development?')
    } else if (goal.name.toLowerCase().includes('japanese') || goal.name.toLowerCase().includes('chinese')) {
        suggestions.push('🗾 Language milestone! Consider practicing with native content.')
        suggestions.push('Would you like to add a new language goal?')
    }

    // Progress-based
    if (artifacts > 0) {
        suggestions.push(`You created ${artifacts} artifacts! These are proof of your skills.`)
    }

    return suggestions
}

// ============================================================================
// ARCHIVE COMPLETED GOALS
// ============================================================================

/**
 * Archive completed goals (mark as COMPLETED status)
 * Returns the archived goals
 */
export async function archiveCompletedGoals(userId: string): Promise<Goal[]> {
    const completed = await checkGoalCompletion(userId)

    if (completed.length === 0) {
        return []
    }

    const archivedGoals: Goal[] = []

    for (const item of completed) {
        const archived = await prisma.goal.update({
            where: { id: item.goal.id },
            data: { status: 'COMPLETED' }
        })
        archivedGoals.push(archived)
    }

    return archivedGoals
}

// ============================================================================
// GET MILESTONES
// ============================================================================

/**
 * Get progress milestones for all active goals
 */
export async function getGoalMilestones(userId: string): Promise<GoalMilestone[]> {
    const goals = await prisma.goal.findMany({
        where: { userId, status: 'ACTIVE' }
    })

    return goals.map(goal => {
        const percentage = calculateProgressPercentage(goal)

        return {
            goalId: goal.id,
            goalName: goal.name,
            progressType: goal.progressType,
            progressValue: goal.progressValue,
            targetValue: goal.targetValue || 1,
            percentageComplete: percentage,
            isComplete: percentage >= 100,
            lastUpdated: goal.updatedAt
        }
    })
}

/**
 * Calculate progress percentage for a goal
 */
function calculateProgressPercentage(goal: Goal): number {
    if (!goal.targetValue || goal.targetValue === 0) {
        return goal.progressValue * 100 // For COMPLETION type
    }

    return Math.min(100, (goal.progressValue / goal.targetValue) * 100)
}

// ============================================================================
// SUGGEST NEXT STEPS
// ============================================================================

/**
 * Analyze goals and generate suggestions
 */
export async function analyzeAndSuggest(userId: string): Promise<LifecycleReport> {
    // Get all goal categories
    const activeGoals = await prisma.goal.findMany({
        where: { userId, status: 'ACTIVE' }
    })

    const archivedGoals = await prisma.goal.findMany({
        where: { userId, status: 'COMPLETED' }
    })

    const completedThisWeek = await checkGoalCompletion(userId)

    const milestones = await getGoalMilestones(userId)
    const nearCompletion = milestones.filter(m => m.percentageComplete >= 80 && m.percentageComplete < 100)

    const suggestions: GoalSuggestion[] = []

    // 1. Celebration: Goals completed this week
    for (const completed of completedThisWeek) {
        suggestions.push({
            type: 'milestone',
            priority: 'high',
            title: `🎉 ${completed.goal.name} Complete!`,
            description: completed.suggestions.join(' '),
            goalId: completed.goal.id
        })
    }

    // 2. Near completion: Encourage final push
    for (const milestone of nearCompletion) {
        suggestions.push({
            type: 'milestone',
            priority: 'high',
            title: `🚀 Almost there: ${milestone.goalName}`,
            description: `You're ${Math.round(milestone.percentageComplete)}% complete. Keep going!`,
            action: 'Focus on finishing this goal this week',
            goalId: milestone.goalId
        })
    }

    // 3. Stagnant goals: Not worked on recently
    const oneWeekAgo = new Date()
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)

    const stagnantGoals = activeGoals.filter(g => !g.lastWorkedAt || new Date(g.lastWorkedAt) < oneWeekAgo)

    for (const goal of stagnantGoals) {
        const daysSince = goal.lastWorkedAt
            ? Math.floor((Date.now() - new Date(goal.lastWorkedAt).getTime()) / 86400000)
            : 999

        suggestions.push({
            type: 'review',
            priority: daysSince > 14 ? 'high' : 'medium',
            title: `📊 ${goal.name} - ${daysSince} days since last session`,
            description: 'Would you like to continue, adjust, or archive this goal?',
            action: 'Review this goal\'s priority',
            goalId: goal.id
        })
    }

    // 4. Check if user needs new goals
    if (activeGoals.length < 3) {
        suggestions.push({
            type: 'new_goal',
            priority: 'medium',
            title: '➕ Add more goals',
            description: 'You only have a few active goals. Consider adding new skills to learn!',
            action: 'Add a new goal'
        })
    }

    // Filter for high priority items
    const needsAttention = suggestions.filter(s => s.priority === 'high')

    return {
        completedGoals: completedThisWeek,
        activeGoals,
        archivedGoals,
        suggestions,
        milestones,
        needsAttention
    }
}

// ============================================================================
// MID-WEEK GOAL ADDITION
// ============================================================================

/**
 * Handle a goal added mid-week
 * Returns suggestions for when to schedule it
 */
export async function handleMidWeekGoalAddition(goalId: string): Promise<{
    scheduled: boolean
    suggestedWeek: string
    reason: string
}> {
    const goal = await prisma.goal.findUnique({ where: { id: goalId } })

    if (!goal) {
        return {
            scheduled: false,
            suggestedWeek: 'next',
            reason: 'Goal not found'
        }
    }

    // Check current week progress
    const now = new Date()
    const dayOfWeek = now.getDay()
    const isEarlyWeek = dayOfWeek <= 2 // Monday or Tuesday

    if (isEarlyWeek && goal.status === 'ACTIVE') {
        return {
            scheduled: true,
            suggestedWeek: 'current',
            reason: `${goal.name} added early in the week - can be included in current week`
        }
    }

    return {
        scheduled: false,
        suggestedWeek: 'next',
        reason: `${goal.name} will be included in next week's planning`
    }
}

// ============================================================================
// GENERATE NEW WEEK ADAPTATION
// ============================================================================

/**
 * Generate adaptation advice for new week based on lifecycle
 */
export async function generateWeeklyAdaptationAdvice(userId: string): Promise<{
    message: string
    type: 'celebration' | 'encouragement' | 'warning' | 'neutral'
    action?: string
}> {
    const report = await analyzeAndSuggest(userId)

    // Check for completed goals
    if (report.completedGoals.length > 0) {
        return {
            message: `🎉 Amazing! You've completed ${report.completedGoals.length} goal(s) this week!`,
            type: 'celebration',
            action: 'Review your completed goals and celebrate your progress'
        }
    }

    // Check for high-priority items
    if (report.needsAttention.length > 2) {
        return {
            message: `⚠️ You have ${report.needsAttention.length} items needing attention`,
            type: 'warning',
            action: 'Review your goals and prioritize what matters most'
        }
    }

    // Check for stagnant goals
    const stagnantCount = report.suggestions.filter(s => s.type === 'review').length
    if (stagnantCount > 0) {
        return {
            message: `📊 You have ${stagnantCount} goals that haven't been worked on recently`,
            type: 'encouragement',
            action: 'Pick one stagnant goal to work on this week'
        }
    }

    return {
        message: '📅 Ready for another productive week!',
        type: 'neutral'
    }
}

// ============================================================================
// MAIN FUNCTION FOR TESTING
// ============================================================================

export async function runLifecycleAnalysis(userId: string = 'default-user'): Promise<LifecycleReport> {
    return analyzeAndSuggest(userId)
}

// Run if called directly
if (require.main === module) {
    runLifecycleAnalysis()
        .then(report => {
            console.log('📊 LIFECYCLE ANALYSIS')
            console.log('='.repeat(50))
            console.log(`Active goals: ${report.activeGoals.length}`)
            console.log(`Archived goals: ${report.archivedGoals.length}`)
            console.log(`Completed this check: ${report.completedGoals.length}`)
            console.log('')
            console.log('💡 SUGGESTIONS:')
            for (const s of report.suggestions.slice(0, 5)) {
                console.log(`  • [${s.priority}] ${s.title}`)
                console.log(`    ${s.description}`)
            }
        })
        .finally(() => prisma.$disconnect())
}
