/**
 * Goal Milestones - Celebration thresholds and messages
 */

export interface Milestone {
    days: number
    emoji: string
    title: string
    message: string
    color: string
}

export const MILESTONES: Milestone[] = [
    { days: 7, emoji: '🌱', title: 'First Week!', message: 'You\'ve built a habit foundation!', color: '#8f9e8b' },
    { days: 10, emoji: '🔥', title: '10 Day Streak!', message: 'You\'re on fire!', color: '#c45a1f' },
    { days: 21, emoji: '💪', title: '21 Days!', message: 'Habits are forming!', color: '#d4a373' },
    { days: 30, emoji: '🏆', title: 'One Month!', message: 'Incredible consistency!', color: '#c38e70' },
    { days: 50, emoji: '⭐', title: '50 Day Legend!', message: 'You\'re unstoppable!', color: '#b05b4b' },
    { days: 75, emoji: '💎', title: '75 Days!', message: 'Diamond level dedication!', color: '#8b3a0f' },
    { days: 100, emoji: '🎯', title: 'CENTURY CLUB!', message: '100 days of pure dedication!', color: '#c45a1f' },
    { days: 150, emoji: '🚀', title: '150 Days!', message: 'Reaching for the stars!', color: '#d4a373' },
    { days: 200, emoji: '👑', title: '200 Day Royalty!', message: 'You reign supreme!', color: '#eab308' },
    { days: 365, emoji: '🌟', title: 'ONE YEAR!', message: 'A full year of dedication!', color: '#8b3a0f' },
]

/**
 * Check if a streak has reached a new milestone
 * Returns the milestone if it's exactly at that threshold, null otherwise
 */
export function checkMilestone(streak: number): Milestone | null {
    return MILESTONES.find(m => m.days === streak) || null
}

/**
 * Get the next milestone for a given streak
 */
export function getNextMilestone(streak: number): Milestone | null {
    return MILESTONES.find(m => m.days > streak) || null
}

/**
 * Get all achieved milestones for a streak
 */
export function getAchievedMilestones(streak: number): Milestone[] {
    return MILESTONES.filter(m => m.days <= streak)
}

/**
 * Calculate progress to next milestone (0-100)
 */
export function getProgressToNextMilestone(streak: number): { progress: number; next: Milestone | null; previous: Milestone | null } {
    const next = getNextMilestone(streak)
    const achieved = getAchievedMilestones(streak)
    const previous = achieved.length > 0 ? achieved[achieved.length - 1] : null

    if (!next) {
        return { progress: 100, next: null, previous }
    }

    const start = previous?.days || 0
    const progress = ((streak - start) / (next.days - start)) * 100

    return { progress: Math.min(100, Math.max(0, progress)), next, previous }
}
