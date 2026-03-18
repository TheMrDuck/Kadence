'use client'

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'

interface MissedBlock {
    id: string
    goalId: string | null
    goalName: string
    dayOfWeek: string
    date: string
    plannedMinutes: number
}

interface SmartReschedulerProps {
    weeklyPlanId?: string
    onReschedule?: () => void
}

export default function SmartRescheduler({ weeklyPlanId, onReschedule }: SmartReschedulerProps) {
    const [missedBlocks, setMissedBlocks] = useState<MissedBlock[]>([])
    const [loading, setLoading] = useState(false)
    const [rescheduling, setRescheduling] = useState<string | null>(null)

    const fetchMissedBlocks = useCallback(async () => {
        setLoading(true)
        try {
            const response = await fetch('/api/weekly-plan')
            const data = await response.json()

            if (data.success && data.data?.days) {
                const today = new Date()
                today.setHours(0, 0, 0, 0)

                // days is an array of DailyBlock objects
                const blocks = data.data.days
                const missed: MissedBlock[] = []

                for (const block of blocks) {
                    const blockDate = new Date(block.date)
                    blockDate.setHours(0, 0, 0, 0)

                    if (!block.isCompleted && blockDate < today) {
                        missed.push({
                            id: block.id,
                            goalId: block.goalId,
                            goalName: block.goal?.name || block.goalId || 'Unknown Goal',
                            dayOfWeek: block.dayOfWeek,
                            date: block.date,
                            plannedMinutes: block.plannedMinutes,
                        })
                    }
                }

                setMissedBlocks(missed)
            }
        } catch (error) {
            console.error('Error fetching missed blocks:', error)
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        if (weeklyPlanId) {
            fetchMissedBlocks()
        }
    }, [weeklyPlanId, fetchMissedBlocks])

    const handleReschedule = async (block: MissedBlock, targetDay: 'today' | 'tomorrow') => {
        console.log('Rescheduling block:', block.id, 'to', targetDay)
        setRescheduling(block.id)
        try {
            const targetDate = new Date()
            if (targetDay === 'tomorrow') {
                targetDate.setDate(targetDate.getDate() + 1)
            }
            targetDate.setHours(0, 0, 0, 0)

            // Send explicit date string (YYYY-MM-DD) and dayOfWeek from client timezone
            // to avoid server timezone misinterpretation
            const dayOfWeek = targetDate.toLocaleDateString('en-US', { weekday: 'long' })
            const dateString = `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}-${String(targetDate.getDate()).padStart(2, '0')}`

            const response = await fetch('/api/blocks', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    blockId: block.id,
                    dateString,
                    dayOfWeek,
                }),
            })

            console.log('Response status:', response.status, response.statusText)

            if (!response.ok) {
                toast.error(`Server error: ${response.status}`)
                setRescheduling(null)
                return
            }

            const result = await response.json()
            console.log('Reschedule response:', result)

            if (result.success) {
                toast.success(`Rescheduled "${block.goalName}" to ${targetDay}!`, {
                    description: `${block.plannedMinutes} minutes moved to your schedule`,
                })
                setMissedBlocks(prev => prev.filter(b => b.id !== block.id))
                onReschedule?.()
            } else {
                toast.error(result.error || 'Failed to reschedule')
            }
        } catch (error) {
            console.error('Error rescheduling:', error)
            toast.error('Failed to reschedule block')
        } finally {
            setRescheduling(null)
        }
    }

    const handleDismiss = async (block: MissedBlock) => {
        try {
            await fetch('/api/blocks', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    blockId: block.id,
                    isCompleted: true,
                    actualMinutes: 0,
                }),
            })
            setMissedBlocks(prev => prev.filter(b => b.id !== block.id))
            toast.info(`Dismissed "${block.goalName}"`)
            onReschedule?.()
        } catch {
            setMissedBlocks(prev => prev.filter(b => b.id !== block.id))
            toast.info('Block dismissed')
        }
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
                    {missedBlocks.slice(0, 5).map(block => (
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
                                    onClick={() => handleDismiss(block)}
                                    disabled={rescheduling === block.id}
                                    className="text-muted-foreground hover:text-foreground px-1 text-sm"
                                    title="Dismiss"
                                >
                                    ✕
                                </button>
                            </div>
                        </div>
                    ))}

                    {missedBlocks.length > 5 && (
                        <p className="text-muted-foreground text-xs text-center pt-1">
                            +{missedBlocks.length - 5} more missed blocks
                        </p>
                    )}
                </div>
            )}
        </div>
    )
}
