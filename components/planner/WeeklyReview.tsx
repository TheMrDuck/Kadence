'use client'

import { useState, useEffect, useCallback } from 'react'
import { FileText, BarChart, Target, Clock, MessageSquare } from 'lucide-react'
import { toast } from 'sonner'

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
}

export default function WeeklyReview({ weeklyPlanId }: WeeklyReviewProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [stats, setStats] = useState<WeeklyStats | null>(null)
    const [loading, setLoading] = useState(false)
    const [reflection, setReflection] = useState({
        wentWell: '',
        couldImprove: '',
        nextWeekFocus: '',
    })

    const fetchStats = useCallback(async () => {
        if (!weeklyPlanId) return
        setLoading(true)
        try {
            const response = await fetch(`/api/weekly-plan`)
            const data = await response.json()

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
    }, [weeklyPlanId])

    useEffect(() => {
        if (isOpen && weeklyPlanId) {
            fetchStats()
            // Load existing reflection from DB
            fetch(`/api/weekly-reflections?week=${weeklyPlanId}`)
                .then(res => res.json())
                .then(data => {
                    if (data.success && data.data) {
                        setReflection({
                            wentWell: data.data.wentWell || '',
                            couldImprove: data.data.improve || '',
                            nextWeekFocus: data.data.focusNext || '',
                        })
                    }
                })
                .catch(() => {})
        }
    }, [isOpen, weeklyPlanId, fetchStats])

    const handleSaveReflection = async () => {
        if (!weeklyPlanId) return
        try {
            const response = await fetch('/api/weekly-reflections', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    weekStart: weeklyPlanId,
                    wentWell: reflection.wentWell,
                    improve: reflection.couldImprove,
                    focusNext: reflection.nextWeekFocus,
                }),
            })
            if (response.ok) {
                toast.success('Reflection saved!')
                setIsOpen(false)
            } else {
                toast.error('Failed to save reflection')
            }
        } catch (error) {
            console.error('Error saving reflection:', error)
            toast.error('Failed to save reflection')
        }
    }

    if (!weeklyPlanId) return null

    const completionRate = stats ? Math.round((stats.completedBlocks / stats.totalBlocks) * 100) : 0

    return (
        <>
            {/* Review Button */}
            <button
                onClick={() => setIsOpen(true)}
                className="bg-secondary/50 text-foreground px-4 py-2 rounded-lg 
                    hover:bg-secondary transition-colors font-medium text-sm flex items-center gap-2"
            >
                <span className="flex items-center gap-2"><FileText size={16} /> Weekly Review</span>
            </button>

            {/* Modal */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-scrim/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    onClick={() => setIsOpen(false)}
                >
                    <div
                        className="bg-background border border-border rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-modal"
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                                <span className="flex items-center gap-2"><BarChart size={20} /> Weekly Review</span>
                            </h2>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="text-muted-foreground hover:text-foreground text-xl"
                            >
                                ✕
                            </button>
                        </div>

                        {loading ? (
                            <div className="text-center py-8">
                                <p className="text-muted-foreground">Loading stats...</p>
                            </div>
                        ) : stats ? (
                            <div className="space-y-6">
                                {/* Overall Stats */}
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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

                                {/* Reflection Prompts */}
                                <div className="border-t border-border pt-6">
                                    <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                                         <span className="flex items-center gap-2"><MessageSquare size={16} /> Reflect</span>
                                    </h3>
                                    <div className="space-y-4">
                                        <div>
                                            <label className="text-sm text-muted-foreground block mb-1">
                                                What went well this week?
                                            </label>
                                            <textarea
                                                value={reflection.wentWell}
                                                onChange={e => setReflection(prev => ({ ...prev, wentWell: e.target.value }))}
                                                className="w-full bg-secondary/50 border border-border rounded-lg p-3 text-foreground text-sm resize-none"
                                                rows={2}
                                                placeholder="Celebrate your wins..."
                                            />
                                        </div>
                                        <div>
                                            <label className="text-sm text-muted-foreground block mb-1">
                                                What could be improved?
                                            </label>
                                            <textarea
                                                value={reflection.couldImprove}
                                                onChange={e => setReflection(prev => ({ ...prev, couldImprove: e.target.value }))}
                                                className="w-full bg-secondary/50 border border-border rounded-lg p-3 text-foreground text-sm resize-none"
                                                rows={2}
                                                placeholder="No judgment, just observation..."
                                            />
                                        </div>
                                        <div>
                                            <label className="text-sm text-muted-foreground block mb-1">
                                                Focus for next week?
                                            </label>
                                            <textarea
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
                                    <button
                                        onClick={() => setIsOpen(false)}
                                        className="px-4 py-2 text-muted-foreground hover:text-foreground transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleSaveReflection}
                                        className="bg-primary text-primary-foreground px-4 py-2 rounded-lg 
                                            hover:bg-primary/90 transition-colors font-medium"
                                    >
                                        Save Reflection
                                    </button>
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
        </>
    )
}
