'use client'

import { useState } from 'react'
import confetti from 'canvas-confetti'
import { toast } from 'sonner'
import { X, Check } from 'lucide-react'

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
                body: JSON.stringify({ action: 'complete', questId: quest.id }),
            })
            const data = await response.json()
            if (data.success) {
                confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } })
                toast.success(`+${quest.xpReward} XP`)
                if (data.data.questComplete) {
                    setTimeout(() => {
                        confetti({ particleCount: 100, spread: 100, origin: { y: 0.6 } })
                        toast.success('Mastery Quest Complete!')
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

    return (
        <div className={`py-2.5 border-b border-border/30 last:border-0 ${quest.isComplete ? 'opacity-50' : ''}`}>
            <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                        <span className={`text-xs tabular-mono ${quest.type === 'daily' ? 'text-primary' : 'text-amber-500'}`}>
                            {quest.type === 'daily' ? 'daily' : 'mastery'}
                        </span>
                        <span className="text-[10px] text-muted-foreground tabular-mono">{quest.difficulty}</span>
                    </div>
                    <p className={`text-sm ${quest.isComplete ? 'line-through text-muted-foreground/60' : 'text-foreground'}`}>
                        {quest.title}
                    </p>
                    {quest.description && (
                        <p className="text-xs text-muted-foreground/70 mt-0.5 leading-relaxed">
                            {quest.description}
                        </p>
                    )}
                    <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground tabular-mono">
                            {quest.progress}/{quest.targetCount}
                        </span>
                        <span className="text-xs text-amber-500 tabular-mono">+{quest.xpReward} XP</span>
                    </div>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                    {!quest.isComplete && (
                        <button
                            onClick={handleComplete}
                            disabled={isCompleting}
                            className="touch-target-sm text-muted-foreground/40 hover:text-emerald-500 transition-colors"
                        >
                            {isCompleting ? (
                                <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 3"><animateTransform attributeName="transform" type="rotate" from="0 7 7" to="360 7 7" dur="0.8s" repeatCount="indefinite"/></circle></svg>
                            ) : (
                                <Check size={14} />
                            )}
                        </button>
                    )}
                    <button onClick={handleDismiss} className="touch-target-sm text-muted-foreground/20 hover:text-red-500 transition-colors">
                        <X size={14} />
                    </button>
                </div>
            </div>
        </div>
    )
}
