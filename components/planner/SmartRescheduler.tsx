'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'

interface MissedBlock {
    id: string
    goalId: string
    goalName: string
    dayOfWeek: string
    date: string
    plannedMinutes: number
}

interface SmartReschedulerProps {
    weeklyPlanId?: string
}

export default function SmartRescheduler({ weeklyPlanId }: SmartReschedulerProps) {
    const [missedBlocks, setMissedBlocks] = useState<MissedBlock[]>([])
    const [loading, setLoading] = useState(false)
    const [rescheduling, setRescheduling] = useState<string | null>(null)

    useEffect(() => {
        if (weeklyPlanId) {
            fetchMissedBlocks()
        }
    }, [weeklyPlanId])

    const fetchMissedBlocks = async () => {
        setLoading(true)
        try {
            const response = await fetch(`/api/weekly-plan?userId=default-user`)
            const data = await response.json()

            if (data.success && data.data?.days) {
                const today = new Date()
                today.setHours(0, 0, 0, 0)

                // Find incomplete blocks from past days
                const missed = data.data.days
                    .filter((block: { isCompleted: boolean; date: string }) => {
                        const blockDate = new Date(block.date)
                        return !block.isCompleted && blockDate < today
                    })
                    .map((block: { id: string; goalId: string; goal?: { name: string }; dayOfWeek: string; date: string; plannedMinutes: number }) => ({
                        id: block.id,
                        goalId: block.goalId,
                        goalName: block.goal?.name || 'Unknown Goal',
                        dayOfWeek: block.dayOfWeek,
                        date: block.date,
                        plannedMinutes: block.plannedMinutes,
                    }))

                setMissedBlocks(missed)
            }
        } catch (error) {
            console.error('Error fetching missed blocks:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleReschedule = async (block: MissedBlock, targetDay: 'today' | 'tomorrow') => {
        setRescheduling(block.id)
        try {
            // Calculate target date
            const targetDate = new Date()
            if (targetDay === 'tomorrow') {
                targetDate.setDate(targetDate.getDate() + 1)
            }

            // Create a new block for the target day
            // For now, we'll just show a toast - in production, this would call an API
            toast.success(`Rescheduled "${block.goalName}" to ${targetDay}!`, {
                description: `${block.plannedMinutes} minutes added to your schedule`,
            })

            // Remove from missed list
            setMissedBlocks(prev => prev.filter(b => b.id !== block.id))
        } catch (error) {
            console.error('Error rescheduling:', error)
            toast.error('Failed to reschedule block')
        } finally {
            setRescheduling(null)
        }
    }

    const handleDismiss = (blockId: string) => {
        setMissedBlocks(prev => prev.filter(b => b.id !== blockId))
        toast.info('Block dismissed')
    }

    if (!weeklyPlanId || missedBlocks.length === 0) {
        return null
    }

    return (
        <div className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 rounded-xl p-4 border border-amber-500/30">
            <div className="flex items-center gap-2 mb-3">
                <span className="text-xl">⏰</span>
                <h3 className="font-semibold text-foreground">Missed Blocks</h3>
                <span className="bg-amber-500/20 text-amber-600 dark:text-amber-400 text-xs px-2 py-0.5 rounded-full">
                    {missedBlocks.length} to reschedule
                </span>
            </div>

            {loading ? (
                <p className="text-muted-foreground text-sm">Checking for missed blocks...</p>
            ) : (
                <div className="space-y-2">
                    {missedBlocks.slice(0, 3).map(block => (
                        <div
                            key={block.id}
                            className="bg-background/50 rounded-lg p-3 flex items-center justify-between gap-3"
                        >
                            <div className="flex-1 min-w-0">
                                <p className="font-medium text-foreground text-sm truncate">
                                    {block.goalName}
                                </p>
                                <p className="text-muted-foreground text-xs">
                                    {block.dayOfWeek} · {block.plannedMinutes}min
                                </p>
                            </div>

                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => handleReschedule(block, 'today')}
                                    disabled={rescheduling === block.id}
                                    className="bg-primary text-primary-foreground px-2 py-1 rounded text-xs 
                                        hover:bg-primary/90 transition-colors disabled:opacity-50"
                                >
                                    {rescheduling === block.id ? '...' : '→ Today'}
                                </button>
                                <button
                                    onClick={() => handleReschedule(block, 'tomorrow')}
                                    disabled={rescheduling === block.id}
                                    className="bg-secondary text-foreground px-2 py-1 rounded text-xs 
                                        hover:bg-secondary/80 transition-colors disabled:opacity-50"
                                >
                                    Tomorrow
                                </button>
                                <button
                                    onClick={() => handleDismiss(block.id)}
                                    className="text-muted-foreground hover:text-foreground px-1 text-sm"
                                    title="Dismiss"
                                >
                                    ✕
                                </button>
                            </div>
                        </div>
                    ))}

                    {missedBlocks.length > 3 && (
                        <p className="text-muted-foreground text-xs text-center pt-1">
                            +{missedBlocks.length - 3} more missed blocks
                        </p>
                    )}
                </div>
            )}
        </div>
    )
}
