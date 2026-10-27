'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { FileText, BarChart, Target, Clock, MessageSquare, X } from 'lucide-react'
import { toast } from 'sonner'
import { DrawablyButton } from 'drawably/react'

interface WeeklyStats {
    totalBlocks: number
    completedBlocks: number
    totalMinutes: number
    completedMinutes: number
    goalBreakdown: {
        goalName: string
        completed: number
        planned: number
        minutes: number
    }[]
    missedBlocks: {
        goalName: string
        dayOfWeek: string
        plannedMinutes: number
    }[]
}

interface WeeklyReviewProps {
    weeklyPlanId?: string
    /** Calendar date of the week (YYYY-MM-DD) — reflection API contract */
    weekStart: string
}

// Phase 6: pure UTC calendar math — no local-timezone day drift.
// weekStart is a YYYY-MM-DD calendar date; the window ends 6 days later.
function parseWeekBounds(value: string): { start: string; end: string } | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
    const [year, month, day] = value.split('-').map(Number)
    const start = new Date(Date.UTC(year, month - 1, day))
    if (
        start.getUTCFullYear() !== year ||
        start.getUTCMonth() !== month - 1 ||
        start.getUTCDate() !== day
    ) {
        return null
    }
    const end = new Date(Date.UTC(year, month - 1, day + 6))
    return { start: value, end: end.toISOString().slice(0, 10) }
}

interface WeekTotals {
    focusMinutes: number
    tasksDone: number
}

