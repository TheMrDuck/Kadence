'use client'

import { useState, useEffect, useCallback } from 'react'
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent, DragOverlay, DragStartEvent, DragOverEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { WeeklyPlanWithBlocks, DailyBlockWithGoal } from '@/types'
import PlanningWizard from './PlanningWizard'
import confetti from 'canvas-confetti'
import { toast } from 'sonner'

interface ScheduleItemDisplay {
    id: string
    title: string
    dayOfWeek: string
    startTime: string
    endTime: string
    type?: string
}

interface GoalProgress {
    id: string
    name: string
    deadline: string | null
    estimatedMinutes: number
    totalSessionsCompleted: number
    totalSessionsScheduled: number
    category: string | null
}

interface WeeklyPlannerProps {
    initialPlan: WeeklyPlanWithBlocks | null
    weekStart?: string
}

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const DAY_STYLES: Record<string, string> = {
    Monday: 'border-blue-500/30',
    Tuesday: 'border-indigo-500/30',
    Wednesday: 'border-purple-500/30',
    Thursday: 'border-pink-500/30',
    Friday: 'border-amber-500/30',
    Saturday: 'border-emerald-500/30',
    Sunday: 'border-slate-500/30',
}

const DAY_COLORS: Record<string, string> = {
    Monday: 'from-blue-500/10 to-indigo-500/10',
    Tuesday: 'from-indigo-500/10 to-purple-500/10',
    Wednesday: 'from-purple-500/10 to-pink-500/10',
    Thursday: 'from-pink-500/10 to-rose-500/10',
    Friday: 'from-amber-500/10 to-orange-500/10',
    Saturday: 'from-emerald-500/10 to-teal-500/10',
    Sunday: 'from-slate-500/10 to-gray-500/10',
}

const BLOCK_TYPE_STYLES: Record<string, { bg: string; border: string; icon: string }> = {
    PRIMARY: { bg: 'bg-primary/10', border: 'border-primary/30', icon: '⭐' },
    SECONDARY: { bg: 'bg-secondary/50', border: 'border-border', icon: '📌' },
    RECOVERY: { bg: 'bg-green-500/10', border: 'border-green-500/30', icon: '🌿' },
}

interface SortableBlockProps {
    block: DailyBlockWithGoal | any
    hoveredBlock: string | null
    markingComplete: string | null
    onComplete: (id: string) => void
    onSkip: (id: string) => void
}

function SortableBlock({ block, hoveredBlock, markingComplete, onComplete, onSkip }: SortableBlockProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: block.id })

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            if (!block.isCompleted) {
                onComplete(block.id)
            }
        }
    }

    const blockAriaLabel = `${block.goal?.name || 'Task'}, ${block.plannedMinutes} minutes${block.isCompleted ? ', completed' : ''}`

    return (
        <div
            ref={setNodeRef}
            style={style}
            aria-label={blockAriaLabel}
            aria-grabbed={isDragging}
            onMouseEnter={() => {}}
            onMouseLeave={() => {}}
            onKeyDown={handleKeyDown}
            className={`relative p-2 rounded-lg text-sm transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2
                ${isDragging ? 'opacity-50 scale-105 shadow-lg ring-2 ring-primary z-50' : ''}
                ${block.isCompleted
                    ? 'bg-emerald-500/20 text-emerald-400 opacity-80'
                    : block.blockType === 'PRIMARY'
                        ? 'bg-primary/10 border border-primary/30 hover:bg-primary/20'
                        : 'bg-background/80 border border-border hover:bg-background hover:border-primary/30'
                }`}
            {...attributes}
        >
            <div className="flex items-start justify-between gap-1">
                <div className="flex items-start gap-1 flex-1 min-w-0">
                    <button
                        className="mt-0.5 p-0.5 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground transition-colors focus:outline-none focus:ring-2 focus:ring-primary rounded"
                        {...listeners}
                        aria-label={`Drag to reorder ${block.goal?.name || 'Task'}`}
                    >
                        <span className="text-xs" aria-hidden="true">⋮⋮</span>
                    </button>
                    <div className="flex-1 min-w-0">
                        <p className={`font-medium truncate text-xs ${block.isCompleted ? 'line-through' : ''}`}>
                            {block.goal?.name || 'Task'}
                        </p>
                        <div className="flex items-center gap-1 mt-0.5">
                            <span className="text-muted-foreground text-[10px]">
                                {block.plannedMinutes}m
                            </span>
                            {block.blockType === 'PRIMARY' && (
                                <span className="text-[10px] text-primary font-medium" aria-label="Primary task">⭐</span>
                            )}
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    <span className="text-xs" aria-hidden="true">
                        {BLOCK_TYPE_STYLES[block.blockType || 'SECONDARY']?.icon || '📌'}
                    </span>
                    {!block.isCompleted && !block.isSkipped && (
                        <>
                            <button
                                onClick={() => onComplete(block.id)}
                                disabled={markingComplete === block.id}
                                aria-label={`Mark ${block.goal?.name || 'Task'} as complete`}
                                className={`p-1 rounded transition-all shrink-0 focus:outline-none focus:ring-2 focus:ring-primary
                                    ${hoveredBlock === block.id 
                                        ? 'bg-primary/20 text-emerald-400' 
                                        : 'text-muted-foreground'
                                    }`}
                            >
                                {markingComplete === block.id ? (
                                    <span className="animate-spin" aria-label="Completing">⏳</span>
                                ) : (
                                    <span className="text-lg" aria-hidden="true">○</span>
                                )}
                            </button>
                            <button
                                onClick={() => onSkip(block.id)}
                                aria-label={`Skip ${block.goal?.name || 'Task'}`}
                                className="p-1 rounded transition-all shrink-0 text-muted-foreground hover:text-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                            >
                                <span className="text-xs" aria-hidden="true">⏭</span>
                            </button>
                        </>
                    )}
                    {block.isCompleted && (
                        <span className="text-emerald-400 text-lg" aria-label="Completed">✓</span>
                    )}
                    {block.isSkipped && (
                        <span className="text-amber-400 text-xs" aria-label={`Skipped: ${block.skipReason}`}>⏭</span>
                    )}
                </div>
            </div>
        </div>
    )
}

