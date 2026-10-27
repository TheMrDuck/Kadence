'use client'

import { useState, useEffect, useCallback } from 'react'
import { DrawablyButton } from 'drawably/react'
import { Calendar, Brain, Clock, BookOpen, Target, FileText, Scale, Zap, Settings, CheckCircle, Sparkles, Trophy, Lock } from 'lucide-react'
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent, DragOverlay, DragStartEvent, DragOverEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { WeeklyPlanWithBlocks, DailyBlockWithGoal } from '@/types'
import PlanningWizard from './PlanningWizard'
import VelocityInsights from './VelocityInsights'
import WeekNavigation from './WeekNavigation'
import WeeklyReview from './WeeklyReview'
import SmartRescheduler from './SmartRescheduler'
import { fireConfetti } from '@/lib/confetti'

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
    weekNumber?: number
    year?: number
    currentWeekStart?: Date
}

function getWeekNumber(date: Date): number {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
    const dayNum = d.getUTCDay() || 7
    d.setUTCDate(d.getUTCDate() + 4 - dayNum)
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)
}

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

interface SortableBlockProps {
    block: DailyBlockWithGoal | any
    hoveredBlock: string | null
    markingComplete: string | null
    onComplete: (id: string) => void
    onSkip: (id: string) => void
}

