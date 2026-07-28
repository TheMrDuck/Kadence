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

interface SubGoalCompletion {
    subGoalId: string
    isCompleted: boolean
    completedAt?: string | null
}

interface DailyBlock {
    id: string
    goalId: string | null
    plannedMinutes: number
    actualMinutes?: number | null
    blockType: string
    isCompleted: boolean
    isSkipped?: boolean
    skipReason?: string | null
    subGoalCompletions?: SubGoalCompletion[]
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

    // Time prompt modal state
    const [completingBlock, setCompletingBlock] = useState<string | null>(null)
    const [customMinutes, setCustomMinutes] = useState<string>('')
    const [showCustomTime, setShowCustomTime] = useState(false)

    // Skip picker state
    const [skippingBlock, setSkippingBlock] = useState<string | null>(null)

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

    // Immediately fetch fresh data on mount
    useEffect(() => {
        // Fetching initial data
        fetchBlocks()
    }, [fetchBlocks])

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

    const handleComplete = async (blockId: string, actualMinutes?: number) => {
        setCompleting(blockId)
        setCompletingBlock(null)
        setIsSyncing(true)
        try {
            // Optimistic update
            setBlocks(prev =>
                prev.map(b => b.id === blockId ? { ...b, isCompleted: true, actualMinutes: actualMinutes || b.plannedMinutes } : b)
            )

            const response = await fetch('/api/blocks', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ blockId, isCompleted: true, actualMinutes: actualMinutes }),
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

            // Dispatch event for DayArc sync
            window.dispatchEvent(new CustomEvent('blockCompleted'))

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
        const block = blocks.find(b => b.id === blockId)
        const blockCompletion = block?.subGoalCompletions?.find(c => c.subGoalId === subGoal.id)
        const isCurrentlyDone = blockCompletion?.isCompleted ?? false
        const newCompleted = !isCurrentlyDone
        setCompletingSubGoal(subGoal.id)
        setIsSyncing(true)

        try {
            // Optimistic update
            setBlocks(prev => prev.map(b => {
                if (b.id !== blockId) return b
                const existingCompletion = b.subGoalCompletions?.find(c => c.subGoalId === subGoal.id)
                const newCompletions = existingCompletion
                    ? (b.subGoalCompletions || []).map(c =>
                        c.subGoalId === subGoal.id
                            ? { ...c, isCompleted: newCompleted, completedAt: newCompleted ? new Date().toISOString() : null }
                            : c
                    )
                    : [...(b.subGoalCompletions || []), { subGoalId: subGoal.id, isCompleted: newCompleted, completedAt: newCompleted ? new Date().toISOString() : null }]
                return { ...b, subGoalCompletions: newCompletions }
            }))

            const response = await fetch('/api/subgoals', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ subGoalId: subGoal.id, isCompleted: newCompleted, dailyBlockId: blockId }),
            })

            if (!response.ok) {
                await fetchBlocks()
                toast.error('Failed to update subtask')
                return
            }

            if (newCompleted) {
                playSoundIfEnabled('complete')

                // Check if all subtasks for this block are now complete
                if (block?.goal?.subGoals) {
                    const allSubDone = block.goal.subGoals.every(sg => {
                        if (sg.id === subGoal.id) return true
                        const completion = block.subGoalCompletions?.find(c => c.subGoalId === sg.id)
                        return completion?.isCompleted ?? false
                    })
                    if (allSubDone && !block.isCompleted) {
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

    const handleSkip = async (blockId: string, skipReason: string) => {
        setSkippingBlock(null)
        setIsSyncing(true)
        try {
            setBlocks(prev =>
                prev.map(b => b.id === blockId ? { ...b, isSkipped: true, skipReason } : b)
            )

            const response = await fetch('/api/blocks', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ blockId, isSkipped: true, skipReason }),
            })

            if (!response.ok) {
                await fetchBlocks()
                toast.error('Failed to skip block')
            } else {
                toast.success('Block skipped')
            }
        } catch (error) {
            console.error('Error skipping block:', error)
            await fetchBlocks()
        } finally {
            setIsSyncing(false)
        }
    }

    const openTimePrompt = (blockId: string) => {
        const block = blocks.find(b => b.id === blockId)
        if (block) {
            setCompletingBlock(blockId)
            setCustomMinutes(block.plannedMinutes.toString())
            setShowCustomTime(false)
        }
    }

    const confirmComplete = () => {
        if (!completingBlock) return
        const block = blocks.find(b => b.id === completingBlock)
        const minutes = showCustomTime ? parseInt(customMinutes) : (block?.plannedMinutes || 25)
        if (minutes > 0 && minutes <= 480) {
            handleComplete(completingBlock, minutes)
        }
    }

    const confirmCompleteWithMinutes = (minutes: number) => {
        if (!completingBlock) return
        handleComplete(completingBlock, minutes)
    }

    return (
        <div>
            {/* Progress Bar */}
            {blocks.length > 0 && (
                <div className="mb-4">
                    <div className="w-full bg-muted/50 rounded-full h-1.5 overflow-hidden">
                        <div
                            className="h-full rounded-full ink-fill"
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
                        const subDoneToday = subGoals.filter(sg => {
                            const completion = block.subGoalCompletions?.find(c => c.subGoalId === sg.id)
                            return completion?.isCompleted ?? false
                        }).length

                        return (
                            <div
                                key={block.id}
                                className={`rounded-md border transition-all group
                                    ${block.isCompleted
                                        ? 'bg-primary/5 border-primary/20'
                                        : block.blockType === 'PRIMARY'
                                            ? 'bg-card border-primary/20 hover:border-primary/40'
                                            : 'bg-card border-border/50 hover:border-border'
                                    }`}
                            >
                                {/* Block Header */}
                                <div className="p-3.5">
                                    <div className="flex items-start justify-between">
                                        <div
                                            className={`flex-1 min-w-0 ${hasSubGoals ? 'cursor-pointer' : ''}`}
                                            onClick={() => hasSubGoals && toggleExpand(block.id)}
                                        >
                                            <p className={`font-medium text-sm truncate ${block.isCompleted ? 'line-through text-muted-foreground' : block.isSkipped ? 'text-muted-foreground/50 italic' : 'text-foreground'}`}>
                                                {block.isSkipped && <span className="mr-1 text-amber-400/60 text-xs">⏭ Skipped:</span>}
                                                {hasSubGoals && (
                                                    <span className="mr-1 text-muted-foreground/50 text-xs">
                                                        {isExpanded ? '▾' : '▸'}
                                                    </span>
                                                )}
                                                {block.goal?.name || 'Task'}
                                            </p>
                                            <p className="text-muted-foreground text-xs mt-1 tabular-mono">
                                                {block.plannedMinutes} min
                                                {block.blockType === 'PRIMARY' && (
                                                    <span className="text-primary ml-1.5">primary</span>
                                                )}
                                                {block.goal?.cognitiveLoad === 'HEAVY' && (
                                                    <span className="text-amber-500 ml-1.5">heavy</span>
                                                )}
                                                {hasSubGoals && (
                                                    <span className={`ml-1.5 ${subDoneToday === subGoals.length ? 'text-emerald-500' : ''}`}>
                                                        {subDoneToday}/{subGoals.length}
                                                    </span>
                                                )}
                                            </p>
                                        </div>

                                        {/* Completion Button */}
                                        {block.isCompleted ? (
                                            <button
                                                onClick={() => handleUndo(block.id)}
                                                disabled={completing === block.id}
                                                className="text-primary hover:text-muted-foreground transition-colors p-1"
                                                title="Undo completion"
                                            >
                                                {completing === block.id ? (
                                                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4"><animateTransform attributeName="transform" type="rotate" from="0 8 8" to="360 8 8" dur="1s" repeatCount="indefinite"/></circle></svg>
                                                ) : (
                                                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8L6.5 11.5L13 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                                )}
                                            </button>
                                        ) : (
                                            <div className="flex items-center gap-1">
                                                {block.goal && (
                                                    <Link
                                                        href={`/focus?goalId=${block.goalId}&blockId=${block.id}`}
                                                        className="text-muted-foreground/50 hover:text-primary transition-colors p-1 opacity-0 group-hover:opacity-100"
                                                        title="Start focus session"
                                                    >
                                                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2"/><path d="M7 4V7L9 8.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                                                    </Link>
                                                )}
                                                {!hasSubGoals && (
                                                    <>
                                                        <button
                                                            onClick={() => openTimePrompt(block.id)}
                                                            disabled={completing === block.id}
                                                            className="text-muted-foreground/50 hover:text-emerald-500 transition-colors p-1 opacity-50 group-hover:opacity-100"
                                                            title="Mark as complete"
                                                        >
                                                            {completing === block.id ? (
                                                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4"><animateTransform attributeName="transform" type="rotate" from="0 8 8" to="360 8 8" dur="1s" repeatCount="indefinite"/></circle></svg>
                                                            ) : (
                                                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5"/></svg>
                                                            )}
                                                        </button>
                                                        <button
                                                            onClick={() => setSkippingBlock(block.id)}
                                                            className="text-muted-foreground/50 hover:text-amber-500 transition-colors p-1 opacity-0 group-hover:opacity-100"
                                                            title="Skip block"
                                                        >
                                                            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3 3L11 7L3 11V3Z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/><line x1="11" y1="3" x2="11" y2="11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Subtasks Checklist */}
                                {hasSubGoals && isExpanded && (
                                    <div className="border-t border-border/30 px-3.5 pb-3 pt-2 space-y-1">
                                        {subGoals.map(sg => {
                                            const completion = block.subGoalCompletions?.find(c => c.subGoalId === sg.id)
                                            const isDoneToday = completion?.isCompleted ?? false
                                            return (
                                                <button
                                                    key={sg.id}
                                                    onClick={() => handleSubGoalToggle(block.id, sg)}
                                                    disabled={completingSubGoal === sg.id || block.isCompleted}
                                                    className={`w-full flex items-center gap-2 px-2 py-1 rounded text-xs transition-all
                                                        ${isDoneToday
                                                            ? 'bg-primary/5 text-muted-foreground'
                                                            : 'hover:bg-secondary/50 text-foreground'
                                                        }
                                                        ${block.isCompleted ? 'opacity-50' : ''}
                                                    `}
                                                >
                                                    <span className={`flex-shrink-0 w-3.5 h-3.5 rounded-sm border flex items-center justify-center
                                                        ${isDoneToday
                                                            ? 'bg-primary border-primary text-primary-foreground'
                                                            : 'border-muted-foreground/30'
                                                        }
                                                    `}>
                                                        {completingSubGoal === sg.id ? '' : isDoneToday ? (
                                                            <svg width="8" height="8" viewBox="0 0 8 8" fill="none"><path d="M1.5 4L3.5 6L6.5 2" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                                        ) : ''}
                                                    </span>
                                                    <span className={`flex-1 text-left ${isDoneToday ? 'line-through' : ''}`}>
                                                        {sg.name}
                                                    </span>
                                                    {sg.currentStreak > 0 && (
                                                        <span className="text-amber-500 text-[10px] tabular-mono flex-shrink-0">
                                                            {sg.currentStreak}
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
                <div className="mt-5 text-center py-4 bg-primary/5 rounded-md border border-primary/20">
                    <p className="font-serif text-foreground">All done for today.</p>
                    <p className="text-muted-foreground text-sm mt-0.5">Rest and recharge.</p>
                </div>
            )}

            {/* Time Prompt Modal */}
            {completingBlock && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setCompletingBlock(null)}>
                    <div className="bg-card border border-border rounded-xl p-4 w-80 shadow-xl" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-sm font-medium text-foreground mb-3">How long did you spend?</h3>
                        {(() => {
                            const block = blocks.find(b => b.id === completingBlock)
                            return block ? (
                                <p className="text-xs text-muted-foreground mb-3">{block.goal?.name || 'Task'} — planned {block.plannedMinutes} min</p>
                            ) : null
                        })()}
                        <div className="flex flex-wrap gap-2 mb-3">
                            {(() => {
                                const block = blocks.find(b => b.id === completingBlock)
                                const planned = block?.plannedMinutes || 25
                                const options = [planned, 25, 50, 75].filter((v, i, a) => a.indexOf(v) === i)
                                return options.map(mins => (
                                    <button
                                        key={mins}
                                        onClick={() => { setCustomMinutes(mins.toString()); setShowCustomTime(false); confirmCompleteWithMinutes(mins) }}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${mins === planned ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80 text-foreground'}`}
                                    >
                                        {mins} min{mins === planned ? ' (planned)' : ''}
                                    </button>
                                ))
                            })()}
                            <button
                                onClick={() => setShowCustomTime(true)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${showCustomTime ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80 text-foreground'}`}
                            >
                                Custom
                            </button>
                        </div>
                        {showCustomTime && (
                            <div className="flex items-center gap-2 mb-3">
                                <input
                                    type="number"
                                    min="1"
                                    max="480"
                                    value={customMinutes}
                                    onChange={(e) => setCustomMinutes(e.target.value)}
                                    className="flex-1 px-3 py-1.5 rounded-lg bg-muted border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                                    placeholder="Minutes"
                                    autoFocus
                                />
                                <span className="text-xs text-muted-foreground">min</span>
                            </div>
                        )}
                        <div className="flex justify-end gap-2">
                            <button
                                onClick={() => setCompletingBlock(null)}
                                className="px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmComplete}
                                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Skip Picker */}
            {skippingBlock && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setSkippingBlock(null)}>
                    <div className="bg-card border border-border rounded-xl p-4 w-80 shadow-xl" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-sm font-medium text-foreground mb-3">Why are you skipping?</h3>
                        {(() => {
                            const block = blocks.find(b => b.id === skippingBlock)
                            return block ? (
                                <p className="text-xs text-muted-foreground mb-3">{block.goal?.name || 'Task'}</p>
                            ) : null
                        })()}
                        <div className="flex flex-wrap gap-2">
                            {[
                                { value: 'too_hard', label: 'Too hard' },
                                { value: 'boring', label: 'Boring' },
                                { value: 'tired', label: 'Tired' },
                                { value: 'lost_motivation', label: 'Lost motivation' },
                            ].map(reason => (
                                <button
                                    key={reason.value}
                                    onClick={() => handleSkip(skippingBlock, reason.value)}
                                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-muted hover:bg-amber-500/20 hover:text-amber-400 transition-colors"
                                >
                                    {reason.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