export default function WeeklyReview({ weeklyPlanId, weekStart }: WeeklyReviewProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [stats, setStats] = useState<WeeklyStats | null>(null)
    const [weekTotals, setWeekTotals] = useState<WeekTotals | null>(null)
    const [loading, setLoading] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [reflection, setReflection] = useState({
        wentWell: '',
        couldImprove: '',
        nextWeekFocus: '',
    })
    const modalRef = useRef<HTMLDivElement>(null)

    // Load existing reflection on mount
    useEffect(() => {
        if (!weekStart) return
        fetch(`/api/weekly-reflections?week=${weekStart}`)
            .then(res => res.json())
            .then(data => {
                if (data.success && data.data) {
                    setReflection({
                        wentWell: data.data?.wentWell || '',
                        couldImprove: data.data?.improve || '',
                        nextWeekFocus: data.data?.focusNext || '',
                    })
                }
            })
            .catch(() => {})
    }, [weekStart])

    const fetchStats = useCallback(async () => {
        if (!weekStart) return
        setLoading(true)
        try {
            // Phase 6: server-side calendar window (from/to) — no client-side
            // over-fetch, no limit=500 ceiling, no local-timezone skew.
            const weekBounds = parseWeekBounds(weekStart)

            const [response, sessionsRes, todosRes] = await Promise.all([
                fetch(`/api/weekly-plan`),
                fetch(weekBounds
                    ? `/api/focus-sessions?from=${weekBounds.start}&to=${weekBounds.end}`
                    : '/api/focus-sessions'),
                fetch(weekBounds
                    ? `/api/todos?filter=completed&from=${weekBounds.start}&to=${weekBounds.end}`
                    : '/api/todos?filter=completed'),
            ])
            const data = await response.json()

            if (weekBounds) {
                const [sessionsJson, todosJson] = await Promise.all([
                    sessionsRes.json(),
                    todosRes.json(),
                ])

                // Weekly totals come directly from the server-bounded window.
                const focusMinutes = (
                    sessionsJson?.success && Array.isArray(sessionsJson.data)
                        ? sessionsJson.data
                        : []
                )
                    .filter((s: { completed?: boolean }) => s.completed !== false)
                    .reduce(
                        (sum: number, s: { durationMinutes?: number }) =>
                            sum + (s.durationMinutes || 0),
                        0
                    )

                const tasksDone = (
                    todosJson?.success && Array.isArray(todosJson.data)
                        ? todosJson.data
                        : []
                ).length

                setWeekTotals({ focusMinutes, tasksDone })
            }

            if (data.success && data.data?.days) {
                const blocks = data.data.days

                // Calculate stats
                const completed = blocks.filter((b: { isCompleted: boolean }) => b.isCompleted)
                const missed = blocks.filter((b: { isCompleted: boolean; isSkipped?: boolean }) => !b.isCompleted && !b.isSkipped)

                // Group by goal
                const goalMap = new Map<string, { completed: number; planned: number; minutes: number }>()
                blocks.forEach((block: { goal?: { name: string }; isCompleted: boolean; plannedMinutes: number }) => {
                    const goalName = block.goal?.name || 'Unknown'
                    const existing = goalMap.get(goalName) || { completed: 0, planned: 0, minutes: 0 }
                    goalMap.set(goalName, {
                        completed: existing.completed + (block.isCompleted ? 1 : 0),
                        planned: existing.planned + 1,
                        minutes: existing.minutes + (block.isCompleted ? block.plannedMinutes : 0),
                    })
                })

                const skipped = blocks.filter((b: { isSkipped?: boolean }) => b.isSkipped)

                setStats({
                    totalBlocks: blocks.length - skipped.length,
                    completedBlocks: completed.length,
                    totalMinutes: blocks.filter((b: { isSkipped?: boolean }) => !b.isSkipped).reduce((sum: number, b: { plannedMinutes: number }) => sum + b.plannedMinutes, 0),
                    completedMinutes: completed.reduce((sum: number, b: { plannedMinutes: number }) => sum + b.plannedMinutes, 0),
                    goalBreakdown: Array.from(goalMap.entries()).map(([goalName, data]) => ({
                        goalName,
                        ...data,
                    })),
                    missedBlocks: missed.slice(0, 5).map((b: { goal?: { name: string }; dayOfWeek: string; plannedMinutes: number }) => ({
                        goalName: b.goal?.name || 'Unknown',
                        dayOfWeek: b.dayOfWeek,
                        plannedMinutes: b.plannedMinutes,
                    })),
                })
            }
        } catch (error) {
            console.error('Error fetching stats:', error)
        } finally {
            setLoading(false)
        }
    }, [weekStart])

    useEffect(() => {
        if (isOpen && weekStart) {
            fetchStats()
        }
    }, [isOpen, weekStart, fetchStats])

    useEffect(() => {
        const modal = modalRef.current
        if (!modal) return
        const focusable = modal.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
        focusable?.focus()
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') { setIsOpen(false); return }
            if (e.key === 'Tab') {
                const focusables = modal.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
                const first = focusables[0], last = focusables[focusables.length - 1]
                if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
                else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
            }
        }
        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [isOpen])

    const handleSaveReflection = async () => {
        if (!weekStart) return
        setIsSaving(true)
        try {
            const response = await fetch('/api/weekly-reflections', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    weekStart,
                    wentWell: reflection.wentWell,
                    improve: reflection.couldImprove,
                    focusNext: reflection.nextWeekFocus,
                }),
            })
            if (response.ok) {
                toast.success('Reflection saved')
                if (isOpen) setIsOpen(false)
            } else {
                const errorData = await response.json().catch(() => null)
                toast.error(errorData?.error || 'Failed to save reflection')
            }
        } catch (error) {
            console.error('Error saving reflection:', error)
            toast.error('Failed to save reflection')
        } finally {
            setIsSaving(false)
        }
    }

    if (!weekStart) return null

    const completionRate = stats ? Math.round((stats.completedBlocks / stats.totalBlocks) * 100) : 0
    const focusHours = weekTotals ? (weekTotals.focusMinutes / 60).toFixed(1) : '0.0'

    return (
        <div className="space-y-4">
            {/* Inline Reflection Prompts on Right Page */}
            <div className="space-y-3 font-body">
                <div>
                    <label htmlFor="went-well-inline" className="text-xs font-medium text-foreground/85 block mb-1">
                        What went well this week?
                    </label>
                    <textarea
                        id="went-well-inline"
                        value={reflection.wentWell}
                        onChange={e => setReflection(prev => ({ ...prev, wentWell: e.target.value }))}
                        className="w-full bg-background/70 border border-border/70 rounded-lg p-2.5 text-foreground text-xs leading-relaxed resize-none focus:outline-none focus:ring-1 focus:ring-primary/50"
                        rows={2}
                        placeholder="Celebrate your wins, habits kept, or milestones reached..."
                    />
                </div>
                <div>
                    <label htmlFor="could-improve-inline" className="text-xs font-medium text-foreground/85 block mb-1">
                        What could be improved?
                    </label>
                    <textarea
                        id="could-improve-inline"
                        value={reflection.couldImprove}
                        onChange={e => setReflection(prev => ({ ...prev, couldImprove: e.target.value }))}
                        className="w-full bg-background/70 border border-border/70 rounded-lg p-2.5 text-foreground text-xs leading-relaxed resize-none focus:outline-none focus:ring-1 focus:ring-primary/50"
                        rows={2}
                        placeholder="Observations, distractions to avoid, or adjustments needed..."
                    />
                </div>
                <div>
                    <label htmlFor="next-week-focus-inline" className="text-xs font-medium text-foreground/85 block mb-1">
                        Focus for next week?
                    </label>
                    <textarea
                        id="next-week-focus-inline"
                        value={reflection.nextWeekFocus}
                        onChange={e => setReflection(prev => ({ ...prev, nextWeekFocus: e.target.value }))}
                        className="w-full bg-background/70 border border-border/70 rounded-lg p-2.5 text-foreground text-xs leading-relaxed resize-none focus:outline-none focus:ring-1 focus:ring-primary/50"
                        rows={2}
                        placeholder="The single most important objective to prioritize next week..."
                    />
                </div>

                <div className="flex items-center justify-between pt-1">
                    <DrawablyButton
                        onClick={() => setIsOpen(true)}
                        variant="outline"
                        tone="neutral"
                        className="text-xs px-2.5 py-1 cursor-pointer"
                        title="View comprehensive weekly stats, goal breakdown, and missed sessions"
                    >
                        <span className="flex items-center gap-1.5"><BarChart size={13} /> Full Stats & Breakdown</span>
                    </DrawablyButton>

                    <DrawablyButton
                        onClick={handleSaveReflection}
                        variant="solid"
                        disabled={isSaving}
                        className="text-xs px-3.5 py-1 font-medium cursor-pointer"
                    >
                        {isSaving ? 'Saving...' : 'Save Reflection'}
                    </DrawablyButton>
                </div>
            </div>

            {/* Modal */}
            {isOpen && (
                <div
                    ref={modalRef}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Weekly review"
                    className="fixed inset-0 bg-scrim/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
                    onClick={() => setIsOpen(false)}
                >
                    <div
                        className="bg-background border border-border rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-modal animate-scale-in"
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                                <span className="flex items-center gap-2"><BarChart size={20} /> Weekly Review</span>
                            </h2>
                            <DrawablyButton
                                onClick={() => setIsOpen(false)}
                                variant="outline" tone="neutral"
                                aria-label="Close"
                            >
                                <X size={18} />
                            </DrawablyButton>
                        </div>

                        {loading ? (
                            <div className="text-center py-8">
                                <p className="text-muted-foreground">Loading stats...</p>
                            </div>
                        ) : stats ? (
                            <div className="space-y-6">
                                {/* Overall Stats */}
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                    <div className="bg-secondary/30 rounded-xl p-4 text-center">
                                        <p className="text-3xl font-bold text-primary">{completionRate}%</p>
                                        <p className="text-muted-foreground text-sm">Completion</p>
                                    </div>
                                    <div className="bg-secondary/30 rounded-xl p-4 text-center">
                                        <p className="text-3xl font-bold text-verdigris">{stats.completedBlocks}</p>
                                        <p className="text-muted-foreground text-sm">Blocks Done</p>
                                    </div>
                                    <div className="bg-secondary/30 rounded-xl p-4 text-center">
                                        <p className="text-3xl font-bold text-foreground">
                                            {Math.round(stats.completedMinutes / 60)}h
                                        </p>
                                        <p className="text-muted-foreground text-sm">Time Invested</p>
                                    </div>
                                    <div className="bg-secondary/30 rounded-xl p-4 text-center">
                                        <p className="text-3xl font-bold text-ochre">
                                            {stats.totalBlocks - stats.completedBlocks}
                                        </p>
                                        <p className="text-muted-foreground text-sm">Blocks Missed</p>
                                    </div>
                                    <div className="bg-secondary/30 rounded-xl p-4 text-center">
                                        <p className="text-3xl font-bold text-verdigris" data-testid="review-focus-hours">
                                            {focusHours}h
                                        </p>
                                        <p className="text-muted-foreground text-sm">Focus Hours</p>
                                    </div>
                                    <div className="bg-secondary/30 rounded-xl p-4 text-center">
                                        <p className="text-3xl font-bold text-ochre" data-testid="review-tasks-done">
                                            {weekTotals?.tasksDone ?? 0}
                                        </p>
                                        <p className="text-muted-foreground text-sm">Tasks Done</p>
                                    </div>
                                </div>

                                {/* Goal Breakdown */}
                                <div>
                                    <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                                        <span className="flex items-center gap-2"><Target size={16} /> Goal Progress</span>
                                    </h3>
                                    <div className="space-y-2">
                                        {stats.goalBreakdown.map(goal => (
                                            <div key={goal.goalName} className="flex items-center gap-3">
                                                <span className="text-sm text-foreground flex-1 truncate">
                                                    {goal.goalName}
                                                </span>
                                                <span className="text-xs text-muted-foreground">
                                                    {goal.completed}/{goal.planned}
                                                </span>
                                                <div className="w-24 bg-muted-foreground/20 rounded-full h-2">
                                                    <div
                                                        className="bg-primary h-full rounded-full transition-[width]"
                                                        style={{ width: `${(goal.completed / goal.planned) * 100}%` }}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Missed Blocks */}
                                {stats.missedBlocks.length > 0 && (
                                    <div>
                                        <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                                            <span className="flex items-center gap-2"><Clock size={16} /> Missed (Top 5)</span>
                                        </h3>
                                        <div className="space-y-1">
                                            {stats.missedBlocks.map((block, idx) => (
                                                <div key={idx} className="text-sm text-muted-foreground flex gap-2">
                                                    <span className="text-ochre">○</span>
                                                    <span>{block.goalName}</span>
                                                    <span className="text-xs">({block.dayOfWeek}, {block.plannedMinutes}m)</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Reflection Prompts in Modal */}
                                <div className="border-t border-border pt-6">
                                    <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                                         <span className="flex items-center gap-2"><MessageSquare size={16} /> Reflect</span>
                                    </h3>
                                    <div className="space-y-4">
                                        <div>
                                            <label htmlFor="went-well" className="text-sm text-muted-foreground block mb-1">
                                                What went well this week?
                                            </label>
                                            <textarea
                                                id="went-well"
                                                value={reflection.wentWell}
                                                onChange={e => setReflection(prev => ({ ...prev, wentWell: e.target.value }))}
                                                className="w-full bg-secondary/50 border border-border rounded-lg p-3 text-foreground text-sm resize-none"
                                                rows={2}
                                                placeholder="Celebrate your wins..."
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="could-improve" className="text-sm text-muted-foreground block mb-1">
                                                What could be improved?
                                            </label>
                                            <textarea
                                                id="could-improve"
                                                value={reflection.couldImprove}
                                                onChange={e => setReflection(prev => ({ ...prev, couldImprove: e.target.value }))}
                                                className="w-full bg-secondary/50 border border-border rounded-lg p-3 text-foreground text-sm resize-none"
                                                rows={2}
                                                placeholder="No judgment, just observation..."
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="next-week-focus" className="text-sm text-muted-foreground block mb-1">
                                                Focus for next week?
                                            </label>
                                            <textarea
                                                id="next-week-focus"
                                                value={reflection.nextWeekFocus}
                                                onChange={e => setReflection(prev => ({ ...prev, nextWeekFocus: e.target.value }))}
                                                className="w-full bg-secondary/50 border border-border rounded-lg p-3 text-foreground text-sm resize-none"
                                                rows={2}
                                                placeholder="One thing to prioritize..."
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Save Button */}
                                <div className="flex justify-end gap-3">
                                    <DrawablyButton
                                        onClick={() => setIsOpen(false)}
                                        variant="outline" tone="neutral"
                                    >
                                        Cancel
                                    </DrawablyButton>
                                    <DrawablyButton
                                        onClick={handleSaveReflection}
                                        variant="solid"
                                        disabled={isSaving}
                                    >
                                        {isSaving ? 'Saving...' : 'Save Reflection'}
                                    </DrawablyButton>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-8">
                                <p className="text-muted-foreground">No data available for review</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