function SortableBlock({ block, hoveredBlock, markingComplete, onComplete, onSkip }: SortableBlockProps) {
    const isStatic = block.goal?.isDynamic === false
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: block.id, disabled: isStatic })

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
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-[colors,transform] ${isStatic ? 'cursor-default' : 'cursor-pointer'} focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1
                ${isDragging ? 'opacity-50 scale-105 shadow-hover ring-2 ring-primary z-50' : ''}
                ${block.isCompleted
                    ? 'bg-verdigris/15 text-verdigris border border-verdigris/20'
                    : block.blockType === 'PRIMARY'
                        ? 'bg-primary/10 border border-primary/30 hover:bg-primary/20'
                        : 'bg-background/80 border border-border hover:bg-background hover:border-primary/30'
                }`}
            {...attributes}
        >
            {isStatic && (
                <span className="text-muted-foreground/40 text-[10px]" title="Static. Cannot be moved."><Lock size={10} /></span>
            )}
            {!isStatic && (
            <button
                className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground transition-colors focus:outline-none rounded"
                {...listeners}
                aria-label={`Drag to reorder ${block.goal?.name || 'Task'}`}
            >
                <span className="text-[10px]" aria-hidden="true">⋮⋮</span>
            </button>
            )}
            <span className={`font-medium whitespace-nowrap ${block.isCompleted ? 'line-through' : ''}`}>
                {block.goal?.name || 'Task'}
            </span>
            <span className="text-muted-foreground/60 whitespace-nowrap">{block.plannedMinutes}m</span>
            {block.blockType === 'PRIMARY' && (
                <span className="text-xs" aria-label="Primary task">⭐</span>
            )}
            {!block.isCompleted && !block.isSkipped && (
                <>
                    <button
                        onClick={() => onComplete(block.id)}
                        disabled={markingComplete === block.id}
                        aria-label={`Mark ${block.goal?.name || 'Task'} as complete`}
                        className="p-0.5 rounded hover:bg-verdigris/20 text-muted-foreground hover:text-verdigris transition-colors"
                    >
                        {markingComplete === block.id ? (
                            <span className="animate-spin text-xs" aria-label="Completing">⏳</span>
                        ) : (
                            <span className="text-xs" aria-hidden="true">○</span>
                        )}
                    </button>
                    <button
                        onClick={() => onSkip(block.id)}
                        aria-label={`Skip ${block.goal?.name || 'Task'}`}
                        className="p-0.5 rounded text-muted-foreground hover:text-ochre transition-colors"
                    >
                        <span className="text-xs" aria-hidden="true">⏭</span>
                    </button>
                </>
            )}
            {block.isCompleted && (
                <span className="text-verdigris text-xs" aria-label="Completed">✓</span>
            )}
            {block.isSkipped && (
                <span className="text-ochre text-xs" aria-label={`Skipped: ${block.skipReason}`}>⏭</span>
            )}
        </div>
    )
}

export default function WeeklyPlanner({
    initialPlan,
    weekStart,
    weekNumber,
    year,
    currentWeekStart,
}: WeeklyPlannerProps) {
    const [plan, setPlan] = useState<WeeklyPlanWithBlocks | null>(initialPlan)
    const [performance, setPerformance] = useState<any>(null)
    const [adaptive, setAdaptive] = useState<any>(null)
    const [structuredExplanation, setStructuredExplanation] = useState<any>(null)
    const [isGenerating, setIsGenerating] = useState(false)
    const [showWizard, setShowWizard] = useState(false)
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
    const [customSkipReason, setCustomSkipReason] = useState<string | null>(null)

    // Day detail panel state
    const [selectedDayDetail, setSelectedDayDetail] = useState<string | null>(null)
    const [dayMoods, setDayMoods] = useState<Record<string, any[]>>({})
    const [dayFocusSessions, setDayFocusSessions] = useState<Record<string, any[]>>({})

    const currentWeekStartStr = weekStart || new Date().toISOString().split('T')[0]
    const resolvedWeekStart = currentWeekStart || (weekStart ? new Date(weekStart + 'T00:00:00') : new Date())
    const resolvedWeekNumber = weekNumber || getWeekNumber(resolvedWeekStart)
    const resolvedYear = year || resolvedWeekStart.getFullYear()

    // Check if the viewed week is in the past (cannot generate plans for past weeks)
    const getWeekStartDate = (d: string) => new Date(d)
    const viewedWeekStart = getWeekStartDate(currentWeekStartStr)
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
                    weekStart: currentWeekStartStr,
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

    // Fetch mood + focus sessions for selected day detail
    useEffect(() => {
        if (!selectedDayDetail || !plan) return

        const dateStr = selectedDayDetail

        // Fetch moods (API returns last 30 days, filter client-side)
        fetch(`/api/moods?days=7`)
            .then(res => res.json())
            .then(data => {
                if (data.success && data.data?.entries) {
                    const dayEntries = data.data.entries.filter((e: any) =>
                        new Date(e.date).toISOString().split('T')[0] === dateStr
                    )
                    setDayMoods(prev => ({ ...prev, [dateStr]: dayEntries }))
                }
            })
            .catch(() => {})

        // Fetch focus sessions (API returns last N sessions, filter client-side)
        fetch(`/api/focus-sessions?limit=50`)
            .then(res => res.json())
            .then(data => {
                if (data.success && data.data) {
                    const daySessions = data.data.filter((s: any) => {
                        const sessionDate = new Date(s.startTime || s.createdAt).toISOString().split('T')[0]
                        return sessionDate === dateStr
                    })
                    setDayFocusSessions(prev => ({ ...prev, [dateStr]: daySessions }))
                }
            })
            .catch(() => {})
    }, [selectedDayDetail, plan])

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
            fireConfetti({
                particleCount: 50,
                spread: 60,
                origin: { y: 0.7 },
                colors: ['hsl(var(--primary))', 'hsl(var(--sienna-light))', 'hsl(var(--gold))'],
            })

            // Use blocks API for proper completion
            const response = await fetch('/api/blocks', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ blockId, isCompleted: true, actualMinutes: actualMinutes || block?.plannedMinutes }),
            })

            if (!response.ok) {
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

    const openTimePrompt = async (blockId: string) => {
        const block = plan?.days?.find(b => b.id === blockId)
        if (!block) return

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
                        handleCompleteBlock(blockId, totalMinutes)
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

    return (
        <div className="notebook-two-page-grid pb-12">
            {/* ── LEFT PAGE (Verso): Centered Navigation & Weekly Generated Plan ── */}
            <div className="notebook-page-verso space-y-6">
                {/* Journal Page Header */}
                <div className="journal-page-header">
                    <p className="type-overline mb-1">Weekly Spread</p>
                    <h1 className="journal-page-date">Week {resolvedWeekNumber} · {resolvedYear}</h1>
                    <p className="journal-page-entry-line">
                        Map out your week, review accomplishments, and structure your days.
                    </p>
                </div>

                {/* Week Navigation - Centered */}
                <div className="flex justify-center items-center my-2 w-full">
                    <WeekNavigation
                        currentWeekStart={resolvedWeekStart}
                        weekNumber={resolvedWeekNumber}
                        year={resolvedYear}
                    />
                </div>

                {/* Plan Header & Action Controls */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-2 border-t border-border/40">
                    <div>
                        <h2 className="type-headline">
                            Weekly Plan
                        </h2>
                        {plan && (
                            <p className="type-caption mt-0.5">
                                Week {plan.weekNumber} · {plan.plannedHours.toFixed(1)}h planned
                                {plan.isMinimumViable && (
                                    <span className="ml-2 text-ochre font-medium">(Minimum Viable)</span>
                                )}
                            </p>
                        )}
                    </div>

                    <DrawablyButton
                        variant="solid"
                        onClick={() => setShowWizard(true)}
                        disabled={isGenerating || !canGeneratePlan}
                        title={!canGeneratePlan ? 'Cannot generate plans for past weeks' : undefined}
                        className="text-xs font-semibold px-4 py-2 cursor-pointer"
                    >
                        {isGenerating ? (
                            <span className="flex items-center gap-1.5"><Zap size={14} className="animate-spin" /> Generating...</span>
                        ) : !canGeneratePlan ? (
                            'Past Week'
                        ) : plan ? (
                            <span className="flex items-center gap-1.5"><Zap size={14} /> Regenerate</span>
                        ) : (
                            <span className="flex items-center gap-1.5"><Sparkles size={14} /> Generate Week</span>
                        )}
                    </DrawablyButton>
                </div>

                {/* No plan message */}
                {!plan && (
                    <div className="text-center py-12 px-4 max-w-lg mx-auto journal-card p-6 paper-grain">
                        {!canGeneratePlan ? (
                            <>
                                <h3 className="type-title text-foreground mb-2">
                                    Past Week - No Plan
                                </h3>
                                <p className="type-caption text-muted-foreground mb-4 max-w-md mx-auto">
                                    No plan was generated for this week. You can only generate plans for current and future weeks.
                                </p>
                            </>
                        ) : (
                            <>
                                <h3 className="type-title text-foreground mb-2">
                                    No Plan for This Week
                                </h3>
                                <p className="type-caption text-muted-foreground mb-6 max-w-md mx-auto">
                                    Answer 3 quick questions and let the planner create your personalized week.
                                </p>
                                <DrawablyButton
                                    variant="solid"
                                    onClick={() => setShowWizard(true)}
                                    className="px-5 py-2.5 text-sm font-semibold cursor-pointer"
                                >
                                    <span className="flex items-center gap-2">
                                        <Sparkles size={16} /> Create My Week
                                    </span>
                                </DrawablyButton>
                            </>
                        )}
                    </div>
                )}

                {/* Weekly Schedule Grid */}
                {plan && (
                    <DndContext
                        id="weekly-planner-dnd"
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragStart={handleDragStart}
                        onDragOver={handleDragOver}
                        onDragEnd={handleDragEnd}
                    >
                        <div className="space-y-2">
                            {DAYS_OF_WEEK.map(day => {
                                const blocks = blocksByDay[day]
                                const isToday = day === todayName
                                const isDropTarget = overDay === day && activeId !== null
                                const dayMinutes = blocks.reduce((sum, b) => sum + b.plannedMinutes, 0)
                                const dayCompleted = blocks.filter(b => b.isCompleted).length

                                const COGNITIVE_LOAD_MAP: Record<string, number> = {
                                    'LIGHT': 2,
                                    'MEDIUM': 5,
                                    'HEAVY': 8,
                                }
                                const cognitiveLoadSum = blocks.reduce((sum, b) => {
                                    if (b.blockType === 'RECOVERY' || b.goal?.isBuffer) return sum
                                    return sum + (COGNITIVE_LOAD_MAP[b.goal?.cognitiveLoad] || 5)
                                }, 0)

                                const dayRate = performance?.weekdayCompletionRates?.[day]
                                const isFailingDay = dayRate != null && dayRate < 0.45
                                const maxCognitiveLoad = isFailingDay ? 13 : 20
                                const loadPercentage = Math.min(100, Math.round((cognitiveLoadSum / maxCognitiveLoad) * 100))

                                let barometerColor = 'bg-[var(--barometer-light)]'
                                let textLoadColor = 'text-[var(--barometer-light-text)]'
                                let loadLabel = 'Balanced'
                                if (cognitiveLoadSum > maxCognitiveLoad) {
                                    barometerColor = 'bg-[var(--barometer-overload)]'
                                    textLoadColor = 'text-[var(--barometer-overload-text)]'
                                    loadLabel = 'Overloaded'
                                } else if (cognitiveLoadSum >= Math.round(maxCognitiveLoad * 0.75)) {
                                    barometerColor = 'bg-[var(--barometer-heavy)]'
                                    textLoadColor = 'text-[var(--barometer-heavy-text)]'
                                    loadLabel = 'Heavy'
                                } else if (cognitiveLoadSum >= Math.round(maxCognitiveLoad * 0.4)) {
                                    barometerColor = 'bg-[var(--barometer-moderate)]'
                                    textLoadColor = 'text-[var(--barometer-moderate-text)]'
                                    loadLabel = 'Moderate'
                                } else {
                                    barometerColor = 'bg-[var(--barometer-light)]'
                                    textLoadColor = 'text-[var(--barometer-light-text)]'
                                    loadLabel = 'Light'
                                }

                                return (
                                    <div
                                        key={day}
                                        className={`flex items-start gap-3 p-3 rounded-xl border transition-[colors,shadow] ${isToday
                                                ? 'bg-primary/5 border-primary/40 ring-1 ring-primary/20'
                                                : isDropTarget
                                                    ? 'bg-primary/5 border-primary/30 ring-1 ring-primary/10'
                                                    : `bg-secondary/20 border-border/50 hover:border-border`
                                            }`}
                                    >
                                        {/* Day Header — left side */}
                                        <div className="w-16 shrink-0 text-center">
                                            <button
                                                onClick={() => {
                                                    const dayIndex = DAYS_OF_WEEK.indexOf(day)
                                                    const d = new Date(currentWeekStartStr)
                                                    d.setDate(d.getDate() + dayIndex)
                                                    const dateStr = d.toISOString().split('T')[0]
                                                    setSelectedDayDetail(selectedDayDetail === dateStr ? null : dateStr)
                                                }}
                                                className={`font-bold text-sm ${isToday ? 'text-primary' : 'text-foreground'} hover:underline`}
                                            >
                                                {day.slice(0, 3)}
                                            </button>
                                            {isToday && (
                                                <span className="block text-[10px] bg-primary text-primary-foreground px-1 py-0.5 rounded mt-0.5">
                                                    Today
                                                </span>
                                            )}
                                            {structuredExplanation?.midWeekAdjustment?.pastDays?.includes(day) && (
                                                <span className="block text-[9px] text-muted-foreground/60 uppercase tracking-wider mt-0.5">
                                                    Past
                                                </span>
                                            )}
                                            <span className="block text-xs text-muted-foreground mt-1">
                                                {Math.round(dayMinutes / 60)}h
                                            </span>
                                            {blocks.length > 0 && (
                                                <div className="relative group/baro mt-1.5 inline-block">
                                                    <div className="w-2 h-5 rounded-full bg-[var(--barometer-bg)] border border-[var(--barometer-border)] relative overflow-hidden cursor-help mx-auto shadow-xs">
                                                        <div
                                                            className={`absolute bottom-0 left-0 right-0 rounded-b-full transition-[height] duration-700 ${barometerColor}`}
                                                            style={{ height: `${loadPercentage}%` }}
                                                        />
                                                    </div>
                                                    <div className="absolute left-full top-0 z-50 hidden group-hover/baro:block w-48 p-2.5 bg-[var(--tooltip-bg)] text-[var(--tooltip-fg)] border border-[var(--tooltip-border)] rounded-lg shadow-modal font-display text-xs leading-relaxed ml-2">
                                                        <div className="font-bold mb-1">Cognitive Load</div>
                                                        <div className="flex justify-between"><span>Load:</span><span className="font-mono">{cognitiveLoadSum} pts</span></div>
                                                        <div className="flex justify-between"><span>Capacity:</span><span className="font-mono">{maxCognitiveLoad} pts</span></div>
                                                        <div className={`mt-1 font-medium ${textLoadColor}`}>{loadLabel}</div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Day Blocks — horizontal flow */}
                                        <div className="flex-1 min-w-0">
                                            {/* Progress bar */}
                                            {blocks.length > 0 && (
                                                <div className="mb-2">
                                                    <div className="h-1 bg-muted rounded-full overflow-hidden">
                                                        <div
                                                            className={`h-full rounded-full transition-[width] duration-500 ${
                                                                dayCompleted === blocks.length
                                                                    ? 'bg-verdigris'
                                                                    : dayCompleted > 0
                                                                        ? 'bg-primary'
                                                                        : 'bg-muted-foreground/30'
                                                            }`}
                                                            style={{ width: `${(dayCompleted / blocks.length) * 100}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {/* Fixed schedule blocks */}
                                            {scheduleByDay[day]?.length > 0 && (
                                                <div className="flex flex-wrap gap-1.5 mb-1.5">
                                                    {scheduleByDay[day].map(item => (
                                                        <div
                                                            key={`fixed-${item.id}`}
                                                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs bg-muted/50 border border-dashed border-muted-foreground/30 opacity-70"
                                                            title={`${item.startTime} - ${item.endTime} (Fixed)`}
                                                        >
                                                            <span className="text-muted-foreground" aria-hidden="true"><Lock size={10} /></span>
                                                            <span className="font-medium text-muted-foreground">{item.title}</span>
                                                            <span className="text-muted-foreground/60">{item.startTime}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            {/* Regular blocks */}
                                            <SortableContext
                                                items={blocks.map(b => b.id)}
                                                strategy={verticalListSortingStrategy}
                                            >
                                                <div className="flex flex-wrap gap-1.5 min-h-[32px]">
                                                    {blocks.length === 0 && scheduleByDay[day]?.length === 0 ? (
                                                        <div className="text-xs py-1">
                                                            {structuredExplanation?.midWeekAdjustment?.pastDays?.includes(day) ? (
                                                                <span className="text-muted-foreground/60 italic">Elapsed (0 tasks)</span>
                                                            ) : (
                                                                <span className="text-verdigris">Rest day</span>
                                                            )}
                                                        </div>
                                                    ) : blocks.length === 0 ? (
                                                        <div className="text-xs py-1">
                                                            {structuredExplanation?.midWeekAdjustment?.pastDays?.includes(day) ? (
                                                                <span className="text-muted-foreground/60 italic">Elapsed (0 tasks)</span>
                                                            ) : (
                                                                <span className="text-muted-foreground">No tasks</span>
                                                            )}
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

                                            {/* Completion status */}
                                            {blocks.length > 0 && (
                                                <div className="mt-1.5">
                                                    <span className={`type-label-sm ${
                                                        dayCompleted === blocks.length
                                                            ? 'text-verdigris'
                                                            : 'text-muted-foreground'
                                                    }`}>
                                                        {dayCompleted === blocks.length
                                                            ? <span className="flex items-center gap-1"><Trophy size={12} /> All done!</span>
                                                            : `${dayCompleted}/${blocks.length} completed`
                                                        }
                                                    </span>
                                                </div>
                                            )}

                                            {/* Day Detail Panel — mood + focus sessions */}
                                            {selectedDayDetail === (() => {
                                                const dayIndex = DAYS_OF_WEEK.indexOf(day)
                                                const d = new Date(currentWeekStartStr)
                                                d.setDate(d.getDate() + dayIndex)
                                                return d.toISOString().split('T')[0]
                                            })() && (
                                                <div className="mt-2 pt-2 border-t border-border/30 space-y-2">
                                                    {dayMoods[selectedDayDetail]?.length > 0 ? (
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-xs text-muted-foreground">Mood:</span>
                                                            <span className="text-sm">
                                                                {dayMoods[selectedDayDetail][0].mood === 5 ? 'Great' :
                                                                 dayMoods[selectedDayDetail][0].mood === 4 ? 'Good' :
                                                                 dayMoods[selectedDayDetail][0].mood === 3 ? 'Okay' :
                                                                 dayMoods[selectedDayDetail][0].mood === 2 ? 'Bad' : 'Terrible'}
                                                            </span>
                                                            <span className="text-xs text-muted-foreground">
                                                                {dayMoods[selectedDayDetail][0].timeOfDay}
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <div className="text-xs text-muted-foreground italic">No mood logged</div>
                                                    )}

                                                    {dayFocusSessions[selectedDayDetail]?.length > 0 && (
                                                        <div>
                                                            <span className="text-xs text-muted-foreground block mb-1">
                                                                Focus sessions ({dayFocusSessions[selectedDayDetail].length})
                                                            </span>
                                                            <div className="space-y-0.5">
                                                                {dayFocusSessions[selectedDayDetail].map((session: any) => (
                                                                    <div key={session.id} className="flex items-center gap-1.5 text-xs text-foreground">
                                                                        <span className="text-verdigris"><Clock size={10} /></span>
                                                                        <span>{session.durationMinutes}min</span>
                                                                        {session.tag && (
                                                                            <span className="text-muted-foreground">, {session.tag}</span>
                                                                        )}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {!dayMoods[selectedDayDetail]?.length && !dayFocusSessions[selectedDayDetail]?.length && (
                                                        <div className="text-xs text-muted-foreground italic text-center py-1">
                                                            No activity logged
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                        <DragOverlay>
                            {activeBlock ? (
                                <div className="p-2 rounded-lg text-sm bg-primary/20 border border-primary/40 shadow-hover opacity-90 cursor-grabbing">
                                    <div className="flex items-center gap-1">
                                        <span className="text-xs" aria-hidden="true">⋮⋮</span>
                                        <p className="font-medium truncate text-xs">{activeBlock.goal?.name || 'Task'}</p>
                                        <span className="text-muted-foreground text-xs">{activeBlock.plannedMinutes}m</span>
                                    </div>
                                </div>
                            ) : null}
                        </DragOverlay>
                    </DndContext>
                )}

                {/* Velocity Insights — per-goal breakdown */}
                {plan && (
                    <VelocityInsights />
                )}
            </div>

            {/* ── RIGHT PAGE (Recto): Reflections, Weekly Summary & Plan Methodology ── */}
            <div className="notebook-page-recto space-y-6">
                {/* Journal Page Header */}
                <div className="journal-page-header">
                    <p className="type-overline mb-1">Review & Methodology</p>
                    <h2 className="journal-page-date">Reflection & Blueprint</h2>
                    <p className="journal-page-entry-line">
                        Reflect on your progress, review key performance metrics, and inspect the algorithm blueprint.
                    </p>
                </div>

                {/* 1. Weekly Reflections (FIRST on right page) */}
                <div className="journal-card p-4 md:p-5 paper-grain space-y-3">
                    <div className="chapter-header mb-1">
                        <span className="chapter-number">§ Reflection</span>
                        <span className="chapter-title">Weekly Reflection</span>
                    </div>
                    <WeeklyReview weeklyPlanId={plan?.id} weekStart={currentWeekStartStr} />
                </div>

                {/* 2. Weekly Summary (SECOND on right page) */}
                <div className="journal-card p-4 md:p-5 paper-grain space-y-4">
                    <div className="chapter-header mb-1">
                        <span className="chapter-number">§ Summary</span>
                        <span className="chapter-title">Weekly Summary</span>
                    </div>

                    {plan ? (
                        <>
                            {/* Summary Metric Cards */}
                            <div className="grid grid-cols-2 gap-3">
                                <div className="note-card note-sage">
                                    <div className="text-xl mb-1"><Zap size={20} /></div>
                                    <p className="text-2xl font-bold" style={{ color: 'hsl(var(--note-sage-fg))' }}>{completionRate}%</p>
                                    <p className="text-xs" style={{ color: 'hsl(var(--note-sage-fg) / 0.7)' }}>Completion Rate</p>
                                </div>
                                <div className="note-card note-wheat">
                                    <div className="text-xl mb-1"><CheckCircle size={20} /></div>
                                    <p className="text-2xl font-bold" style={{ color: 'hsl(var(--note-wheat-fg))' }}>{plan.days?.filter(b => b.isCompleted).length || 0}</p>
                                    <p className="text-xs" style={{ color: 'hsl(var(--note-wheat-fg) / 0.7)' }}>Tasks Done</p>
                                </div>
                                <div className="note-card note-wheat">
                                    <div className="text-xl mb-1"><Clock size={20} /></div>
                                    <p className="text-2xl font-bold" style={{ color: 'hsl(var(--note-wheat-fg))' }}>{Math.round(completedMinutes / 60)}h</p>
                                    <p className="text-xs" style={{ color: 'hsl(var(--note-wheat-fg) / 0.7)' }}>Time Spent</p>
                                </div>
                                <div className="note-card note-rose">
                                    <div className="text-xl mb-1"><Target size={20} /></div>
                                    <p className="text-2xl font-bold" style={{ color: 'hsl(var(--note-rose-fg))' }}>{plan.plannedHours.toFixed(0)}h</p>
                                    <p className="text-xs" style={{ color: 'hsl(var(--note-rose-fg) / 0.7)' }}>Planned</p>
                                </div>
                            </div>

                            {/* Semester Progress - Goals with Deadlines */}
                            {goalsWithDeadlines.length > 0 && (
                                <div className="pt-3 border-t border-border/40 space-y-3">
                                    <h4 className="type-label text-foreground flex items-center gap-1.5 text-xs font-semibold">
                                        <BookOpen size={14} /> Semester Progress
                                    </h4>
                                    <div className="space-y-3">
                                        {goalsWithDeadlines.map(goal => {
                                            const deadlineDate = new Date(goal.deadline!)
                                            const now = new Date()
                                            const weeksUntilDeadline = Math.max(0, Math.ceil((deadlineDate.getTime() - now.getTime()) / (7 * 24 * 60 * 60 * 1000)))
                                            const estimatedWeeks = Math.ceil(goal.estimatedMinutes / (5 * 60))
                                            const progress = goal.totalSessionsCompleted > 0
                                                ? Math.min(100, Math.round((goal.totalSessionsCompleted * 25 / goal.estimatedMinutes) * 100))
                                                : 0
                                            const isBehind = weeksUntilDeadline < estimatedWeeks * 0.5 && progress < 50

                                            return (
                                                <div key={goal.id} className="flex items-center gap-3">
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <p className="text-xs font-medium text-foreground line-clamp-1" title={goal.name}>{goal.name}</p>
                                                            {isBehind && (
                                                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-ochre/20 text-ochre font-medium">
                                                                    Behind
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="flex items-center gap-3 mt-1">
                                                            <span className="text-[11px] text-muted-foreground">
                                                                {weeksUntilDeadline}w left
                                                            </span>
                                                            <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                                                                <div
                                                                    className={`h-full rounded-full transition-[width] ${isBehind ? 'bg-ochre' : 'bg-verdigris'}`}
                                                                    style={{ width: `${progress}%` }}
                                                                />
                                                            </div>
                                                            <span className="text-[11px] text-muted-foreground font-mono">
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
                        </>
                    ) : (
                        <p className="text-xs text-muted-foreground/80 italic font-body">
                            Summary metrics and semester progress will populate as soon as your weekly plan is active.
                        </p>
                    )}
                </div>

                {/* 3. How the plan was built (THIRD on right page) */}
                <div className="journal-card p-4 md:p-5 paper-grain space-y-3">
                    <div className="chapter-header mb-1">
                        <span className="chapter-number">§ Blueprint</span>
                        <span className="chapter-title">How the Plan Was Built</span>
                    </div>

                    {plan ? (
                        <div className="space-y-3 text-xs leading-relaxed font-body">
                            {/* Summary */}
                            <p className="text-foreground/80 leading-relaxed">
                                {structuredExplanation?.summary || `This plan allocates ${plan.days?.length || 0} days with ${plan.days?.filter((d: any) => !d.isRestDay).length || 0} active blocks totaling ${plan.plannedHours ? Math.round(plan.plannedHours * 60) : 0} minutes of study time.`}
                            </p>

                            {/* Mid-Week Schedule Adjustment Notice */}
                            {structuredExplanation?.midWeekAdjustment?.isMidWeek && (
                                <div className="p-2.5 rounded-lg bg-primary/10 border border-primary/20 text-xs space-y-1">
                                    <div className="flex items-center gap-1.5 font-semibold text-primary">
                                        <Calendar size={13} />
                                        <span>Mid-Week Schedule ({structuredExplanation.midWeekAdjustment.generatedDay})</span>
                                    </div>
                                    <p className="text-foreground/80 leading-relaxed">
                                        {structuredExplanation.midWeekAdjustment.scaledTargetNotice}
                                    </p>
                                </div>
                            )}

                            {/* Time Budget */}
                            <div className="flex items-start gap-2">
                                <span className="text-ochre mt-0.5"><Clock size={15} /></span>
                                <div>
                                    <span className="font-semibold text-foreground">Time Budget:</span>
                                    <span className="text-foreground/75 ml-1">{structuredExplanation?.timeBudget?.description || `${Math.round((plan.plannedHours || 0) * 60)} minutes planned across the week`}</span>
                                </div>
                            </div>

                            {/* Schedule Awareness */}
                            {structuredExplanation?.scheduleAwareness?.hasClasses && (
                                <div className="flex items-start gap-2">
                                    <span className="text-primary mt-0.5"><BookOpen size={15} /></span>
                                    <div>
                                        <span className="font-semibold text-foreground">Schedule:</span>
                                        <span className="text-foreground/75 ml-1">{structuredExplanation.scheduleAwareness.description}</span>
                                    </div>
                                </div>
                            )}

                            {/* Task Priorities */}
                            <div className="flex items-start gap-2">
                                <span className="text-primary mt-0.5"><Target size={15} /></span>
                                <div>
                                    <span className="font-semibold text-foreground">Top Priority:</span>
                                    <span className="text-foreground/75 ml-1">{structuredExplanation?.taskPriorities?.topGoal || 'Tasks distributed across goals'}</span>
                                    {structuredExplanation?.taskPriorities?.reason && (
                                        <span className="text-foreground/50 ml-1">. {structuredExplanation.taskPriorities.reason}</span>
                                    )}
                                </div>
                            </div>

                            {/* Exam Boosts */}
                            {(structuredExplanation?.taskPriorities?.examBoosts?.length || 0) > 0 && (
                                <div className="flex items-start gap-2">
                                    <span className="text-destructive mt-0.5"><FileText size={15} /></span>
                                    <div>
                                        <span className="font-semibold text-foreground">Exam Boosts:</span>
                                        {structuredExplanation.taskPriorities.examBoosts.map((eb: any, i: number) => (
                                            <span key={i} className="text-foreground/75 ml-1">
                                                {eb.goal} (exam in {eb.daysUntil} day{eb.daysUntil !== 1 ? 's' : ''}, +{eb.boost} priority){i < structuredExplanation.taskPriorities.examBoosts.length - 1 ? ', ' : ''}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Cognitive Balance */}
                            <div className="flex items-start gap-2">
                                <span className="text-verdigris mt-0.5"><Scale size={15} /></span>
                                <div>
                                    <span className="font-semibold text-foreground">Balance:</span>
                                    <span className="text-foreground/75 ml-1">{structuredExplanation?.cognitiveBalance?.description || 'Balanced work and rest days'}</span>
                                    {(structuredExplanation?.cognitiveBalance?.recoveryDays?.length || 0) > 0 && (
                                        <span className="text-foreground/50 ml-1">Recovery: {structuredExplanation.cognitiveBalance.recoveryDays.join(', ')}</span>
                                    )}
                                </div>
                            </div>

                            {/* Energy Shift */}
                            {structuredExplanation?.energyShift && (
                                <div className="flex items-start gap-2">
                                    <span className="text-ochre mt-0.5"><Zap size={15} /></span>
                                    <div>
                                        <span className="font-semibold text-foreground">Adjustment:</span>
                                        <span className="text-foreground/75 ml-1">{structuredExplanation.energyShift}</span>
                                    </div>
                                </div>
                            )}

                            {/* Other Adjustments */}
                            {(structuredExplanation?.adjustments?.length || 0) > 0 && (
                                <div className="flex items-start gap-2">
                                    <span className="text-muted-foreground mt-0.5"><Settings size={15} /></span>
                                    <div>
                                        <span className="font-semibold text-foreground">Other Adjustments:</span>
                                        {structuredExplanation.adjustments.map((adj: string, i: number) => (
                                            <p key={i} className="text-foreground/50 ml-1 text-xs">{adj}</p>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <p className="text-xs text-muted-foreground/80 italic font-body">
                            The planner algorithm distributes tasks across your available time, accounting for class schedules, task priorities, and cognitive balance.
                        </p>
                    )}
                </div>

                {/* 4. Smart Rescheduler */}
                {plan && <SmartRescheduler weeklyPlanId={plan.id} onReschedule={fetchPlan} />}
            </div>

            {/* Time Prompt Modal */}
            {completingBlock && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/50" onClick={() => setCompletingBlock(null)}>
                    <div className="bg-card border border-border rounded-xl p-4 w-full max-w-sm shadow-modal" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-sm font-medium text-foreground mb-3">How long did you spend?</h3>
                        {(() => {
                            const block = plan?.days?.find(b => b.id === completingBlock)
                            return block ? (
                                <p className="text-xs text-muted-foreground mb-3">{block.goal?.name || 'Task'}. Planned: {block.plannedMinutes} min</p>
                            ) : null
                        })()}
                        <div className="flex flex-wrap gap-2 mb-3">
                            {(() => {
                                const block = plan?.days?.find(b => b.id === completingBlock)
                                const planned = block?.plannedMinutes || 25
                                const options = [planned, 25, 50, 75].filter((v, i, a) => a.indexOf(v) === i)
                                return options.map(mins => (
                                    <DrawablyButton
                                        key={mins}
                                        variant={mins === planned ? 'solid' : 'outline'}
                                        tone={mins === planned ? undefined : 'neutral'}
                                        onClick={() => { setCustomMinutes(mins.toString()); setShowCustomTime(false); confirmCompleteWithMinutes(mins) }}
                                        className="px-3 py-1 text-xs font-medium cursor-pointer"
                                    >
                                        {mins} min{mins === planned ? ' (planned)' : ''}
                                    </DrawablyButton>
                                ))
                            })()}
                            <DrawablyButton
                                variant={showCustomTime ? 'solid' : 'outline'}
                                tone={showCustomTime ? undefined : 'neutral'}
                                onClick={() => setShowCustomTime(true)}
                                className="px-3 py-1 text-xs font-medium cursor-pointer"
                            >
                                Custom
                            </DrawablyButton>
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
                                    aria-label="Minutes"
                                />
                                <span className="text-xs text-muted-foreground">min</span>
                            </div>
                        )}
                        <div className="flex justify-end gap-2">
                            <DrawablyButton
                                variant="outline"
                                tone="neutral"
                                onClick={() => setCompletingBlock(null)}
                                className="text-xs px-3 py-1 cursor-pointer"
                            >
                                Cancel
                            </DrawablyButton>
                            <DrawablyButton
                                variant="solid"
                                onClick={confirmComplete}
                                className="text-xs px-3 py-1 cursor-pointer"
                            >
                                Done
                            </DrawablyButton>
                        </div>
                    </div>
                </div>
            )}

            {/* Skip Picker */}
            {skippingBlock && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/50" onClick={() => setSkippingBlock(null)}>
                    <div className="bg-card border border-border rounded-xl p-4 w-full max-w-sm shadow-modal" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-sm font-medium text-foreground mb-3">Why are you skipping?</h3>
                        {(() => {
                            const block = plan?.days?.find(b => b.id === skippingBlock)
                            return block ? (
                                <p className="text-xs text-muted-foreground mb-3">{block.goal?.name || 'Task'}</p>
                            ) : null
                        })()}
                        <div className="flex flex-wrap gap-2 mb-3">
                            {[
                                { value: 'too_hard', label: 'Too hard' },
                                { value: 'tired', label: 'Tired' },
                                { value: 'busy', label: 'Got busy' },
                                { value: 'guests', label: 'Unexpected guests' },
                                { value: 'unwell', label: 'Feeling unwell' },
                                { value: 'goal_completed', label: 'Goal completed' },
                                { value: 'other', label: 'Other' },
                            ].map(reason => (
                                <DrawablyButton
                                    key={reason.value}
                                    variant="outline"
                                    tone="neutral"
                                    onClick={() => {
                                        if (reason.value === 'other') {
                                            setCustomSkipReason('')
                                        } else {
                                            handleSkipBlock(skippingBlock, reason.value)
                                        }
                                    }}
                                    className="px-3 py-1 text-xs font-medium cursor-pointer"
                                >
                                    {reason.label}
                                </DrawablyButton>
                            ))}
                        </div>
                        {customSkipReason !== null && (
                            <div>
                                <input
                                    type="text"
                                    value={customSkipReason}
                                    onChange={(e) => setCustomSkipReason(e.target.value)}
                                    placeholder="What's the reason?"
                                    className="w-full h-9 px-3 rounded-lg bg-muted border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                                    autoFocus
                                    aria-label="Reschedule reason"
                                />
                                <div className="flex justify-end gap-2 mt-2">
                                    <DrawablyButton
                                        variant="outline"
                                        tone="neutral"
                                        onClick={() => { setSkippingBlock(null); setCustomSkipReason(null) }}
                                        className="text-xs px-3 py-1 cursor-pointer"
                                    >
                                        Cancel
                                    </DrawablyButton>
                                    <DrawablyButton
                                        variant="solid"
                                        onClick={() => { handleSkipBlock(skippingBlock, `other: ${customSkipReason || 'Unspecified'}`); setCustomSkipReason(null) }}
                                        disabled={!customSkipReason.trim()}
                                        className="text-xs px-3 py-1 cursor-pointer"
                                    >
                                        Skip
                                    </DrawablyButton>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Planning Wizard Overlay */}
            {showWizard && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/50 backdrop-blur-sm animate-fade-in"
                    onClick={() => setShowWizard(false)}
                >
                    <div
                        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto"
                        onClick={e => e.stopPropagation()}
                    >
                        <PlanningWizard
                            onGenerate={generatePlan}
                            onCancel={() => setShowWizard(false)}
                            isGenerating={isGenerating}
                        />
                    </div>
                </div>
            )}
        </div>
    )
}
