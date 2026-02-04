'use client'

import { useEffect, useState } from 'react'
import confetti from 'canvas-confetti'

interface StreakRewardProps {
    streak: number
    previousStreak?: number
}

const MILESTONES = [7, 14, 30, 50, 100, 365]

const MILESTONE_REWARDS: Record<number, { emoji: string; title: string; color: string }> = {
    7: { emoji: '🔥', title: '1 Week Streak!', color: '#f59e0b' },
    14: { emoji: '⚡', title: '2 Weeks Strong!', color: '#8b5cf6' },
    30: { emoji: '🏆', title: 'Monthly Champion!', color: '#eab308' },
    50: { emoji: '💎', title: 'Unstoppable!', color: '#06b6d4' },
    100: { emoji: '🌟', title: 'Century Club!', color: '#f43f5e' },
    365: { emoji: '👑', title: 'Legendary!', color: '#a855f7' },
}

export function StreakReward({ streak, previousStreak = 0 }: StreakRewardProps) {
    const [showReward, setShowReward] = useState(false)
    const [currentMilestone, setCurrentMilestone] = useState<number | null>(null)

    useEffect(() => {
        // Check if we just crossed a milestone
        const crossedMilestone = MILESTONES.find(m => streak >= m && previousStreak < m)

        if (crossedMilestone) {
            setCurrentMilestone(crossedMilestone)
            setShowReward(true)

            // Fire confetti!
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 }
            })

            // Hide after 5 seconds
            setTimeout(() => setShowReward(false), 5000)
        }
    }, [streak, previousStreak])

    if (!showReward || !currentMilestone) return null

    const reward = MILESTONE_REWARDS[currentMilestone]

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 animate-fade-in">
            <div
                className="glass-card p-8 rounded-2xl text-center animate-bounce-in max-w-sm"
                onClick={() => setShowReward(false)}
            >
                <div className="text-6xl mb-4 animate-bounce">{reward.emoji}</div>
                <h2
                    className="text-2xl font-bold mb-2"
                    style={{ color: reward.color }}
                >
                    {reward.title}
                </h2>
                <p className="text-muted-foreground">
                    You&apos;ve maintained a {streak}-day streak!
                </p>
                <p className="text-sm text-muted-foreground/70 mt-4">
                    Click to dismiss
                </p>
            </div>
        </div>
    )
}

// Get current badge based on streak
export function getStreakBadge(streak: number): { emoji: string; label: string } | null {
    const highestMilestone = [...MILESTONES].reverse().find(m => streak >= m)
    if (!highestMilestone) return null
    return {
        emoji: MILESTONE_REWARDS[highestMilestone].emoji,
        label: MILESTONE_REWARDS[highestMilestone].title
    }
}
