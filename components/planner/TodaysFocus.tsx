'use client'

import { useState, useCallback, useEffect } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import Portal from '../Portal'

const ScheduleEditor = dynamic(() => import('../ScheduleEditor'), { ssr: false })
import { useRouter } from 'next/navigation'
import { Check, Circle, Clock, SkipForward, ChevronDown, ChevronRight, Loader2 } from 'lucide-react'
import { fireConfetti } from '@/lib/confetti'
import { toast } from 'sonner'
import { useAutoRefresh } from '@/hooks/useAutoRefresh'
import { playSoundIfEnabled } from '@/lib/sounds'
import { DrawablyButton } from 'drawably/react'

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
    todoId?: string | null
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

interface ScheduleItem {
    id: string
    dayOfWeek: string
    title: string
    startTime: string
    endTime: string
    type: string
    energyMultiplier?: number
    color?: string
    location?: string
}

interface TodaysFocusProps {
    initialBlocks: DailyBlock[]
    scheduleItems?: ScheduleItem[]
}

export default function TodaysFocus({ initialBlocks, scheduleItems = [] }: TodaysFocusProps) {
    const router = useRouter()
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' })
    const todaySchedule = (scheduleItems || []).filter(item => item.dayOfWeek === today)
    const [blocks, setBlocks] = useState<DailyBlock[]>(initialBlocks)
    const [completing, setCompleting] = useState<string | null>(null)
    const [completingSubGoal, setCompletingSubGoal] = useState<string | null>(null)
    const [expandedBlocks, setExpandedBlocks] = useState<Set<string>>(new Set())
    const [isSyncing, setIsSyncing] = useState(false)
    const [completingBlock, setCompletingBlock] = useState<string | null>(null)
    const [customMinutes, setCustomMinutes] = useState<string>('')
    const [showCustomTime, setShowCustomTime] = useState(false)
    const [skippingBlock, setSkippingBlock] = useState<string | null>(null)
    const [customSkipReason, setCustomSkipReason] = useState('')
    const [showScheduleEditor, setShowScheduleEditor] = useState(false)

    useEffect(() => {
        const idsWithSubGoals = blocks
            .filter(b => (b.goal?.subGoals?.length ?? 0) > 0)
            .map(b => b.id)
        if (idsWithSubGoals.length > 0) {
            setExpandedBlocks(new Set(idsWithSubGoals))
        }
    }, [blocks])

    const completedCount = blocks.filter(b => b.isCompleted).length
    const totalMinutes = blocks.reduce((sum, b) => sum + b.plannedMinutes, 0)
    const completedMinutes = blocks.filter(b => b.isCompleted).reduce((sum, b) => sum + b.plannedMinutes, 0)
    const progress = blocks.length > 0 ? Math.round((completedCount / blocks.length) * 100) : 0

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
                toast.error('Failed to mark chapter as complete')
                return
            }

            playSoundIfEnabled('complete')
            toast.success('Block completed')
            window.dispatchEvent(new CustomEvent('blockCompleted'))

            const updatedBlocks = blocks.map(b => b.id === blockId ? { ...b, isCompleted: true } : b)
            if (updatedBlocks.every(b => b.isCompleted) && blocks.length > 0) {
                fireConfetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } })
                toast.success('All chapters completed', { duration: 5000 })
            }
        } catch (error) {
            setBlocks(prev => prev.map(b => b.id === blockId ? { ...b, isCompleted: false } : b))
            toast.error('Failed to complete chapter')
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
                        toast.success(`All ${block.goal.name} subtasks done`)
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
                toast.error('Failed to skip chapter')
            } else {
                toast.success('Block skipped')
            }
        } catch (error) {
            await fetchBlocks()
        } finally {
            setIsSyncing(false)
        }
    }

    const openTimePrompt = async (blockId: string) => {
        const block = blocks.find(b => b.id === blockId)
        if (!block) return

        // Check if focus sessions already exist for this goal today
        if (block.goalId) {
            try {
                const todayStart = new Date()
                todayStart.setHours(0, 0, 0, 0)
                const res = await fetch(`/api/focus-sessions?limit=50`)
                const data = await res.json()
                if (data.success) {
                    const todaySessions = (data.data || []).filter(
                        (s: any) => s.tag === block.goalId && new Date(s.startTime) >= todayStart
                    )
                    if (todaySessions.length > 0) {
                        const totalMinutes = todaySessions.reduce((sum: number, s: any) => sum + (s.durationMinutes || 0), 0)
                        handleComplete(blockId, totalMinutes)
                        return
                    }
                }
            } catch {
                // Fall through to modal
            }
        }

        setCompletingBlock(blockId)
        setCustomMinutes(block.plannedMinutes.toString())
        setShowCustomTime(false)
    }

    const confirmComplete = () => {
        if (!completingBlock) return
        const block = blocks.find(b => b.id === completingBlock)
        const raw = showCustomTime ? customMinutes : (block?.plannedMinutes || 25).toString()
        const minutes = parseInt(raw)
        if (isNaN(minutes) || minutes <= 0 || minutes > 480) return
        handleComplete(completingBlock, minutes)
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
                        <span className="type-mono-sm text-muted-foreground">
                            {completedCount}/{blocks.length} chapters
                        </span>
                        <span className="type-mono-sm text-muted-foreground">
                            {progress}%
                        </span>
                    </div>
                    <div className="progress-bar">
                        <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
                    </div>
                </div>
            )}

            {/* Today's Fixed Commitments (University Lectures, Job Shifts, Classes) */}
            {todaySchedule.length > 0 && (
                <div className="mb-4 space-y-2" data-section-id="schedule">
                    <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground/75 uppercase tracking-wider px-1">
                        <span className="flex items-center gap-1.5 font-medium text-foreground/80">
                            <Clock size={12} className="text-primary" />
                            <span>Today&apos;s Commitments & Lectures</span>
                        </span>
                        <div className="flex items-center gap-2">
                            <span>{todaySchedule.length} anchor{todaySchedule.length !== 1 ? 's' : ''}</span>
                            <button
                                type="button"
                                onClick={() => setShowScheduleEditor(true)}
                                className="text-[10px] text-primary/80 hover:text-primary transition-colors hover:underline cursor-pointer"
                                aria-label="Manage schedule commitments"
                            >
                                Edit
                            </button>
                        </div>
                    </div>
                    {todaySchedule.map(item => {
                        const [sh, sm] = (item.startTime || '00:00').split(':').map(Number)
                        const [eh, em] = (item.endTime || '00:00').split(':').map(Number)
                        const duration = Math.max(0, (eh * 60 + em) - (sh * 60 + sm))

                        return (
                            <div
                                key={item.id}
                                className="compact-card p-3 rounded-lg border border-primary/25 bg-primary/[0.03] flex items-center justify-between gap-3"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/25 flex items-center justify-center shrink-0 text-primary">
                                        <Clock size={14} />
                                    </div>
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-sm text-foreground truncate">
                                                {item.title}
                                            </span>
                                            <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-primary/15 text-primary border border-primary/20 shrink-0">
                                                {item.type || 'Lecture'}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground/80 font-mono mt-0.5">
                                            <span className="text-foreground/90 font-medium">{item.startTime} – {item.endTime}</span>
                                            {duration > 0 && (
                                                <>
                                                    <span>·</span>
                                                    <span>{duration} min</span>
                                                </>
                                            )}
                                            {item.location && (
                                                <>
                                                    <span>·</span>
                                                    <span className="truncate">{item.location}</span>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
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
                                className={`compact-card transition-colors touch-item ${
                                    block.isCompleted
                                        ? 'bg-primary/5 border-primary/20'
                                        : block.blockType === 'PRIMARY'
                                            ? 'border-primary/20'
                                            : ''
                                }`}
                            >
                                {/* Block Header */}
                                <div className="flex items-center gap-2.5">
                                    {/* Complete/Undo Button — living sketch checkbox */}
                                    {block.isCompleted ? (
                                        <button
                                            onClick={() => handleUndo(block.id)}
                                            disabled={completing === block.id}
                                            className="sketchy-checkbox flex-shrink-0 w-11 h-11 rounded-full flex items-center justify-center text-primary group"
                                            title="Undo completion"
                                            aria-label="Undo completion"
                                        >
                                            {completing === block.id ? (
                                                <Loader2 size={16} className="animate-spin" />
                                            ) : (
                                                <svg className="w-6 h-6 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <circle cx="12" cy="12" r="9" className="opacity-20" fill="hsl(var(--primary) / 0.15)" />
                                                    <path d="M12 2.5 A9.5 9.5 0 1 1 3 14" strokeWidth="1.6" className="opacity-60" />
                                                    <path d="M7.5 12.5 L10.5 15.5 L16.5 8.5" strokeWidth="2.4" />
                                                </svg>
                                            )}
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => openTimePrompt(block.id)}
                                            disabled={completing === block.id}
                                            className="sketchy-checkbox flex-shrink-0 w-11 h-11 rounded-full flex items-center justify-center text-muted-foreground/50 hover:text-primary transition-colors group"
                                            title="Mark as complete"
                                            aria-label="Mark as complete"
                                        >
                                            {completing === block.id ? (
                                                <Loader2 size={16} className="animate-spin" />
                                            ) : (
                                                <svg className="w-6 h-6 text-muted-foreground/40 group-hover:text-primary transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                                                    <path d="M3.8 12.5 C3.5 7.5 7.8 3.5 12.5 3.5 C17.5 3.5 21.2 7.2 21.2 12.2 C21.2 17.2 17.2 21 12.2 21 C7.8 21 4.2 17.8 3.8 13.2" />
                                                </svg>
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
                                            {block.isSkipped && <span className="mr-1 text-ochre/60 text-xs">Skipped:</span>}
                                            {block.goal?.name || 'Task'}
                                        </p>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            <span className="text-xs text-muted-foreground tabular-mono">{block.plannedMinutes}m</span>
                                            {block.blockType === 'PRIMARY' && (
                                                <span className="text-[10px] font-medium text-primary">primary</span>
                                            )}
                                            {block.goal?.cognitiveLoad === 'HEAVY' && (
                                                <span className="text-[10px] font-medium text-ochre">heavy</span>
                                            )}
                                            {hasSubGoals && (
                                                <span className={`text-[10px] tabular-mono ${subDoneToday === subGoals.length ? 'text-verdigris' : 'text-muted-foreground'}`}>
                                                    {subDoneToday}/{subGoals.length}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex items-center gap-1">
                                        {!block.isCompleted && block.goal && (
                                            <Link
                                                href={`/focus?goalId=${block.goalId}&blockId=${block.id}${block.todoId ? `&todoId=${encodeURIComponent(block.todoId)}` : ''}`}
                                                className="flex-shrink-0 w-11 h-11 rounded-lg flex items-center justify-center text-muted-foreground/40 hover:text-primary transition-colors"
                                                title="Start focus session"
                                            >
                                                <Clock size={13} />
                                            </Link>
                                        )}
                                        {!block.isCompleted && !block.isSkipped && (
                                            <button
                                                onClick={() => setSkippingBlock(block.id)}
                                                className="flex-shrink-0 w-11 h-11 rounded-lg flex items-center justify-center text-muted-foreground/30 hover:text-ochre transition-colors"
                                                title="Skip chapter"
                                                aria-label="Skip chapter"
                                            >
                                                <SkipForward size={12} />
                                            </button>
                                        )}
                                        {hasSubGoals && (
                                            <button
                                                onClick={() => toggleExpand(block.id)}
                                                className="flex-shrink-0 w-11 h-11 rounded-lg flex items-center justify-center text-muted-foreground/40"
                                                aria-label="Toggle details"
                                            >
                                                {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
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
                                                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-colors ${
                                                        isDoneToday ? 'bg-primary/5 text-muted-foreground' : 'hover:bg-secondary/50 text-foreground'
                                                    } ${block.isCompleted ? 'opacity-50' : ''}`}
                                                >
                                                    <span className={`flex-shrink-0 w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                                                        isDoneToday ? 'bg-primary/20 border-primary text-primary' : 'border-muted-foreground/30 hover:border-primary/50'
                                                    }`}>
                                                        {completingSubGoal === sg.id ? '' : isDoneToday ? (
                                                            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className="text-primary">
                                                                <path d="M2 5L4.2 7.5L8 2.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                                                            </svg>
                                                        ) : ''}
                                                    </span>
                                                    <span className={`flex-1 text-left ${isDoneToday ? 'line-through' : ''}`}>{sg.name}</span>
                                                    {sg.currentStreak > 0 && (
                                                        <span className="text-ochre text-[10px] tabular-mono">{sg.currentStreak}</span>
                                                    )}
                                                </button>
                                            )
                                        })}
                                        {subDoneToday >= subGoals.length - 1 && subDoneToday < subGoals.length && !block.isCompleted && (
                                            <button
                                                onClick={() => openTimePrompt(block.id)}
                                                className="w-full mt-1 py-1.5 rounded-lg text-xs font-medium bg-verdigris/10 text-verdigris hover:bg-verdigris/20 transition-colors"
                                            >
                                                Almost there! Mark as complete
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            ) : (
                <div className="py-8 text-center px-4 rounded-xl border border-dashed border-border/40 bg-card/20">
                    <p className="font-serif italic text-sm text-foreground/85">{todaySchedule.length > 0 ? "No study blocks planned around your commitments today." : "No focus blocks planned for today."}</p>
                    <p className="text-xs text-muted-foreground mt-2 max-w-sm mx-auto leading-relaxed">
                        An open stretch of time to focus or rest. You can{' '}
                        <button
                            type="button"
                            onClick={() => router.push('/focus')}
                            className="text-primary underline underline-offset-4 hover:text-primary/80 transition-colors cursor-pointer"
                        >
                            start an open focus session
                        </button>
                        {' '}or arrange your{' '}
                        <button
                            type="button"
                            onClick={() => router.push('/week')}
                            className="text-primary underline underline-offset-4 hover:text-primary/80 transition-colors cursor-pointer"
                        >
                            weekly plan
                        </button>
                        .
                    </p>
                </div>
            )}

            {/* All Done Message */}
            {blocks.length > 0 && completedCount === blocks.length && (
                <div className="mt-4 text-center py-3 journal-card">
                    <p className="font-display type-body text-foreground">All done for today.</p>
                    <p className="type-caption text-muted-foreground mt-0.5">Rest and recharge.</p>
                </div>
            )}

            {/* Time Prompt Modal */}
            {completingBlock && (
                <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-scrim/50 p-4 animate-fade-in" onClick={() => setCompletingBlock(null)} role="dialog" aria-modal="true" aria-label="Log time spent">
                    <div
                        className="journal-card paper-grain p-5 w-full max-w-sm shadow-modal animate-scale-in"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-base font-medium text-foreground mb-1">How long did you spend?</h3>
                        {(() => {
                            const block = blocks.find(b => b.id === completingBlock)
                            return block ? (
                                <p className="text-xs text-muted-foreground mb-4">{block.goal?.name || 'Task'}. Planned: {block.plannedMinutes} min</p>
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
                            <div className="mb-4">
                                <div className="flex items-center gap-2">
                                    <input
                                        type="number"
                                        min="1"
                                        max="480"
                                        value={customMinutes}
                                        onChange={(e) => setCustomMinutes(e.target.value)}
                                        className="flex-1 h-10 px-3 rounded-xl bg-muted border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                                        placeholder="Minutes"
                                        aria-label="Time spent in minutes"
                                        autoFocus
                                    />
                                    <span className="text-xs text-muted-foreground">min</span>
                                </div>
                                {customMinutes && (isNaN(parseInt(customMinutes)) || parseInt(customMinutes) <= 0 || parseInt(customMinutes) > 480) && (
                                    <p className="text-xs text-destructive mt-1">Enter a number between 1 and 480</p>
                                )}
                            </div>
                        )}
                        <div className="flex justify-end gap-2">
                            <DrawablyButton
                                onClick={() => setCompletingBlock(null)}
                                variant="outline" tone="neutral"

                            >
                                Cancel
                            </DrawablyButton>
                            <DrawablyButton
                                onClick={confirmComplete}
                                disabled={showCustomTime && (!customMinutes || isNaN(parseInt(customMinutes)) || parseInt(customMinutes) <= 0 || parseInt(customMinutes) > 480)}
                                variant="solid"

                            >
                                Done
                            </DrawablyButton>
                        </div>
                    </div>
                </div>
            )}

            {/* Schedule Editor Modal */}
            {showScheduleEditor && (
                <Portal>
                    <ScheduleEditor
                        items={scheduleItems as any}
                        onClose={() => {
                            setShowScheduleEditor(false)
                            router.refresh()
                        }}
                    />
                </Portal>
            )}

            {/* Skip Picker */}
            {skippingBlock && (
                <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-scrim/50 p-4 animate-fade-in" onClick={() => setSkippingBlock(null)} role="dialog" aria-modal="true" aria-label="Skip block">
                    <div
                        className="bg-card border border-border rounded-2xl p-5 w-full max-w-sm shadow-modal animate-scale-in"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-base font-medium text-foreground mb-1">Why are you skipping?</h3>
                        {(() => {
                            const block = blocks.find(b => b.id === skippingBlock)
                            return block ? (
                                <p className="text-xs text-muted-foreground mb-4">{block.goal?.name || 'Task'}</p>
                            ) : null
                        })()}
                        <div className="grid grid-cols-2 gap-2 mb-3">
                            {[
                                { value: 'too_hard', label: 'Too hard' },
                                { value: 'tired', label: 'Tired' },
                                { value: 'busy', label: 'Got busy' },
                                { value: 'guests', label: 'Unexpected guests' },
                                { value: 'unwell', label: 'Feeling unwell' },
                                { value: 'other', label: 'Other' },
                            ].map(reason => (
                                <button
                                    key={reason.value}
                                    onClick={() => {
                                        if (reason.value === 'other') {
                                            setCustomSkipReason('')
                                        } else {
                                            handleSkip(skippingBlock, reason.value)
                                        }
                                    }}
                                    className="h-11 rounded-xl text-sm font-medium bg-muted hover:bg-ochre/20 hover:text-ochre transition-colors"
                                >
                                    {reason.label}
                                </button>
                            ))}
                        </div>
                        {customSkipReason !== null && (
                            <div className="mb-3">
                                <input
                                    type="text"
                                    value={customSkipReason}
                                    onChange={(e) => setCustomSkipReason(e.target.value)}
                                    placeholder="What's the reason?"
                                    aria-label="Custom skip reason"
                                    className="w-full h-10 px-3 rounded-xl bg-muted border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                                    autoFocus
                                />
                                <div className="flex justify-end gap-2 mt-3">
                                    <DrawablyButton
                                        onClick={() => { setSkippingBlock(null); setCustomSkipReason('') }}
                                        variant="outline" tone="neutral"

                                    >
                                        Cancel
                                    </DrawablyButton>
                                    <DrawablyButton
                                        onClick={() => handleSkip(skippingBlock, `other: ${customSkipReason || 'Unspecified'}`)}
                                        disabled={!customSkipReason.trim()}
                                        variant="solid"

                                    >
                                        Skip
                                    </DrawablyButton>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
