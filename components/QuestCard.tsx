'use client'

import { useState } from 'react'
import confetti from 'canvas-confetti'
import { toast } from 'sonner'

interface Quest {
    id: string
    title: string
    description: string | null
    type: string
    difficulty: string
    xpReward: number
    targetCount: number
    category: string | null
    todayCompletions: number
    progress: number
    isComplete: boolean
}

interface QuestCardProps {
    quest: Quest
    onComplete?: (questId: string, xpEarned: number) => void
    onDismiss?: (questId: string) => void
}

const CATEGORY_COLORS: Record<string, string> = {
    focus: 'bg-blue-500/20 text-blue-400',
    health: 'bg-green-500/20 text-green-400',
    learning: 'bg-purple-500/20 text-purple-400',
    social: 'bg-orange-500/20 text-orange-400',
}

const DIFFICULTY_COLORS: Record<string, { bg: string; text: string }> = {
    easy: { bg: 'bg-green-500/20', text: 'text-green-400' },
    medium: { bg: 'bg-yellow-500/20', text: 'text-yellow-400' },
    hard: { bg: 'bg-red-500/20', text: 'text-red-400' },
}

export default function QuestCard({ quest, onComplete, onDismiss }: QuestCardProps) {
    const [isCompleting, setIsCompleting] = useState(false)

    const handleDismiss = async () => {
        if (!onDismiss) return
        
        try {
            await fetch(`/api/quests?id=${quest.id}`, { method: 'DELETE' })
            onDismiss(quest.id)
            toast.success('Quest dismissed')
        } catch (error) {
            console.error('Error dismissing quest:', error)
            toast.error('Failed to dismiss quest')
        }
    }

    const handleComplete = async () => {
        if (isCompleting || quest.isComplete) return

        setIsCompleting(true)
        try {
            const response = await fetch('/api/quests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'complete',
                    questId: quest.id,
                }),
            })

            const data = await response.json()

            if (data.success) {
                // Trigger confetti for completion
                confetti({
                    particleCount: 50,
                    spread: 60,
                    origin: { y: 0.7 },
                })

                toast.success(`+${quest.xpReward} XP earned!`, {
                    description: quest.title,
                })

                if (data.data.questComplete) {
                    setTimeout(() => {
                        confetti({
                            particleCount: 100,
                            spread: 100,
                            origin: { y: 0.6 },
                        })
                        toast.success('🏆 Mastery Quest Complete!', {
                            description: 'You\'ve earned a badge!',
                        })
                    }, 500)
                }

                onComplete?.(quest.id, quest.xpReward)
            } else {
                toast.error(data.error || 'Failed to complete quest')
            }
        } catch (error) {
            console.error('Error completing quest:', error)
            toast.error('Failed to complete quest')
        } finally {
            setIsCompleting(false)
        }
    }

    const categoryColor = CATEGORY_COLORS[quest.category || 'learning']
    const difficultyStyle = DIFFICULTY_COLORS[quest.difficulty] || DIFFICULTY_COLORS.medium

    return (
        <div
            className={`relative bg-card rounded-xl p-4 border transition-all ${
                quest.isComplete
                    ? 'border-green-500/50 bg-green-500/5'
                    : 'border-border hover:border-primary/50'
            }`}
        >
            {/* Header */}
            <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${quest.type === 'daily' ? 'bg-primary/20 text-primary' : 'bg-amber-500/20 text-amber-400'}`}>
                        {quest.type === 'daily' ? '📅 Daily' : '🏆 Mastery'}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${categoryColor}`}>
                        {quest.category}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={handleDismiss}
                        className="text-muted-foreground hover:text-foreground text-xs p-1 rounded hover:bg-secondary/50"
                        title="Dismiss quest"
                    >
                        ✕
                    </button>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${difficultyStyle.bg} ${difficultyStyle.text}`}>
                        {quest.difficulty}
                    </span>
                </div>
            </div>

            {/* Title & Description */}
            <h4 className="font-semibold text-sm mb-1">{quest.title}</h4>
            {quest.description && (
                <p className="text-xs text-muted-foreground mb-3">{quest.description}</p>
            )}

            {/* Progress */}
            <div className="mb-3">
                <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-medium">
                        {quest.progress}/{quest.targetCount}
                    </span>
                </div>
                <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div
                        className={`h-full transition-all duration-300 ${
                            quest.isComplete ? 'bg-green-500' : 'bg-primary'
                        }`}
                        style={{ width: `${Math.min((quest.todayCompletions / quest.targetCount) * 100, 100)}%` }}
                    />
                </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 text-sm">
                    <span className="text-amber-500">⭐</span>
                    <span className="font-bold text-amber-500">+{quest.xpReward} XP</span>
                </div>

                <button
                    onClick={handleComplete}
                    disabled={isCompleting || quest.isComplete}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        quest.isComplete
                            ? 'bg-green-500/20 text-green-400 cursor-default'
                            : 'bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50'
                    }`}
                >
                    {quest.isComplete ? '✓ Complete' : isCompleting ? '...' : 'Mark Done'}
                </button>
            </div>

            {/* Complete badge */}
            {quest.isComplete && (
                <div className="absolute -top-2 -right-2 bg-green-500 text-white text-xs px-2 py-0.5 rounded-full font-bold">
                    ✓
                </div>
            )}
        </div>
    )
}
