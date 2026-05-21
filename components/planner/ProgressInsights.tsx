'use client'

import { useState, useEffect, useCallback } from 'react'

interface GoalInsight {
    goalId: string
    goalName: string
    goalType: string
    daysWorked: number
    totalMinutes: number
    currentStreak: number
    longestStreak: number
    avgMinutesPerSession: number
    trend: 'up' | 'down' | 'stable'
}

interface ProgressInsightsProps {
    userId?: string
}

export default function ProgressInsights({ userId }: ProgressInsightsProps) {
    const [insights, setInsights] = useState<GoalInsight[]>([])
    const [loading, setLoading] = useState(true)
    const [period, setPeriod] = useState<'week' | 'month'>('month')

    const fetchInsights = useCallback(async () => {
        setLoading(true)
        try {
            const response = await fetch(`/api/goals?userId=${userId}`)
            const data = await response.json()

            if (data.success && data.data) {
                const goalInsights: GoalInsight[] = data.data.map((goal: {
                    id: string
                    name: string
                    type: string
                    currentStreak: number
                    longestStreak: number
                    progressValue: number
                    estimatedMinutes: number
                }) => ({
                    goalId: goal.id,
                    goalName: goal.name,
                    goalType: goal.type,
                    daysWorked: 0,
                    totalMinutes: 0,
                    currentStreak: goal.currentStreak,
                    longestStreak: goal.longestStreak,
                    avgMinutesPerSession: goal.estimatedMinutes || 60,
                    trend: goal.currentStreak > 3 ? 'up' : goal.currentStreak === 0 ? 'down' : 'stable',
                }))

                setInsights(goalInsights)
            }
        } catch (error) {
            console.error('Error fetching insights:', error)
        } finally {
            setLoading(false)
        }
    }, [userId])

    useEffect(() => {
        fetchInsights()
    }, [fetchInsights])

    const formatTime = (minutes: number) => {
        const hours = Math.floor(minutes / 60)
        const mins = minutes % 60
        if (hours === 0) return `${mins}m`
        if (mins === 0) return `${hours}h`
        return `${hours}h ${mins}m`
    }

    const TrendArrow = ({ trend }: { trend: 'up' | 'down' | 'stable' }) => {
        const color = trend === 'up' ? 'text-emerald-500' : trend === 'down' ? 'text-red-500' : 'text-muted-foreground'
        return (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className={color}>
                {trend === 'up' && <path d="M3 11L8 5L13 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>}
                {trend === 'down' && <path d="M3 5L8 11L13 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>}
                {trend === 'stable' && <path d="M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>}
            </svg>
        )
    }

    return (
        <div>
            {/* Period Toggle */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex gap-1 bg-secondary/50 rounded-md p-0.5">
                    {(['week', 'month'] as const).map(p => (
                        <button
                            key={p}
                            onClick={() => setPeriod(p)}
                            className={`px-3 py-1 rounded text-xs font-medium transition-colors capitalize
                                ${period === p
                                    ? 'bg-primary text-primary-foreground'
                                    : 'text-muted-foreground hover:text-foreground'
                                }`}
                        >
                            {p}
                        </button>
                    ))}
                </div>
            </div>

            {loading ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                    Loading insights...
                </div>
            ) : insights.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                    Complete some blocks to see your progress.
                </div>
            ) : (
                <div className="space-y-2">
                    {insights.slice(0, 5).map(insight => (
                        <div
                            key={insight.goalId}
                            className="flex items-center justify-between py-2.5 border-b border-border/30 last:border-0"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <TrendArrow trend={insight.trend} />
                                <div className="min-w-0">
                                    <p className="text-sm text-foreground truncate">
                                        {insight.goalName}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {insight.currentStreak} day{insight.currentStreak !== 1 ? 's' : ''}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4 flex-shrink-0">
                                <span className="font-mono text-xs text-muted-foreground tabular-mono">
                                    {formatTime(insight.totalMinutes)}
                                </span>
                                <span className={`text-xs px-2 py-0.5 rounded-sm
                                    ${insight.goalType === 'CORE'
                                        ? 'bg-primary/10 text-primary'
                                        : 'bg-muted/50 text-muted-foreground'
                                    }`}
                                >
                                    {insight.goalType}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
