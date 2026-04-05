'use client'

import { useState, useCallback, useEffect } from 'react'
import Link from 'next/link'
import EmptyState from '../EmptyState'
import confetti from 'canvas-confetti'
import { toast } from 'sonner'
import { useAutoRefresh } from '@/hooks/useAutoRefresh'
import { playSoundIfEnabled } from '@/lib/sounds'

interface SubGoal {
    id: string
    name: string
    description?: string | null
    order: number
    isCompleted: boolean
    completedAt?: string | null
    currentStreak: number
    lastCompletedAt?: string | null
}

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
        subGoals?: SubGoal[]
    } | null
}

interface TodaysFocusProps {
    initialBlocks: DailyBlock[]
}

// Check if a subtask was completed today
function isCompletedToday(completedAt?: string | null): boolean {
    if (!completedAt) return false
    const completed = new Date(completedAt)
    const today = new Date()
    return (
        completed.getFullYear() === today.getFullYear() &&
        completed.getMonth() === today.getMonth() &&
        completed.getDate() === today.getDate()
    )
}

export default function TodaysFocus({ initialBlocks }: TodaysFocusProps) {
    const [blocks, setBlocks] = useState<DailyBlock[]>(initialBlocks)
    const [completing, setCompleting] = useState<string | null>(null)
    const [completingSubGoal, setCompletingSubGoal] = useState<string | null>(null)
    const [expandedBlocks, setExpandedBlocks] = useState<Set<string>>(new Set())
    const [isSyncing, setIsSyncing] = useState(false)

    // Auto-expand blocks that have subtasks on mount
    useEffect(() => {
        const idsWithSubGoals = blocks
            .filter(b => (b.goal?.subGoals?.length ?? 0) > 0)
            .map(b => b.id)
        if (idsWithSubGoals.length > 0) {
            setExpandedBlocks(new Set(idsWithSubGoals))
        }
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    const completedCount = blocks.filter(b => b.isCompleted).length
    const totalMinutes = blocks.reduce((sum, b) => sum + b.plannedMinutes, 0)
    const completedMinutes = blocks.filter(b => b.isCompleted).reduce((sum, b) => sum + b.plannedMinutes, 0)
    const progress = totalMinutes > 0 ? Math.round((completedMinutes / totalMinutes) * 100) : 0

    // Fetch latest blocks from server
    const fetchBlocks = useCallback(async () => {
        try {
            const response = await fetch('/api/weekly-plan')
            if (!response.ok) {
                console.error('[BLOCKS] API error:', response.status)
                return
            }
            const data = await response.json()
            if (data.success && data.data?.days) {
                const today = new Date().toLocaleDateString('en-US', { weekday: 'long' })
                const todaysBlocks = data.data.days.filter(
                    (block: DailyBlock & { dayOfWeek: string }) => block.dayOfWeek === today
                )
                setBlocks(todaysBlocks)
            }
        } catch (error) {
            console.error('[BLOCKS] Error fetching blocks:', error)
        }
    }, [])

    // Immediately fetch fresh data on mount (run once, not on fetchBlocks change)
    useEffect(() => {
        console.log('[BLOCKS] Component mounted, fetching initial data')
        fetchBlocks()
    }, []) // Empty deps - run only on mount

    // Auto-refresh every 30 seconds
    useAutoRefresh(fetchBlocks, { interval: 30000 })

    const toggleExpand = (blockId: string) => {
        setExpandedBlocks(prev => {
            const next = new Set(prev)
            if (next.has(blockId)) {
                next.delete(blockId)
            } else {
                next.add(blockId)
            }
            return next
        })
    }

    const handleComplete = async (blockId: string) => {
        setCompleting(blockId)
        setIsSyncing(true)
        try {
            // Optimistic update
            setBlocks(prev =>
                prev.map(b => b.id === blockId ? { ...b, isCompleted: true } : b)
            )

            const response = await fetch('/api/blocks', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ blockId, isCompleted: true }),
            })

            if (!response.ok) {
                // Revert
                setBlocks(prev =>
                    prev.map(b => b.id === blockId ? { ...b, isCompleted: false } : b)
                )
                toast.error('Failed to mark block as complete')
                return
            }

            // Play sound and show toast
            playSoundIfEnabled('complete')
            toast.success('Block completed! 🎉')

            // Check if all blocks are complete
            const updatedBlocks = blocks.map(b => b.id === blockId ? { ...b, isCompleted: true } : b)
            const allComplete = updatedBlocks.every(b => b.isCompleted)

            if (allComplete && blocks.length > 0) {
                // 🎉 All done celebration
                confetti({
                    particleCount: 100,
                    spread: 70,
                    origin: { y: 0.6 },
                })
                toast.success('All blocks completed! Amazing day! 🌟', { duration: 5000 })
            }
        } catch (error) {
            console.error('Error completing block:', error)
            // Revert
            setBlocks(prev =>
                prev.map(b => b.id === blockId ? { ...b, isCompleted: false } : b)
            )
            toast.error('Failed to complete block')
        } finally {
            setCompleting(null)
            setIsSyncing(false)
        }
    }

    const handleUndo = async (blockId: string) => {
        setCompleting(blockId)
        setIsSyncing(true)
        try {
            setBlocks(prev =>
                prev.map(b => b.id === blockId ? { ...b, isCompleted: false } : b)
            )

            const response = await fetch('/api/blocks', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ blockId, isCompleted: false }),
            })

            if (!response.ok) {
                setBlocks(prev =>
                    prev.map(b => b.id === blockId ? { ...b, isCompleted: true } : b)
                )
                toast.error('Failed to undo')
            }
        } catch (error) {
            console.error('Error undoing block:', error)
            setBlocks(prev =>
                prev.map(b => b.id === blockId ? { ...b, isCompleted: true } : b)
            )
        } finally {
            setCompleting(null)
            setIsSyncing(false)
        }
    }

    const handleSubGoalToggle = async (blockId: string, subGoal: SubGoal) => {
        const isCurrentlyDone = isCompletedToday(subGoal.completedAt)
        const newCompleted = !isCurrentlyDone
        setCompletingSubGoal(subGoal.id)
        setIsSyncing(true)

        try {
            // Optimistic update
            setBlocks(prev => prev.map(b => {
                if (b.id !== blockId || !b.goal?.subGoals) return b
                return {
                    ...b,
                    goal: {
                        ...b.goal,
                        subGoals: b.goal.subGoals.map(sg =>
                            sg.id === subGoal.id
                                ? {
                                    ...sg,
                                    isCompleted: newCompleted,
                                    completedAt: newCompleted ? new Date().toISOString() : null,
                                    currentStreak: newCompleted ? sg.currentStreak + 1 : sg.currentStreak,
                                }
                                : sg
                        ),
                    },
                }
            }))

            const response = await fetch('/api/subgoals', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ subGoalId: subGoal.id, isCompleted: newCompleted }),
            })

            if (!response.ok) {
                // Revert
                await fetchBlocks()
                toast.error('Failed to update subtask')
                return
            }

            if (newCompleted) {
                playSoundIfEnabled('complete')

                // Check if all subtasks for this block are now complete
                const block = blocks.find(b => b.id === blockId)
                if (block?.goal?.subGoals) {
                    const allSubDone = block.goal.subGoals.every(sg =>
                        sg.id === subGoal.id ? true : isCompletedToday(sg.completedAt)
                    )
                    if (allSubDone && !block.isCompleted) {
                        // Auto-complete the block
                        await handleComplete(blockId)
                        toast.success(`All ${block.goal.name} subtasks done! 🎉`)
                    } else {
                        toast.success(`${subGoal.name} ✓`)
                    }
                }
            }
        } catch (error) {
            console.error('Error toggling subtask:', error)
            await fetchBlocks()
            toast.error('Failed to update subtask')
        } finally {
            setCompletingSubGoal(null)
            setIsSyncing(false)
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
                    {blocks.map((block) => {
                        const subGoals = block.goal?.subGoals || []
                        const hasSubGoals = subGoals.length > 0
                        const isExpanded = expandedBlocks.has(block.id)
                        const subDoneToday = subGoals.filter(sg => isCompletedToday(sg.completedAt)).length

                        return (
                            <div
                                key={block.id}
                                className={`rounded-xl border transition-all group
                                    ${block.isCompleted
                                        ? 'bg-emerald-500/10 border-emerald-500/30'
                                        : block.blockType === 'PRIMARY'
                                            ? 'bg-background border-primary/30 hover:border-primary/60'
                                            : 'bg-background/80 border-border hover:border-primary/30'
                                    }`}
                            >
                                {/* Block Header */}
                                <div className="p-4">
                                    <div className="flex items-start justify-between">
                                        <div
                                            className={`flex-1 min-w-0 ${hasSubGoals ? 'cursor-pointer' : ''}`}
                                            onClick={() => hasSubGoals && toggleExpand(block.id)}
                                        >
                                            <p className={`font-medium truncate ${block.isCompleted ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                                                {hasSubGoals && (
                                                    <span className="mr-1 text-muted-foreground text-xs">
                                                        {isExpanded ? '▼' : '▶'}
                                                    </span>
                                                )}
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
                                                {hasSubGoals && (
                                                    <span className={`ml-2 ${subDoneToday === subGoals.length ? 'text-emerald-500' : 'text-muted-foreground'}`}>
                                                        {subDoneToday}/{subGoals.length} subtasks
                                                    </span>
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
                                                {!hasSubGoals && (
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
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Subtasks Checklist */}
                                {hasSubGoals && isExpanded && (
                                    <div className="border-t border-border/50 px-4 pb-3 pt-2 space-y-1.5">
                                        {subGoals.map(sg => {
                                            const isDoneToday = isCompletedToday(sg.completedAt)
                                            return (
                                                <button
                                                    key={sg.id}
                                                    onClick={() => handleSubGoalToggle(block.id, sg)}
                                                    disabled={completingSubGoal === sg.id || block.isCompleted}
                                                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm transition-all
                                                        ${isDoneToday
                                                            ? 'bg-emerald-500/10 text-muted-foreground'
                                                            : 'hover:bg-secondary/50 text-foreground'
                                                        }
                                                        ${block.isCompleted ? 'opacity-50' : ''}
                                                    `}
                                                >
                                                    {/* Checkbox */}
                                                    <span className={`flex-shrink-0 w-4 h-4 rounded border flex items-center justify-center text-[10px]
                                                        ${isDoneToday
                                                            ? 'bg-emerald-500 border-emerald-500 text-white'
                                                            : 'border-muted-foreground/40'
                                                        }
                                                    `}>
                                                        {completingSubGoal === sg.id ? '·' : isDoneToday ? '✓' : ''}
                                                    </span>

                                                    {/* Name */}
                                                    <span className={`flex-1 text-left ${isDoneToday ? 'line-through' : ''}`}>
                                                        {sg.name}
                                                    </span>

                                                    {/* Streak badge */}
                                                    {sg.currentStreak > 0 && (
                                                        <span className="text-amber-500 text-xs flex-shrink-0">
                                                            🔥{sg.currentStreak}
                                                        </span>
                                                    )}
                                                </button>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            ) : (
                <div className="text-center py-6">
                    <EmptyState
                        icon="📅"
                        title="No plan for today"
                        description="Create a weekly plan to get started, or regenerate this week."
                        action={{
                            label: 'Go to Week',
                            onClick: () => window.location.href = '/week'
                        }}
                    />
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
