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

export default function TodaysFocus({ initialBlocks }: TodaysFocusProps) {
    const [blocks, setBlocks] = useState<DailyBlock[]>(initialBlocks)
    const [completing, setCompleting] = useState<string | null>(null)
    const [completingSubGoal, setCompletingSubGoal] = useState<string | null>(null)
    const [expandedBlocks, setExpandedBlocks] = useState<Set<string>>(new Set())
    const [isSyncing, setIsSyncing] = useState(false)
    const [completingBlock, setCompletingBlock] = useState<string | null>(null)
    const [customMinutes, setCustomMinutes] = useState<string>('')
    const [showCustomTime, setShowCustomTime] = useState(false)
    const [skippingBlock, setSkippingBlock] = useState<string | null>(null)

    useEffect(() => {
        const idsWithSubGoals = blocks
            .filter(b => (b.goal?.subGoals?.length ?? 0) > 0)
            .map(b => b.id)
        if (idsWithSubGoals.length > 0) {
            setExpandedBlocks(new Set(idsWithSubGoals))
        }
    }, [])

    const completedCount = blocks.filter(b => b.isCompleted).length
    const totalMinutes = blocks.reduce((sum, b) => sum + b.plannedMinutes, 0)
    const completedMinutes = blocks.filter(b => b.isCompleted).reduce((sum, b) => sum + b.plannedMinutes, 0)
    const progress = totalMinutes > 0 ? Math.round((completedMinutes / totalMinutes) * 100) : 0

    const fetchBlocks = useCallback(async () => {
        try {
            const response = await fetch('/api/weekly-plan')
            if (!response.ok) return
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

    useEffect(() => {
        fetchBlocks()
    }, [fetchBlocks])

    useAutoRefresh(fetchBlocks, { interval: 30000 })

    const toggleExpand = (blockId: string) => {
        setExpandedBlocks(prev => {
            const next = new Set(prev)
            if (next.has(blockId)) next.delete(blockId)
            else next.add(blockId)
            return next
        })
    }

    const handleComplete = async (blockId: string, actualMinutes?: number) => {
        setCompleting(blockId)
        setCompletingBlock(null)
        setIsSyncing(true)
        try {
            setBlocks(prev =>
                prev.map(b => b.id === blockId ? { ...b, isCompleted: true, actualMinutes: actualMinutes || b.plannedMinutes } : b)
            )

            const response = await fetch('/api/blocks', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ blockId, isCompleted: true, actualMinutes }),
            })

            if (!response.ok) {
                setBlocks(prev => prev.map(b => b.id === blockId ? { ...b, isCompleted: false } : b))
                toast.error('Failed to mark block as complete')
                return
            }

            playSoundIfEnabled('complete')
            toast.success('Block completed!')
            window.dispatchEvent(new CustomEvent('blockCompleted'))

            const updatedBlocks = blocks.map(b => b.id === blockId ? { ...b, isCompleted: true } : b)
            if (updatedBlocks.every(b => b.isCompleted) && blocks.length > 0) {
                confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } })
                toast.success('All blocks completed! Amazing day!', { duration: 5000 })
            }
        } catch (error) {
            setBlocks(prev => prev.map(b => b.id === blockId ? { ...b, isCompleted: false } : b))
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
            setBlocks(prev => prev.map(b => b.id === blockId ? { ...b, isCompleted: false } : b))
            const response = await fetch('/api/blocks', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ blockId, isCompleted: false }),
            })
            if (!response.ok) {
                setBlocks(prev => prev.map(b => b.id === blockId ? { ...b, isCompleted: true } : b))
                toast.error('Failed to undo')
            }
        } catch (error) {
            setBlocks(prev => prev.map(b => b.id === blockId ? { ...b, isCompleted: true } : b))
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
            setBlocks(prev => prev.map(b => {
                if (b.id !== blockId) return b
                const existing = b.subGoalCompletions?.find(c => c.subGoalId === subGoal.id)
                const newCompletions = existing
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
                if (block?.goal?.subGoals) {
                    const allSubDone = block.goal.subGoals.every(sg => {
                        if (sg.id === subGoal.id) return true
                        const c = block.subGoalCompletions?.find(x => x.subGoalId === sg.id)
                        return c?.isCompleted ?? false
                    })
                    if (allSubDone && !block.isCompleted) {
                        await handleComplete(blockId)
                        toast.success(`All ${block.goal.name} subtasks done!`)
                    } else {
                        toast.success(`${subGoal.name} done`)
                    }
                }
            }
        } catch (error) {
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
            setBlocks(prev => prev.map(b => b.id === blockId ? { ...b, isSkipped: true, skipReason } : b))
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
        if (minutes > 0 && minutes <= 480) handleComplete(completingBlock, minutes)
    }

    const confirmCompleteWithMinutes = (minutes: number) => {
        if (!completingBlock) return
        handleComplete(completingBlock, minutes)
    }

    return (
        <div>
            {/* Progress Bar */}
            {blocks.length > 0 && (
                <div className="mb-3">
                    <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs text-muted-foreground tabular-mono">
                            {completedCount}/{blocks.length} blocks
                        </span>
                        <span className="text-xs text-muted-foreground tabular-mono">
                            {progress}%
                        </span>
                    </div>
                    <div className="progress-bar">
                        <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
                    </div>
                </div>
            )}

            {/* Today's Blocks */}
            {blocks.length > 0 ? (
                <div className="space-y-2">
                    {blocks.map((block) => {
                        const subGoals = block.goal?.subGoals || []
                        const hasSubGoals = subGoals.length > 0
                        const isExpanded = expandedBlocks.has(block.id)
                        const subDoneToday = subGoals.filter(sg => {
                            const c = block.subGoalCompletions?.find(x => x.subGoalId === sg.id)
                            return c?.isCompleted ?? false
                        }).length

                        return (
                            <div
                                key={block.id}
                                className={`compact-card transition-all touch-item ${
                                    block.isCompleted
                                        ? 'bg-primary/5 border-primary/20'
                                        : block.blockType === 'PRIMARY'
                                            ? 'border-primary/20'
                                            : ''
                                }`}
                            >
                                {/* Block Header */}
                                <div className="flex items-center gap-2.5">
                                    {/* Complete/Undo Button */}
                                    {block.isCompleted ? (
                                        <button
                                            onClick={() => handleUndo(block.id)}
                                            disabled={completing === block.id}
                                            className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary"
                                            title="Undo completion"
                                        >
                                            {completing === block.id ? (
                                                <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4"><animateTransform attributeName="transform" type="rotate" from="0 8 8" to="360 8 8" dur="1s" repeatCount="indefinite"/></circle></svg>
                                            ) : (
                                                <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M3 8L6.5 11.5L13 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                            )}
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => openTimePrompt(block.id)}
                                            disabled={completing === block.id}
                                            className="flex-shrink-0 w-8 h-8 rounded-lg border-2 border-muted-foreground/20 flex items-center justify-center text-muted-foreground/40 hover:border-primary hover:text-primary transition-colors"
                                            title="Mark as complete"
                                        >
                                            {completing === block.id ? (
                                                <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4"><animateTransform attributeName="transform" type="rotate" from="0 8 8" to="360 8 8" dur="1s" repeatCount="indefinite"/></circle></svg>
                                            ) : (
                                                <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5"/></svg>
                                            )}
                                        </button>
                                    )}

                                    {/* Content */}
                                    <div
                                        className={`flex-1 min-w-0 ${hasSubGoals ? 'cursor-pointer' : ''}`}
                                        onClick={() => hasSubGoals && toggleExpand(block.id)}
                                    >
                                        <p className={`text-sm font-medium truncate ${
                                            block.isCompleted ? 'line-through text-muted-foreground'
                                            : block.isSkipped ? 'text-muted-foreground/50 italic'
                                            : 'text-foreground'
                                        }`}>
                                            {block.isSkipped && <span className="mr-1 text-amber-400/60 text-xs">Skipped:</span>}
                                            {block.goal?.name || 'Task'}
                                        </p>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            <span className="text-xs text-muted-foreground tabular-mono">{block.plannedMinutes}m</span>
                                            {block.blockType === 'PRIMARY' && (
                                                <span className="text-[10px] font-medium text-primary">primary</span>
                                            )}
                                            {block.goal?.cognitiveLoad === 'HEAVY' && (
                                                <span className="text-[10px] font-medium text-amber-500">heavy</span>
                                            )}
                                            {hasSubGoals && (
                                                <span className={`text-[10px] tabular-mono ${subDoneToday === subGoals.length ? 'text-emerald-500' : 'text-muted-foreground'}`}>
                                                    {subDoneToday}/{subGoals.length}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex items-center gap-1">
                                        {!block.isCompleted && block.goal && (
                                            <Link
                                                href={`/focus?goalId=${block.goalId}&blockId=${block.id}`}
                                                className="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground/40 hover:text-primary transition-colors"
                                                title="Start focus session"
                                            >
                                                <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2"/><path d="M7 4V7L9 8.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                                            </Link>
                                        )}
                                        {!block.isCompleted && !hasSubGoals && (
                                            <button
                                                onClick={() => setSkippingBlock(block.id)}
                                                className="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground/30 hover:text-amber-500 transition-colors"
                                                title="Skip block"
                                            >
                                                <svg width="12" height="12" viewBox="0 0 14 14" fill="none"><path d="M3 3L11 7L3 11V3Z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/><line x1="11" y1="3" x2="11" y2="11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                                            </button>
                                        )}
                                        {hasSubGoals && (
                                            <button
                                                onClick={() => toggleExpand(block.id)}
                                                className="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground/40"
                                            >
                                                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                                    <path d={isExpanded ? "M3 4.5L6 7.5L9 4.5" : "M4.5 3L7.5 6L4.5 9"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                </svg>
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Subtasks Checklist */}
                                {hasSubGoals && isExpanded && (
                                    <div className="mt-2 pt-2 border-t border-border/30 space-y-0.5">
                                        {subGoals.map(sg => {
                                            const c = block.subGoalCompletions?.find(x => x.subGoalId === sg.id)
                                            const isDoneToday = c?.isCompleted ?? false
                                            return (
                                                <button
                                                    key={sg.id}
                                                    onClick={() => handleSubGoalToggle(block.id, sg)}
                                                    disabled={completingSubGoal === sg.id || block.isCompleted}
                                                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-all ${
                                                        isDoneToday ? 'bg-primary/5 text-muted-foreground' : 'hover:bg-secondary/50 text-foreground'
                                                    } ${block.isCompleted ? 'opacity-50' : ''}`}
                                                >
                                                    <span className={`flex-shrink-0 w-4 h-4 rounded border flex items-center justify-center ${
                                                        isDoneToday ? 'bg-primary border-primary text-primary-foreground' : 'border-muted-foreground/30'
                                                    }`}>
                                                        {completingSubGoal === sg.id ? '' : isDoneToday ? (
                                                            <svg width="8" height="8" viewBox="0 0 8 8" fill="none"><path d="M1.5 4L3.5 6L6.5 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                                        ) : ''}
                                                    </span>
                                                    <span className={`flex-1 text-left ${isDoneToday ? 'line-through' : ''}`}>{sg.name}</span>
                                                    {sg.currentStreak > 0 && (
                                                        <span className="text-amber-500 text-[10px] tabular-mono">{sg.currentStreak}</span>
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
                <EmptyState
                    icon="📅"
                    title="No plan for today"
                    description="Create a weekly plan to get started."
                    action={{ label: 'Go to Week', onClick: () => window.location.href = '/week' }}
                />
            )}

            {/* All Done Message */}
            {blocks.length > 0 && completedCount === blocks.length && (
                <div className="mt-4 text-center py-3 bg-primary/5 rounded-xl border border-primary/20">
                    <p className="font-serif text-foreground text-sm">All done for today.</p>
                    <p className="text-muted-foreground text-xs mt-0.5">Rest and recharge.</p>
                </div>
            )}

            {/* Time Prompt Modal */}
            {completingBlock && (
                <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 p-4" onClick={() => setCompletingBlock(null)}>
                    <div
                        className="bg-card border border-border rounded-2xl p-5 w-full max-w-sm shadow-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-base font-medium text-foreground mb-1">How long did you spend?</h3>
                        {(() => {
                            const block = blocks.find(b => b.id === completingBlock)
                            return block ? (
                                <p className="text-xs text-muted-foreground mb-4">{block.goal?.name || 'Task'} — planned {block.plannedMinutes} min</p>
                            ) : null
                        })()}
                        <div className="grid grid-cols-2 gap-2 mb-4">
                            {(() => {
                                const block = blocks.find(b => b.id === completingBlock)
                                const planned = block?.plannedMinutes || 25
                                const options = [planned, 25, 50, 75].filter((v, i, a) => a.indexOf(v) === i)
                                return options.map(mins => (
                                    <button
                                        key={mins}
                                        onClick={() => { setCustomMinutes(mins.toString()); setShowCustomTime(false); confirmCompleteWithMinutes(mins) }}
                                        className={`h-11 rounded-xl text-sm font-medium transition-colors ${mins === planned ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80 text-foreground'}`}
                                    >
                                        {mins}m{mins === planned ? ' (planned)' : ''}
                                    </button>
                                ))
                            })()}
                            <button
                                onClick={() => setShowCustomTime(true)}
                                className={`h-11 rounded-xl text-sm font-medium transition-colors ${showCustomTime ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80 text-foreground'}`}
                            >
                                Custom
                            </button>
                        </div>
                        {showCustomTime && (
                            <div className="flex items-center gap-2 mb-4">
                                <input
                                    type="number"
                                    min="1"
                                    max="480"
                                    value={customMinutes}
                                    onChange={(e) => setCustomMinutes(e.target.value)}
                                    className="flex-1 h-10 px-3 rounded-xl bg-muted border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                                    placeholder="Minutes"
                                    autoFocus
                                />
                                <span className="text-xs text-muted-foreground">min</span>
                            </div>
                        )}
                        <div className="flex justify-end gap-2">
                            <button
                                onClick={() => setCompletingBlock(null)}
                                className="mobile-compact-btn text-muted-foreground hover:text-foreground"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmComplete}
                                className="mobile-compact-btn bg-primary text-primary-foreground hover:bg-primary/90"
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Skip Picker */}
            {skippingBlock && (
                <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 p-4" onClick={() => setSkippingBlock(null)}>
                    <div
                        className="bg-card border border-border rounded-2xl p-5 w-full max-w-sm shadow-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-base font-medium text-foreground mb-1">Why are you skipping?</h3>
                        {(() => {
                            const block = blocks.find(b => b.id === skippingBlock)
                            return block ? (
                                <p className="text-xs text-muted-foreground mb-4">{block.goal?.name || 'Task'}</p>
                            ) : null
                        })()}
                        <div className="grid grid-cols-2 gap-2">
                            {[
                                { value: 'too_hard', label: 'Too hard' },
                                { value: 'boring', label: 'Boring' },
                                { value: 'tired', label: 'Tired' },
                                { value: 'lost_motivation', label: 'No motivation' },
                            ].map(reason => (
                                <button
                                    key={reason.value}
                                    onClick={() => handleSkip(skippingBlock, reason.value)}
                                    className="h-11 rounded-xl text-sm font-medium bg-muted hover:bg-amber-500/20 hover:text-amber-400 transition-colors"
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
