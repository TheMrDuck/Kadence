'use client'

import { useState, useCallback, useEffect } from 'react'
import Link from 'next/link'
import confetti from 'canvas-confetti'
import { toast } from 'sonner'
import { useAutoRefresh } from '@/hooks/useAutoRefresh'
import { playSoundIfEnabled } from '@/lib/sounds'

interface DailyBlock {
    id: string
    goalId: string | null
    plannedMinutes: number
    blockType: string
    isCompleted: boolean
    goal?: {
        id: string
        name: string
        type: string
        cognitiveLoad: string
    } | null
}

interface TodaysFocusProps {
    initialBlocks: DailyBlock[]
}

export default function TodaysFocus({ initialBlocks }: TodaysFocusProps) {
    const [blocks, setBlocks] = useState<DailyBlock[]>(initialBlocks)
    const [completing, setCompleting] = useState<string | null>(null)
    const [isSyncing, setIsSyncing] = useState(false)

    const completedCount = blocks.filter(b => b.isCompleted).length
    const totalMinutes = blocks.reduce((sum, b) => sum + b.plannedMinutes, 0)
    const completedMinutes = blocks.filter(b => b.isCompleted).reduce((sum, b) => sum + b.plannedMinutes, 0)
    const progress = totalMinutes > 0 ? Math.round((completedMinutes / totalMinutes) * 100) : 0

    // Fetch latest blocks from server
    const fetchBlocks = useCallback(async () => {
        try {
            const response = await fetch('/api/weekly-plan?userId=default-user')
            const data = await response.json()
            if (data.success && data.data?.days) {
                const today = new Date().toLocaleDateString('en-US', { weekday: 'long' })
                const todaysBlocks = data.data.days.filter(
                    (block: DailyBlock & { dayOfWeek: string }) => block.dayOfWeek === today
                )
                setBlocks(todaysBlocks)
            }
        } catch (error) {
            console.error('Error fetching blocks:', error)
        }
    }, [])

    // Immediately fetch fresh data on mount
    useEffect(() => {
        fetchBlocks()
    }, [fetchBlocks])

    // Auto-refresh every 30 seconds
    useAutoRefresh(fetchBlocks, {
        interval: 30000,
        enabled: true,
        immediate: false, // Already fetching on mount above
        onRefreshStart: () => setIsSyncing(true),
        onRefreshEnd: () => setIsSyncing(false),
    })

    const handleComplete = async (blockId: string) => {
        const block = blocks.find(b => b.id === blockId)
        setCompleting(blockId)
        try {
            const response = await fetch('/api/blocks', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ blockId, isCompleted: true }),
            })

            if (response.ok) {
                // Optimistic update
                const updatedBlocks = blocks.map(b =>
                    b.id === blockId ? { ...b, isCompleted: true } : b
                )
                setBlocks(updatedBlocks)

                // Sound effect
                playSoundIfEnabled('complete')

                // Celebration!
                confetti({
                    particleCount: 80,
                    spread: 70,
                    origin: { y: 0.6 },
                })

                // Toast notification
                toast.success(`Completed: ${block?.goal?.name || 'Task'}`, {
                    description: 'Great work! Keep going! 🚀',
                })

                // Check if ALL blocks are now complete - weekly celebration!
                const allComplete = updatedBlocks.every(b => b.isCompleted)
                if (allComplete && updatedBlocks.length > 0) {
                    setTimeout(() => {
                        playSoundIfEnabled('achievement')
                        // Big confetti burst for all-complete!
                        confetti({
                            particleCount: 200,
                            spread: 180,
                            origin: { y: 0.5 },
                            colors: ['#6366f1', '#8b5cf6', '#a855f7', '#ec4899'],
                        })
                        toast.success('🎉 ALL DONE FOR TODAY!', {
                            description: 'You crushed it! Time to rest and recharge.',
                        })
                    }, 500)
                }
            }
        } catch (error) {
            console.error('Error completing block:', error)
            toast.error('Failed to mark as complete')
        } finally {
            setCompleting(null)
        }
    }

    const handleUndo = async (blockId: string) => {
        setCompleting(blockId)
        try {
            const response = await fetch('/api/blocks', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ blockId, isCompleted: false }),
            })

            if (response.ok) {
                setBlocks(prev => prev.map(b =>
                    b.id === blockId ? { ...b, isCompleted: false } : b
                ))
                toast.info('Block marked as incomplete')
            }
        } catch (error) {
            console.error('Error undoing block:', error)
            toast.error('Failed to undo completion')
        } finally {
            setCompleting(null)
        }
    }

    return (
        <div className="bg-gradient-to-br from-primary/10 to-secondary/30 rounded-2xl p-6 border border-primary/20">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                <div>
                    <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                        <span className="text-2xl">🎯</span>
                        Today&apos;s Focus
                        {/* Sync indicator */}
                        {isSyncing && (
                            <span className="text-xs text-muted-foreground animate-sync-pulse ml-2">
                                ↻ syncing
                            </span>
                        )}
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        {blocks.length > 0
                            ? `${completedCount}/${blocks.length} completed · ${Math.round(completedMinutes / 60)}h of ${Math.round(totalMinutes / 60)}h`
                            : 'No blocks scheduled for today'
                        }
                    </p>
                </div>

                <div className="flex gap-2">
                    <Link
                        href="/week"
                        className="bg-secondary text-foreground px-4 py-2 rounded-lg 
                            hover:bg-secondary/80 transition-colors font-medium text-sm"
                    >
                        📅 View Week
                    </Link>
                    <Link
                        href="/goals"
                        className="bg-primary text-primary-foreground px-4 py-2 rounded-lg 
                            hover:bg-primary/90 transition-colors font-medium text-sm"
                    >
                        🚀 Manage Goals
                    </Link>
                </div>
            </div>

            {/* Progress Bar */}
            {blocks.length > 0 && (
                <div className="mb-4">
                    <div className="w-full bg-muted-foreground/20 rounded-full h-2 overflow-hidden">
                        <div
                            className="bg-gradient-to-r from-emerald-500 to-emerald-400 h-full rounded-full transition-all duration-500"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                </div>
            )}

            {/* Today's Blocks */}
            {blocks.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {blocks.map((block) => (
                        <div
                            key={block.id}
                            className={`p-4 rounded-xl border transition-all group
                                ${block.isCompleted
                                    ? 'bg-emerald-500/10 border-emerald-500/30'
                                    : block.blockType === 'PRIMARY'
                                        ? 'bg-background border-primary/30 hover:border-primary/60'
                                        : 'bg-background/80 border-border hover:border-primary/30'
                                }`}
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex-1 min-w-0">
                                    <p className={`font-medium truncate ${block.isCompleted ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                                        {block.goal?.name || 'Task'}
                                    </p>
                                    <p className="text-muted-foreground text-sm mt-1">
                                        {block.plannedMinutes} min
                                        {block.blockType === 'PRIMARY' && (
                                            <span className="text-primary ml-2">● Primary</span>
                                        )}
                                        {block.goal?.cognitiveLoad === 'HEAVY' && (
                                            <span className="text-amber-500 ml-2">🧠 Heavy</span>
                                        )}
                                    </p>
                                </div>

                                {/* Completion Button */}
                                {block.isCompleted ? (
                                    <button
                                        onClick={() => handleUndo(block.id)}
                                        disabled={completing === block.id}
                                        className="text-emerald-500 hover:text-muted-foreground 
                                            transition-colors text-xl p-1"
                                        title="Undo completion"
                                    >
                                        {completing === block.id ? '⏳' : '✓'}
                                    </button>
                                ) : (
                                    <div className="flex items-center gap-1">
                                        {/* Start Focus Button */}
                                        {block.goal && (
                                            <Link
                                                href={`/focus?goalId=${block.goalId}`}
                                                className="text-muted-foreground hover:text-primary 
                                                    transition-colors text-sm p-1 
                                                    opacity-0 group-hover:opacity-100"
                                                title="Start focus session"
                                            >
                                                ⏱️
                                            </Link>
                                        )}
                                        <button
                                            onClick={() => handleComplete(block.id)}
                                            disabled={completing === block.id}
                                            className="text-muted-foreground hover:text-emerald-500 
                                                transition-colors text-xl p-1 
                                                opacity-50 group-hover:opacity-100"
                                            title="Mark as complete"
                                        >
                                            {completing === block.id ? '⏳' : '○'}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="text-center py-6 text-muted-foreground">
                    <p className="text-3xl mb-2">📝</p>
                    <p>No plan for today. <Link href="/week" className="text-primary hover:underline">Create a weekly plan</Link> to get started!</p>
                </div>
            )}

            {/* All Done Message */}
            {blocks.length > 0 && completedCount === blocks.length && (
                <div className="mt-4 text-center py-4 bg-emerald-500/20 rounded-xl border border-emerald-500/30">
                    <p className="text-2xl mb-1">🎉</p>
                    <p className="text-emerald-400 font-semibold">All done for today!</p>
                    <p className="text-muted-foreground text-sm">Great work! Rest and recharge.</p>
                </div>
            )}
        </div>
    )
}