export default function WeeklyPlanner({ initialPlan, weekStart }: WeeklyPlannerProps) {
    const [plan, setPlan] = useState<WeeklyPlanWithBlocks | null>(initialPlan)
    const [performance, setPerformance] = useState<any>(null)
    const [adaptive, setAdaptive] = useState<any>(null)
    const [structuredExplanation, setStructuredExplanation] = useState<any>(null)
    const [isGenerating, setIsGenerating] = useState(false)
    const [showWizard, setShowWizard] = useState(false)
    const [showExplanation, setShowExplanation] = useState(false)
    const [markingComplete, setMarkingComplete] = useState<string | null>(null)
    const [hoveredBlock, setHoveredBlock] = useState<string | null>(null)
    const [activeId, setActiveId] = useState<string | null>(null)
    const [activeBlock, setActiveBlock] = useState<DailyBlockWithGoal | null>(null)
    const [overDay, setOverDay] = useState<string | null>(null)
    const [scheduleItems, setScheduleItems] = useState<ScheduleItemDisplay[]>([])
    const [goalsWithDeadlines, setGoalsWithDeadlines] = useState<GoalProgress[]>([])

    // Time prompt modal state
    const [completingBlock, setCompletingBlock] = useState<string | null>(null)
    const [customMinutes, setCustomMinutes] = useState<string>('')
    const [showCustomTime, setShowCustomTime] = useState(false)

    // Skip picker state
    const [skippingBlock, setSkippingBlock] = useState<string | null>(null)
    
    const currentWeekStart = weekStart || new Date().toISOString().split('T')[0]
    
    // Check if the viewed week is in the past (cannot generate plans for past weeks)
    const getWeekStartDate = (d: string) => new Date(d)
    const viewedWeekStart = getWeekStartDate(currentWeekStart)
    const todayDate = new Date()
    todayDate.setHours(0, 0, 0, 0)
    const daysDiff = Math.floor((todayDate.getTime() - viewedWeekStart.getTime()) / (1000 * 60 * 60 * 24))
    const weekOffset = Math.floor(daysDiff / 7)
    const canGeneratePlan = weekOffset <= 0

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    )

    const handleDragStart = (event: DragStartEvent) => {
        setActiveId(String(event.active.id))
        const block = plan?.days?.find(b => b.id === event.active.id) as any
        setActiveBlock(block || null)
    }

    const handleDragOver = (event: DragOverEvent) => {
        const { over } = event
        if (!over || !plan) {
            setOverDay(null)
            return
        }
        const overBlock = plan.days?.find(b => b.id === over.id)
        setOverDay(overBlock?.dayOfWeek || null)
    }

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event
        setActiveId(null)
        setActiveBlock(null)
        setOverDay(null)

        if (!over || active.id === over.id || !plan) return

        const activeDay = plan.days?.find(b => b.id === active.id)?.dayOfWeek
        const overDay = plan.days?.find(b => b.id === over.id)?.dayOfWeek

        if (!activeDay || !overDay) return

        // Optimistic update (works for both same-day and cross-day)
        setPlan(prev => {
            if (!prev) return prev
            const activeBlock = prev.days?.find(b => b.id === active.id)
            if (!activeBlock) return prev

            if (activeDay === overDay) {
                // Same-day reorder
                const dayBlocks = prev.days?.filter(b => b.dayOfWeek === activeDay) || []
                const oldIndex = dayBlocks.findIndex(b => b.id === active.id)
                const newIndex = dayBlocks.findIndex(b => b.id === over.id)
                if (oldIndex === -1 || newIndex === -1) return prev
                const reordered = arrayMove(dayBlocks, oldIndex, newIndex)
                const otherBlocks = prev.days?.filter(b => b.dayOfWeek !== activeDay) || []
                return { ...prev, days: [...otherBlocks, ...reordered] }
            } else {
                // Cross-day move
                const movedBlock = { ...activeBlock, dayOfWeek: overDay }
                const otherBlocks = prev.days?.filter(b => b.id !== active.id) || []
                return { ...prev, days: [...otherBlocks, movedBlock] }
            }
        })

        try {
            await fetch('/api/blocks/reorder', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    blockId: active.id,
                    targetBlockId: over.id,
                    targetDayOfWeek: overDay,
                }),
            })
        } catch (error) {
            console.error('Error reordering blocks:', error)
            await fetchPlan()
        }
    }

    // Get today's day name
    const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' })

    const fetchPlan = useCallback(async () => {
        try {
            const url = weekStart 
                ? `/api/weekly-plan?week=${weekStart}` 
                : '/api/weekly-plan'
            const response = await fetch(url)
            if (!response.ok) {
                throw new Error(`Failed to fetch plan: ${response.status}`)
            }
            const data = await response.json()
            if (data.success && data.data) {
                setPlan(data.data)
                if (data.scheduleItems) {
                    setScheduleItems(data.scheduleItems)
                }
                if (data.performance) {
                    setPerformance(data.performance)
                }
                if (data.adaptive) {
                    setAdaptive(data.adaptive)
                }
                // Load persisted explanation from DB
                if (data.data.explanation) {
                    setStructuredExplanation(data.data.explanation)
                }
            } else {
                setPlan(null)
            }
        } catch (error) {
            console.error('Error fetching plan:', error)
            setPlan(null)
        }
    }, [weekStart])

    const generatePlan = async (preferences: { timeAvailable: string; energy: string; minimumViable: boolean }) => {
        setIsGenerating(true)
        try {
            const response = await fetch('/api/weekly-plan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...preferences,
                    weekStart: currentWeekStart,
                }),
            })
            const data = await response.json()
            if (data.success && data.data) {
                setPlan(data.data)
                if (data.scheduleItems) {
                    setScheduleItems(data.scheduleItems)
                }
                if (data.performance) {
                    setPerformance(data.performance)
                }
                if (data.adaptive) {
                    setAdaptive(data.adaptive)
                    setStructuredExplanation(data.adaptive.structuredExplanation || null)
                    setShowExplanation(true)
                }
            }
        } catch (error) {
            console.error('Error generating plan:', error)
        } finally {
            setIsGenerating(false)
            setShowWizard(false)
        }
    }

    // Fetch goals with deadlines for semester progress
    useEffect(() => {
        fetch('/api/goals')
            .then(res => res.json())
            .then(data => {
                if (data.success && data.data) {
                    const withDeadlines = data.data
                        .filter((g: any) => g.deadline && g.status === 'ACTIVE')
                        .map((g: any) => ({
                            id: g.id,
                            name: g.name,
                            deadline: g.deadline,
                            estimatedMinutes: g.estimatedMinutes || 60,
                            totalSessionsCompleted: g.totalSessionsCompleted || 0,
                            totalSessionsScheduled: g.totalSessionsScheduled || 0,
                            category: g.category,
                        }))
                    setGoalsWithDeadlines(withDeadlines)
                }
            })
            .catch(() => {})
    }, [])

    useEffect(() => {
        fetchPlan()
    }, [weekStart, fetchPlan])

    const handleCompleteBlock = async (blockId: string, actualMinutes?: number) => {
        setMarkingComplete(blockId)
        setCompletingBlock(null)
        const block = plan?.days?.find(b => b.id === blockId)
        
        try {
            // Optimistic update
            setPlan(prev => {
                if (!prev) return prev
                return {
                    ...prev,
                    days: prev.days?.map(b =>
                        b.id === blockId ? { ...b, isCompleted: true, actualMinutes: actualMinutes || b.plannedMinutes } : b
                    ) || [],
                }
            })

            // Celebration!
            confetti({
                particleCount: 50,
                spread: 60,
                origin: { y: 0.7 },
                colors: ['#6366f1', '#10b981', '#f59e0b'],
            })

            // Use blocks API for proper completion
            const response = await fetch('/api/blocks', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ blockId, isCompleted: true, actualMinutes: actualMinutes || block?.plannedMinutes }),
            })

            if (!response.ok) {
                // Revert on error
                await fetchPlan()
            }
        } catch (error) {
            console.error('Error completing block:', error)
            await fetchPlan()
        } finally {
            setMarkingComplete(null)
        }
    }

    const handleSkipBlock = async (blockId: string, skipReason: string) => {
        setSkippingBlock(null)
        const block = plan?.days?.find(b => b.id === blockId)

        try {
            // Optimistic update
            setPlan(prev => {
                if (!prev) return prev
                return {
                    ...prev,
                    days: prev.days?.map(b =>
                        b.id === blockId ? { ...b, isSkipped: true, skipReason } : b
                    ) || [],
                }
            })

            // Use blocks API for skip
            const response = await fetch('/api/blocks', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ blockId, isSkipped: true, skipReason }),
            })

            if (!response.ok) {
                await fetchPlan()
            }
        } catch (error) {
            console.error('Error skipping block:', error)
            await fetchPlan()
        }
    }

    const openTimePrompt = (blockId: string) => {
        const block = plan?.days?.find(b => b.id === blockId)
        if (block) {
            setCompletingBlock(blockId)
            setCustomMinutes(block.plannedMinutes.toString())
            setShowCustomTime(false)
        }
    }

    const confirmComplete = () => {
        if (!completingBlock) return
        const block = plan?.days?.find(b => b.id === completingBlock)
        const minutes = showCustomTime ? parseInt(customMinutes) : (block?.plannedMinutes || 25)
        if (minutes > 0 && minutes <= 480) {
            handleCompleteBlock(completingBlock, minutes)
        }
    }

    const confirmCompleteWithMinutes = (minutes: number) => {
        if (!completingBlock) return
        handleCompleteBlock(completingBlock, minutes)
    }

    // Group blocks by day
    const blocksByDay = DAYS_OF_WEEK.reduce((acc, day) => {
        acc[day] = plan?.days?.filter(b => b.dayOfWeek === day) || []
        return acc
    }, {} as Record<string, (DailyBlockWithGoal | any)[]>)

    // Group schedule items by day
    const scheduleByDay = DAYS_OF_WEEK.reduce((acc, day) => {
        acc[day] = scheduleItems.filter(s => s.dayOfWeek === day)
        return acc
    }, {} as Record<string, ScheduleItemDisplay[]>)

    // Calculate weekly stats
    const totalPlannedMinutes = plan?.days?.reduce((sum, b) => sum + b.plannedMinutes, 0) || 0
    const completedMinutes = plan?.days?.filter(b => b.isCompleted)
        .reduce((sum, b) => sum + (b.actualMinutes || b.plannedMinutes), 0) || 0
    const completionRate = totalPlannedMinutes > 0
        ? Math.round((completedMinutes / totalPlannedMinutes) * 100)
        : 0

    if (showWizard) {
        return (
            <PlanningWizard
                onGenerate={generatePlan}
                onCancel={() => setShowWizard(false)}
                isGenerating={isGenerating}
            />
        )
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                        <span className="text-3xl">📅</span>
                        Weekly Plan
                    </h2>
                    {plan && (
                        <p className="text-muted-foreground text-sm mt-1">
                            Week {plan.weekNumber} · {plan.plannedHours.toFixed(1)}h planned
                            {plan.isMinimumViable && (
                                <span className="ml-2 text-amber-500">(Minimum Viable)</span>
                            )}
                        </p>
                    )}
                </div>

                <button
                    onClick={() => setShowWizard(true)}
                    disabled={isGenerating || !canGeneratePlan}
                    title={!canGeneratePlan ? 'Cannot generate plans for past weeks' : undefined}
                    className="bg-primary text-primary-foreground px-4 py-2 rounded-lg 
                        hover:bg-primary/90 transition-colors font-medium flex items-center gap-2
                        disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isGenerating ? '⏳ Generating...' : !canGeneratePlan ? '⏹ Past Week' : plan ? '🔄 Regenerate' : '✨ Generate Week'}
                </button>
            </div>

            {/* Plan Explanation - How the algorithm works */}
            {plan && (
                <div className="bg-secondary/30 rounded-xl border border-border/50 overflow-hidden">
                    <button
                        onClick={() => setShowExplanation(!showExplanation)}
                        className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-secondary/50 transition-colors"
                    >
                        <div className="flex items-center gap-2">
                            <span className="text-lg">🧠</span>
                            <span className="text-sm font-medium text-foreground">How this plan was built</span>
                        </div>
                        <span className="text-muted-foreground text-xs">{showExplanation ? '▲ Hide' : '▼ Show'}</span>
                    </button>
                    {showExplanation && (
                        <div className="px-4 pb-4 space-y-3 text-sm">
                            {/* Summary */}
                            <p className="text-foreground/80">{structuredExplanation?.summary || `This plan allocates ${plan.days?.length || 0} days with ${plan.days?.filter((d: any) => !d.isRestDay).length || 0} active blocks totaling ${plan.plannedHours ? Math.round(plan.plannedHours * 60) : 0} minutes of study time.`}</p>

                            {/* Time Budget */}
                            <div className="flex items-start gap-2">
                                <span className="text-amber-500 mt-0.5">⏰</span>
                                <div>
                                    <span className="font-medium text-foreground">Time Budget:</span>
                                    <span className="text-foreground/70 ml-1">{structuredExplanation?.timeBudget?.description || `${Math.round((plan.plannedHours || 0) * 60)} minutes planned across the week`}</span>
                                </div>
                            </div>

                            {/* Schedule Awareness */}
                            {structuredExplanation?.scheduleAwareness?.hasClasses && (
                                <div className="flex items-start gap-2">
                                    <span className="text-blue-500 mt-0.5">📚</span>
                                    <div>
                                        <span className="font-medium text-foreground">Schedule:</span>
                                        <span className="text-foreground/70 ml-1">{structuredExplanation.scheduleAwareness.description}</span>
                                    </div>
                                </div>
                            )}

                            {/* Task Priorities */}
                            <div className="flex items-start gap-2">
                                <span className="text-primary mt-0.5">🎯</span>
                                <div>
                                    <span className="font-medium text-foreground">Top Priority:</span>
                                    <span className="text-foreground/70 ml-1">{structuredExplanation?.taskPriorities?.topGoal || 'Tasks distributed across goals'}</span>
                                    {structuredExplanation?.taskPriorities?.reason && (
                                        <span className="text-foreground/50 ml-1">— {structuredExplanation.taskPriorities.reason}</span>
                                    )}
                                </div>
                            </div>

                            {/* Exam Boosts */}
                            {(structuredExplanation?.taskPriorities?.examBoosts?.length || 0) > 0 && (
                                <div className="flex items-start gap-2">
                                    <span className="text-red-500 mt-0.5">📝</span>
                                    <div>
                                        <span className="font-medium text-foreground">Exam Boosts:</span>
                                        {structuredExplanation.taskPriorities.examBoosts.map((eb: any, i: number) => (
                                            <span key={i} className="text-foreground/70 ml-1">
                                                {eb.goal} (exam in {eb.daysUntil} day{eb.daysUntil !== 1 ? 's' : ''}, +{eb.boost} priority){i < structuredExplanation.taskPriorities.examBoosts.length - 1 ? ', ' : ''}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Cognitive Balance */}
                            <div className="flex items-start gap-2">
                                <span className="text-emerald-500 mt-0.5">⚖️</span>
                                <div>
                                    <span className="font-medium text-foreground">Balance:</span>
                                    <span className="text-foreground/70 ml-1">{structuredExplanation?.cognitiveBalance?.description || 'Balanced work and rest days'}</span>
                                    {(structuredExplanation?.cognitiveBalance?.recoveryDays?.length || 0) > 0 && (
                                        <span className="text-foreground/50 ml-1">Recovery: {structuredExplanation.cognitiveBalance.recoveryDays.join(', ')}</span>
                                    )}
                                </div>
                            </div>

                            {/* Energy Shift */}
                            {structuredExplanation?.energyShift && (
                                <div className="flex items-start gap-2">
                                    <span className="text-orange-500 mt-0.5">⚡</span>
                                    <div>
                                        <span className="font-medium text-foreground">Adjustment:</span>
                                        <span className="text-foreground/70 ml-1">{structuredExplanation.energyShift}</span>
                                    </div>
                                </div>
                            )}

                            {/* Other Adjustments */}
                            {(structuredExplanation?.adjustments?.length || 0) > 0 && (
                                <div className="flex items-start gap-2">
                                    <span className="text-muted-foreground mt-0.5">🔧</span>
                                    <div>
                                        <span className="font-medium text-foreground">Other Adjustments:</span>
                                        {structuredExplanation.adjustments.map((adj: string, i: number) => (
                                            <p key={i} className="text-foreground/50 ml-1 text-xs">{adj}</p>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <button
                                onClick={() => setShowExplanation(false)}
                                className="text-xs text-muted-foreground hover:text-foreground transition-colors mt-2"
                            >
                                Hide explanation
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Weekly Stats */}
            {plan && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-gradient-to-br from-primary/20 to-primary/5 rounded-xl p-4 border border-primary/20">
                        <div className="text-2xl mb-1">⚡</div>
                        <p className="text-2xl font-bold text-primary">{completionRate}%</p>
                        <p className="text-xs text-muted-foreground">Completion Rate</p>
                    </div>
                    <div className="bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 rounded-xl p-4 border border-emerald-500/20">
                        <div className="text-2xl mb-1">✅</div>
                        <p className="text-2xl font-bold text-emerald-500">{plan.days?.filter(b => b.isCompleted).length || 0}</p>
                        <p className="text-xs text-muted-foreground">Tasks Done</p>
                    </div>
                    <div className="bg-gradient-to-br from-amber-500/20 to-amber-500/5 rounded-xl p-4 border border-amber-500/20">
                        <div className="text-2xl mb-1">⏱️</div>
                        <p className="text-2xl font-bold text-amber-500">{Math.round(completedMinutes / 60)}h</p>
                        <p className="text-xs text-muted-foreground">Time Spent</p>
                    </div>
                    <div className="bg-gradient-to-br from-blue-500/20 to-blue-500/5 rounded-xl p-4 border border-blue-500/20">
                        <div className="text-2xl mb-1">🎯</div>
                        <p className="text-2xl font-bold text-blue-500">{plan.plannedHours.toFixed(0)}h</p>
                        <p className="text-xs text-muted-foreground">Planned</p>
                    </div>
                </div>
            )}

            {/* Semester Progress - Goals with Deadlines */}
            {goalsWithDeadlines.length > 0 && (
                <div className="bg-secondary/30 rounded-xl border border-border/50 p-4">
                    <h3 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                        <span className="text-lg">📚</span>
                        Semester Progress
                    </h3>
                    <div className="space-y-3">
                        {goalsWithDeadlines.map(goal => {
                            const deadlineDate = new Date(goal.deadline!)
                            const now = new Date()
                            const weeksUntilDeadline = Math.max(0, Math.ceil((deadlineDate.getTime() - now.getTime()) / (7 * 24 * 60 * 60 * 1000)))
                            const estimatedWeeks = Math.ceil(goal.estimatedMinutes / (5 * 60)) // Assuming 5h/week study
                            const progress = goal.totalSessionsCompleted > 0
                                ? Math.min(100, Math.round((goal.totalSessionsCompleted * 25 / goal.estimatedMinutes) * 100)) // Assuming 25min per session
                                : 0
                            const isBehind = weeksUntilDeadline < estimatedWeeks * 0.5 && progress < 50

                            return (
                                <div key={goal.id} className="flex items-center gap-3">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <p className="text-sm font-medium text-foreground truncate">{goal.name}</p>
                                            {isBehind && (
                                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 font-medium">
                                                    Behind
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-3 mt-1">
                                            <span className="text-xs text-muted-foreground">
                                                {weeksUntilDeadline}w left
                                            </span>
                                            <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full transition-all ${isBehind ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                                    style={{ width: `${progress}%` }}
                                                />
                                            </div>
                                            <span className="text-xs text-muted-foreground">
                                                {progress}%
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}

            {/* No plan message */}
            {!plan && (
                <div className="text-center py-16 bg-secondary/30 rounded-2xl border border-dashed border-border">
                    <p className="text-5xl mb-4">🗓️</p>
                    {!canGeneratePlan ? (
                        <>
                            <h3 className="text-xl font-semibold text-foreground mb-2">
                                Past Week - No Plan
                            </h3>
                            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                                No plan was generated for this week. You can only generate plans for current and future weeks.
                            </p>
                        </>
                    ) : (
                        <>
                            <h3 className="text-xl font-semibold text-foreground mb-2">
                                No Plan for This Week
                            </h3>
                            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                                Answer 3 quick questions and let the planner create your personalized week.
                            </p>
                            <button
                                onClick={() => setShowWizard(true)}
                                className="bg-primary text-primary-foreground px-6 py-3 rounded-xl 
                                    font-semibold hover:bg-primary/90 transition-colors text-lg"
                            >
                                ✨ Create My Week
                            </button>
                        </>
                    )}
                </div>
            )}

            {/* Weekly Grid */}
            {plan && (
                <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragStart={handleDragStart}
                    onDragOver={handleDragOver}
                    onDragEnd={handleDragEnd}
                >
                    <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
                        {DAYS_OF_WEEK.map(day => {
                            const blocks = blocksByDay[day]
                            const isToday = day === todayName
                            const isDropTarget = overDay === day && activeId !== null
                            const dayMinutes = blocks.reduce((sum, b) => sum + b.plannedMinutes, 0)
                            const dayCompleted = blocks.filter(b => b.isCompleted).length

                            // Cognitive load scoring
                            const COGNITIVE_LOAD_MAP: Record<string, number> = {
                                'LIGHT': 2,
                                'MEDIUM': 5,
                                'HEAVY': 8
                            }
                            const cognitiveLoadSum = blocks.reduce((sum, b) => {
                                if (b.blockType === 'RECOVERY' || b.goal?.isBuffer) return sum
                                return sum + (COGNITIVE_LOAD_MAP[b.goal?.cognitiveLoad] || 5)
                            }, 0)

                            // Dynamic capacity calibration based on historical weekday completion rates
                            const dayRate = performance?.weekdayCompletionRates?.[day]
                            const isFailingDay = dayRate != null && dayRate < 0.45
                            const maxCognitiveLoad = isFailingDay ? 13 : 20 // 65% of 20 is 13
                            const loadPercentage = Math.min(100, Math.round((cognitiveLoadSum / maxCognitiveLoad) * 100))

                            // HSL tailored colors for wabi-sabi aesthetics
                            let barometerColor = 'bg-[#8f9e8b]' // moss green
                            let textLoadColor = 'text-[#606e5c]'
                            let loadLabel = 'Balanced'
                            if (cognitiveLoadSum > maxCognitiveLoad) {
                                barometerColor = 'bg-[#b05b4b]' // overload rust red
                                textLoadColor = 'text-[#b05b4b]'
                                loadLabel = 'Overloaded'
                            } else if (cognitiveLoadSum >= Math.round(maxCognitiveLoad * 0.75)) {
                                barometerColor = 'bg-[#c38e70]' // heavy rust clay
                                textLoadColor = 'text-[#a26b4c]'
                                loadLabel = 'Heavy'
                            } else if (cognitiveLoadSum >= Math.round(maxCognitiveLoad * 0.4)) {
                                barometerColor = 'bg-[#d4a373]' // moderate terracotta sand
                                textLoadColor = 'text-[#b87f4c]'
                                loadLabel = 'Moderate'
                            } else {
                                barometerColor = 'bg-[#8f9e8b]' // light moss green
                                textLoadColor = 'text-[#606e5c]'
                                loadLabel = 'Light'
                            }

                            const hasBufferBlock = blocks.some(b => b.goal?.isBuffer)

                            return (
                                <div
                                    key={day}
                                    className={`journal-card-sketch-sm p-3 border-2 transition-all bg-gradient-to-br ${isToday
                                            ? 'bg-primary/10 border-primary/50 ring-2 ring-primary/20'
                                            : isDropTarget
                                                ? 'bg-primary/5 border-primary/40 ring-2 ring-primary/10 scale-[1.02]'
                                                : `bg-secondary/30 ${DAY_STYLES[day]} ${DAY_COLORS[day]}`
                                        }`}
                                >
                                    {/* Day Header */}
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                            <span className={`font-bold text-sm 
                                                ${isToday ? 'text-primary' : 'text-foreground'}`}
                                            >
                                                {day.slice(0, 3)}
                                            </span>
                                            {isToday && (
                                                <span className="text-xs bg-primary text-primary-foreground px-1.5 py-0.5 rounded animate-pulse">
                                                    Today
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs text-muted-foreground">
                                                {Math.round(dayMinutes / 60)}h
                                            </span>
                                            {blocks.length > 0 && (
                                                <div className="relative group/baro">
                                                    {/* The vertical wabi-sabi HSL fluid-fill cognitive load barometer */}
                                                    <div className="w-2.5 h-7 rounded-full bg-[#f4ebd0] dark:bg-stone-800 border border-stone-400/40 relative overflow-hidden cursor-help shadow-[inset_0_1px_2px_rgba(0,0,0,0.1)]">
                                                        <div 
                                                            className={`absolute bottom-0 left-0 right-0 rounded-b-full transition-all duration-700 ${barometerColor}`}
                                                            style={{ height: `${loadPercentage}%` }}
                                                        />
                                                    </div>

                                                    {/* Hover details overlay (parchment handwritten-style) */}
                                                    <div className="absolute right-0 top-8 z-50 hidden group-hover/baro:block w-52 p-3 bg-[#fdfaf2] text-[#2c2621] border border-[#d2c2ad] rounded-lg shadow-xl font-serif text-xs leading-relaxed transform translate-x-12 sm:translate-x-0 border-l-4 border-l-[#c38e70]">
                                                        <div className="border-b border-[#ebdcb9] pb-1.5 mb-1.5 font-bold flex items-center justify-between text-sm">
                                                            <span>Cognitive Load</span>
                                                            <span className={`px-2 py-0.5 rounded-full text-xs text-stone-100 ${barometerColor}`}>
                                                                {loadLabel}
                                                            </span>
                                                        </div>
                                                        <div className="space-y-2 text-left">
                                                            <div className="flex justify-between text-sm">
                                                                <span>Current Load:</span>
                                                                <span className="font-mono font-bold">{cognitiveLoadSum} pts</span>
                                                            </div>
                                                            <div className="flex justify-between text-sm">
                                                                <span>Day Capacity:</span>
                                                                <span className="font-mono">{maxCognitiveLoad} pts</span>
                                                            </div>
                                                            {isFailingDay && (
                                                                <div className="text-xs text-amber-700 italic border-t border-[#ebdcb9]/40 pt-1 mt-1 font-sans">
                                                                    ⚠️ Reduced by 35% based on low historical completion ({Math.round((dayRate || 0) * 100)}%).
                                                                </div>
                                                            )}
                                                            {hasBufferBlock && (
                                                                <div className="text-xs text-emerald-700 italic border-t border-[#ebdcb9]/40 pt-1 font-sans">
                                                                    🌿 30-m Buffer block injected to prevent fatigue.
                                                                </div>
                                                            )}
                                                            <div className="border-t border-[#ebdcb9] pt-1.5 mt-1 text-xs text-stone-600 italic text-center font-serif leading-snug">
                                                                &ldquo;Rest is not a void; it is the soil from which focus grows.&rdquo;
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Day Progress Bar */}
                                    {blocks.length > 0 && (
                                        <div className="mb-2">
                                            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                                                <div 
                                                    className={`h-full rounded-full transition-all duration-500 ${
                                                        dayCompleted === blocks.length 
                                                            ? 'bg-emerald-500' 
                                                            : dayCompleted > 0 
                                                                ? 'bg-primary' 
                                                                : 'bg-muted-foreground/30'
                                                    }`}
                                                    style={{ width: `${(dayCompleted / blocks.length) * 100}%` }}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Day Blocks */}
                                    <div className="space-y-2 min-h-[60px]">
                                        {/* Fixed schedule blocks (non-draggable) */}
                                        {scheduleByDay[day]?.length > 0 && (
                                            <div className="space-y-1.5">
                                                {scheduleByDay[day].map(item => (
                                                    <div
                                                        key={`fixed-${item.id}`}
                                                        className="p-2 rounded-lg text-sm bg-muted/50 border border-dashed border-muted-foreground/30 opacity-70"
                                                        title={`${item.startTime} - ${item.endTime} (Fixed)`}
                                                    >
                                                        <div className="flex items-start justify-between gap-1">
                                                            <div className="flex items-start gap-1 flex-1 min-w-0">
                                                                <span className="text-xs text-muted-foreground mt-0.5" aria-hidden="true">🔒</span>
                                                                <div className="flex-1 min-w-0">
                                                                    <p className="font-medium truncate text-xs text-muted-foreground">
                                                                        {item.title}
                                                                    </p>
                                                                    <div className="flex items-center gap-1 mt-0.5">
                                                                        <span className="text-muted-foreground text-[10px]">
                                                                            {item.startTime} - {item.endTime}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {/* Regular planner blocks (draggable) */}
                                        <SortableContext
                                            items={blocks.map(b => b.id)}
                                            strategy={verticalListSortingStrategy}
                                        >
                                            <div className="space-y-2">
                                                {blocks.length === 0 && scheduleByDay[day]?.length === 0 ? (
                                                    <div className="text-center py-4 text-emerald-400 text-xs">
                                                        <span className="text-lg">🌿</span>
                                                        <p className="mt-1">Rest day</p>
                                                    </div>
                                                ) : blocks.length === 0 ? (
                                                    <div className="text-center py-2 text-xs text-muted-foreground">
                                                        <p>No tasks scheduled</p>
                                                    </div>
                                                ) : (
                                                    blocks.map(block => (
                                                        <div
                                                            key={block.id}
                                                            onMouseEnter={() => setHoveredBlock(block.id)}
                                                            onMouseLeave={() => setHoveredBlock(null)}
                                                        >
                                                            <SortableBlock
                                                                block={block}
                                                                hoveredBlock={hoveredBlock}
                                                                markingComplete={markingComplete}
                                                                onComplete={openTimePrompt}
                                                                onSkip={(id) => setSkippingBlock(id)}
                                                            />
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </SortableContext>
                                    </div>

                                    {/* Day Completion Status */}
                                    {blocks.length > 0 && (
                                        <div className="mt-2 pt-2 border-t border-border/50 text-center">
                                            <span className={`text-xs font-medium ${
                                                dayCompleted === blocks.length 
                                                    ? 'text-emerald-400' 
                                                    : 'text-muted-foreground'
                                            }`}>
                                                {dayCompleted === blocks.length 
                                                    ? '🎉 All done!' 
                                                    : `${dayCompleted}/${blocks.length} completed`
                                                }
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                    <DragOverlay>
                        {activeBlock ? (
                            <div className="p-2 rounded-lg text-sm bg-primary/20 border border-primary/40 shadow-lg opacity-90 cursor-grabbing">
                                <div className="flex items-center gap-1">
                                    <span className="text-xs" aria-hidden="true">⋮⋮</span>
                                    <p className="font-medium truncate text-xs">{activeBlock.goal?.name || 'Task'}</p>
                                    <span className="text-muted-foreground text-[10px]">{activeBlock.plannedMinutes}m</span>
                                </div>
                            </div>
                        ) : null}
                    </DragOverlay>
                </DndContext>
            )}

            {/* Time Prompt Modal */}
            {completingBlock && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setCompletingBlock(null)}>
                    <div className="bg-card border border-border rounded-xl p-4 w-80 shadow-xl" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-sm font-medium text-foreground mb-3">How long did you spend?</h3>
                        {(() => {
                            const block = plan?.days?.find(b => b.id === completingBlock)
                            return block ? (
                                <p className="text-xs text-muted-foreground mb-3">{block.goal?.name || 'Task'} — planned {block.plannedMinutes} min</p>
                            ) : null
                        })()}
                        <div className="flex flex-wrap gap-2 mb-3">
                            {(() => {
                                const block = plan?.days?.find(b => b.id === completingBlock)
                                const planned = block?.plannedMinutes || 25
                                // Show planned time first, then standard options (deduplicated)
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
                            const block = plan?.days?.find(b => b.id === skippingBlock)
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
                                    onClick={() => handleSkipBlock(skippingBlock, reason.value)}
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
