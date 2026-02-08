'use client'

import { useEffect, useState } from 'react'
import confetti from 'canvas-confetti'
import { toast } from 'sonner'
import { checkMilestone, getProgressToNextMilestone, Milestone } from '@/lib/milestones'
import { playSoundIfEnabled } from '@/lib/sounds'

interface MilestoneToastProps {
    streak: number
    goalName: string
}

/**
 * Shows a milestone celebration when a goal reaches a milestone streak
 */
export function showMilestoneToast({ streak, goalName }: MilestoneToastProps) {
    const milestone = checkMilestone(streak)
    if (!milestone) return false

    // Play celebration sound
    playSoundIfEnabled('milestone')

    // Big confetti!
    confetti({
        particleCount: 150,
        spread: 120,
        origin: { y: 0.6 },
        colors: [milestone.color, '#fff', '#000'],
    })

    // Fire from sides too
    setTimeout(() => {
        confetti({
            particleCount: 50,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
            colors: [milestone.color],
        })
        confetti({
            particleCount: 50,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
            colors: [milestone.color],
        })
    }, 200)

    // Show toast
    toast.success(
        <div className="flex items-center gap-3">
            <span className="text-3xl">{milestone.emoji}</span>
            <div>
                <p className="font-bold">{milestone.title}</p>
                <p className="text-sm opacity-80">{goalName} - {milestone.message}</p>
            </div>
        </div>,
        { duration: 6000 }
    )

    return true
}

/**
 * Milestone progress indicator component
 */
export function MilestoneProgress({ streak, size = 'md' }: { streak: number; size?: 'sm' | 'md' }) {
    const { progress, next, previous } = getProgressToNextMilestone(streak)

    if (!next) {
        return (
            <div className="flex items-center gap-1 text-amber-500">
                <span className="text-sm">👑</span>
                <span className={size === 'sm' ? 'text-xs' : 'text-sm'}>Legend!</span>
            </div>
        )
    }

    return (
        <div className="flex items-center gap-2">
            <div className={`flex-1 ${size === 'sm' ? 'h-1' : 'h-1.5'} bg-muted rounded-full overflow-hidden`}>
                <div
                    className="h-full bg-gradient-to-r from-primary to-purple-500 rounded-full transition-all duration-500"
                    style={{ width: `${progress}%` }}
                />
            </div>
            <span className={`${size === 'sm' ? 'text-xs' : 'text-sm'} text-muted-foreground`}>
                {next.emoji} {next.days - streak}d
            </span>
        </div>
    )
}

/**
 * Badge showing all achieved milestones
 */
export function MilestoneBadges({ streak }: { streak: number }) {
    const { previous } = getProgressToNextMilestone(streak)
    const [achieved, setAchieved] = useState<Milestone[]>([])

    useEffect(() => {
        // Get all achieved milestones
        const milestones: Milestone[] = []
        const thresholds = [7, 10, 21, 30, 50, 75, 100, 150, 200, 365]
        const allMilestones = [
            { days: 7, emoji: '🌱', title: 'First Week!' } as Milestone,
            { days: 10, emoji: '🔥', title: '10 Day Streak!' } as Milestone,
            { days: 21, emoji: '💪', title: '21 Days!' } as Milestone,
            { days: 30, emoji: '🏆', title: 'One Month!' } as Milestone,
            { days: 50, emoji: '⭐', title: '50 Day Legend!' } as Milestone,
            { days: 75, emoji: '💎', title: '75 Days!' } as Milestone,
            { days: 100, emoji: '🎯', title: 'CENTURY CLUB!' } as Milestone,
            { days: 150, emoji: '🚀', title: '150 Days!' } as Milestone,
            { days: 200, emoji: '👑', title: '200 Day Royalty!' } as Milestone,
            { days: 365, emoji: '🌟', title: 'ONE YEAR!' } as Milestone,
        ]

        for (const m of allMilestones) {
            if (streak >= m.days) {
                milestones.push(m)
            }
        }
        setAchieved(milestones)
    }, [streak])

    if (achieved.length === 0) return null

    return (
        <div className="flex flex-wrap gap-1">
            {achieved.map(m => (
                <span
                    key={m.days}
                    className="text-lg cursor-help"
                    title={`${m.title} (${m.days} days)`}
                >
                    {m.emoji}
                </span>
            ))}
        </div>
    )
}
