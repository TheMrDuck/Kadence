'use client'

import { useState, useEffect, useCallback } from 'react'
import { Clock, ArrowRight, AlertTriangle, Coffee, Shuffle, TrendingDown, TrendingUp, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'

interface RescheduleSuggestion {
    type: 'reduce_time' | 'increase_time' | 'break_down' | 'move_to_lighter_day' | 'add_recovery' | 'convert_to_dynamic'
    goalId: string
    goalName: string
    reason: string
    currentMinutes: number
    suggestedMinutes?: number
    targetDay?: string
    priority: 'high' | 'medium' | 'low'
}

export default function RescheduleSuggestions() {
    const [suggestions, setSuggestions] = useState<RescheduleSuggestion[]>([])
    const [loading, setLoading] = useState(true)
    const [applying, setApplying] = useState<string | null>(null)

    // Load dismissed suggestion keys from localStorage
    const getDismissedKeys = useCallback((): Set<string> => {
        try {
            const stored = localStorage.getItem('dismissed-suggestions')
            if (!stored) return new Set()
            const parsed = JSON.parse(stored)
            // Clear dismissed suggestions if week changed
            if (parsed.weekStart !== currentWeekStart()) {
                localStorage.removeItem('dismissed-suggestions')
                return new Set()
            }
            return new Set(parsed.keys || [])
        } catch {
            return new Set()
        }
    }, [])

    const currentWeekStart = () => {
        const now = new Date()
        const day = now.getDay()
        const diff = now.getDate() - day + (day === 0 ? -6 : 1)
        const monday = new Date(now)
        monday.setDate(diff)
        monday.setHours(0, 0, 0, 0)
        return monday.toISOString().split('T')[0]
    }

    const saveDismissedKey = (key: string) => {
        const dismissed = getDismissedKeys()
        dismissed.add(key)
        localStorage.setItem('dismissed-suggestions', JSON.stringify({
            weekStart: currentWeekStart(),
            keys: [...dismissed],
        }))
    }

    const suggestionKey = (s: RescheduleSuggestion) =>
        `${s.goalId}-${s.type}${s.targetDay ? `-${s.targetDay}` : ''}`

    useEffect(() => {
        fetch('/api/reschedule-suggestions')
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    const dismissed = getDismissedKeys()
                    const filtered = (data.data as RescheduleSuggestion[]).filter(
                        (s: RescheduleSuggestion) => !dismissed.has(suggestionKey(s))
                    )
                    setSuggestions(filtered)
                }
            })
            .finally(() => setLoading(false))
    }, [getDismissedKeys])

    const handleApply = async (suggestion: RescheduleSuggestion) => {
        setApplying(suggestion.goalId)
        try {
            if (suggestion.type === 'break_down') {
                toast.info('Break this goal into smaller subtasks in the Goals page', {
                    description: suggestion.reason,
                })
                setSuggestions(prev => prev.filter(s => s.goalId !== suggestion.goalId || s.type !== suggestion.type))
                return
            }

            if (suggestion.type === 'add_recovery') {
                toast.info('Add a buffer block when creating your next plan', {
                    description: suggestion.reason,
                })
                setSuggestions(prev => prev.filter(s => s.goalId !== suggestion.goalId || s.type !== suggestion.type))
                return
            }

            if (suggestion.type === 'convert_to_dynamic') {
                const res = await fetch('/api/goals', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ goalId: suggestion.goalId, isDynamic: true }),
                })
                const result = await res.json()
                if (result.success) {
                    toast.success(`"${suggestion.goalName}" is now dynamic — the planner will find the best days for it.`)
                    setSuggestions(prev => prev.filter(s => s.goalId !== suggestion.goalId || s.type !== suggestion.type))
                } else {
                    toast.error(result.error || 'Failed to update goal')
                }
                return
            }

            // Fetch current plan blocks to find the block to modify
            const planRes = await fetch('/api/weekly-plan?current=true')
            const planData = await planRes.json()
            if (!planData.success || !planData.data) {
                toast.error('Could not load current plan')
                return
            }

            const blocks = planData.data.days?.flatMap((d: any) => d.blocks || []) || []
            const targetBlock = blocks.find((b: any) => b.goalId === suggestion.goalId && !b.isCompleted && !b.isSkipped)

            if (!targetBlock) {
                toast.error('Block not found or already completed')
                setSuggestions(prev => prev.filter(s => s.goalId !== suggestion.goalId || s.type !== suggestion.type))
                return
            }

            if (suggestion.type === 'reduce_time' || suggestion.type === 'increase_time') {
                const newMinutes = suggestion.suggestedMinutes || Math.round(suggestion.currentMinutes * 0.75)
                const res = await fetch('/api/blocks', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ blockId: targetBlock.id, plannedMinutes: newMinutes }),
                })
                const result = await res.json()
                if (result.success) {
                    toast.success(`${suggestion.type === 'reduce_time' ? 'Reduced' : 'Increased'} "${suggestion.goalName}" to ${newMinutes}m`)
                    setSuggestions(prev => prev.filter(s => s.goalId !== suggestion.goalId || s.type !== suggestion.type))
                } else {
                    toast.error(result.error || 'Failed to update block')
                }
            } else if (suggestion.type === 'move_to_lighter_day' && suggestion.targetDay) {
                const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
                const targetIdx = DAYS.indexOf(suggestion.targetDay)
                if (targetIdx === -1) {
                    toast.error('Invalid target day')
                    return
                }
                // Calculate the target date from the plan's week start
                const weekStart = new Date(planData.data.weekStart)
                const targetDate = new Date(weekStart)
                targetDate.setUTCDate(targetDate.getUTCDate() + targetIdx)
                const dateString = targetDate.toISOString().split('T')[0]

                const res = await fetch('/api/blocks', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        blockId: targetBlock.id,
                        dateString,
                        dayOfWeek: suggestion.targetDay,
                    }),
                })
                const result = await res.json()
                if (result.success) {
                    toast.success(`Moved "${suggestion.goalName}" to ${suggestion.targetDay}`)
                    setSuggestions(prev => prev.filter(s => s.goalId !== suggestion.goalId || s.type !== suggestion.type))
                } else {
                    toast.error(result.error || 'Failed to move block')
                }
            }
        } catch {
            toast.error('Failed to apply suggestion')
        } finally {
            setApplying(null)
        }
    }

    const handleDismiss = (suggestion: RescheduleSuggestion) => {
        saveDismissedKey(suggestionKey(suggestion))
        setSuggestions(prev => prev.filter(s => s.goalId !== suggestion.goalId || s.type !== suggestion.type))
    }

    if (loading) {
        return (
            <div className="journal-card p-4 animate-pulse">
                <div className="h-4 bg-muted rounded w-1/3 mb-3"></div>
                <div className="space-y-2">
                    <div className="h-3 bg-muted rounded w-full"></div>
                    <div className="h-3 bg-muted rounded w-2/3"></div>
                </div>
            </div>
        )
    }

    if (suggestions.length === 0) {
        return null
    }

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'reduce_time': return <TrendingDown size={16} className="text-verdigris" />
            case 'increase_time': return <TrendingUp size={16} className="text-ochre" />
            case 'break_down': return <AlertTriangle size={16} className="text-destructive" />
            case 'move_to_lighter_day': return <Shuffle size={16} className="text-primary" />
            case 'add_recovery': return <Coffee size={16} className="text-muted-foreground" />
            case 'convert_to_dynamic': return <RefreshCw size={16} className="text-verdigris" />
            default: return <Clock size={16} className="text-muted-foreground" />
        }
    }

    const getTypeLabel = (type: string) => {
        switch (type) {
            case 'reduce_time': return 'Reduce Time'
            case 'increase_time': return 'Increase Time'
            case 'break_down': return 'Break Down'
            case 'move_to_lighter_day': return 'Reschedule'
            case 'add_recovery': return 'Add Recovery'
            case 'convert_to_dynamic': return 'Make Dynamic'
            default: return type
        }
    }

    return (
        <div className="journal-card p-4">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-foreground">Smart Suggestions</h3>
                    <div className="relative group">
                        <button className="text-muted-foreground hover:text-foreground transition-colors" aria-label="What is this?">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </button>
                        <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-56 p-2 bg-popover text-popover-foreground text-xs rounded-lg shadow-lg border border-border opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 pointer-events-none">
                            <p className="font-medium mb-1">Smart Reschedule</p>
                            <p className="text-muted-foreground">AI-powered suggestions to optimize your schedule. Based on your energy patterns, completion history, and current workload.</p>
                        </div>
                    </div>
                </div>
                <span className="text-xs text-muted-foreground">{suggestions.length} suggestions</span>
            </div>

            <div className="space-y-2">
                {suggestions.map((suggestion, index) => (
                    <div
                        key={suggestionKey(suggestion)}
                        className={`p-3 rounded-lg border transition-all ${
                            suggestion.priority === 'high'
                                ? 'bg-destructive/5 border-destructive/20'
                                : suggestion.priority === 'medium'
                                    ? 'bg-ochre/5 border-ochre/20'
                                    : 'bg-muted/30 border-border/50'
                        }`}
                    >
                        <div className="flex items-start gap-3">
                            <div className="mt-0.5">
                                {getTypeIcon(suggestion.type)}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-sm font-medium text-foreground">{suggestion.goalName}</span>
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                                        suggestion.priority === 'high'
                                            ? 'bg-destructive/10 text-destructive'
                                            : suggestion.priority === 'medium'
                                                ? 'bg-ochre/10 text-ochre'
                                                : 'bg-muted text-muted-foreground'
                                    }`}>
                                        {getTypeLabel(suggestion.type)}
                                    </span>
                                </div>
                                <p className="text-xs text-muted-foreground mb-2">{suggestion.reason}</p>

                                {/* Action details */}
                                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                    {suggestion.suggestedMinutes && (
                                        <span className="flex items-center gap-1">
                                            {suggestion.currentMinutes}m → <span className="font-medium text-foreground">{suggestion.suggestedMinutes}m</span>
                                        </span>
                                    )}
                                    {suggestion.targetDay && (
                                        <span className="flex items-center gap-1">
                                            Move to <span className="font-medium text-foreground">{suggestion.targetDay}</span>
                                        </span>
                                    )}
                                </div>

                                {/* Actions */}
                                <div className="flex items-center gap-2 mt-2">
                                    <button
                                        onClick={() => handleApply(suggestion)}
                                        disabled={applying === suggestion.goalId}
                                        className="px-3 py-1 rounded-lg text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
                                    >
                                        {applying === suggestion.goalId ? 'Applying...' : 'Apply'}
                                    </button>
                                    <button
                                        onClick={() => handleDismiss(suggestion)}
                                        className="px-3 py-1 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                                    >
                                        Dismiss
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
