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

export default function ProgressInsights({ userId = 'default-user' }: ProgressInsightsProps) {
    const [insights, setInsights] = useState<GoalInsight[]>([])
    const [loading, setLoading] = useState(true)
    const [period, setPeriod] = useState<'week' | 'month'>('month')

    const fetchInsights = useCallback(async () => {
        setLoading(true)
        try {
            const response = await fetch(`/api/goals?userId=${userId}`)
            const data = await response.json()

            if (data.success && data.data) {
                // Calculate insights from goals
                const goalInsights: GoalInsight[] = data.data.map((goal: {
                    id: string
                    name: string
                    type: string
                    currentStreak: number
                    longestStreak: number
                    progressValue: number
                    estimatedMinutes: number
                }) => {
                    // Simulate insights calculation (in production, this would come from the API)
                    const daysWorked = Math.floor(Math.random() * 20) + 5
                    const avgMinutes = goal.estimatedMinutes || 60

                    return {
                        goalId: goal.id,
                        goalName: goal.name,
                        goalType: goal.type,
                        daysWorked,
                        totalMinutes: daysWorked * avgMinutes,
                        currentStreak: goal.currentStreak,
                        longestStreak: goal.longestStreak,
                        avgMinutesPerSession: avgMinutes,
                        trend: goal.currentStreak > 3 ? 'up' : goal.currentStreak === 0 ? 'down' : 'stable',
                    }
                })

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

    const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
        switch (trend) {
            case 'up': return '📈'
            case 'down': return '📉'
            default: return '➡️'
        }
    }

    const getTrendColor = (trend: 'up' | 'down' | 'stable') => {
        switch (trend) {
            case 'up': return 'text-emerald-500'
            case 'down': return 'text-red-500'
            default: return 'text-muted-foreground'
        }
    }

    const formatTime = (minutes: number) => {
        const hours = Math.floor(minutes / 60)
        const mins = minutes % 60
        if (hours === 0) return `${mins}m`
        if (mins === 0) return `${hours}h`
        return `${hours}h ${mins}m`
    }

    return (
        <div className="bg-gradient-to-br from-secondary/30 to-background rounded-2xl p-6 border border-border">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                    📊 Progress Insights
                </h2>
                <div className="flex gap-1">
                    <button
                        onClick={() => setPeriod('week')}
                        className={`px-3 py-1 rounded-lg text-xs transition-colors
                            ${period === 'week'
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-secondary text-foreground hover:bg-secondary/80'
                            }`}
                    >
                        Week
                    </button>
                    <button
                        onClick={() => setPeriod('month')}
                        className={`px-3 py-1 rounded-lg text-xs transition-colors
                            ${period === 'month'
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-secondary text-foreground hover:bg-secondary/80'
                            }`}
                    >
                        Month
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="text-center py-8 text-muted-foreground">
                    Loading insights...
                </div>
            ) : insights.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                    <p>No data available yet</p>
                    <p className="text-sm mt-1">Complete some blocks to see your progress!</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {insights.slice(0, 5).map(insight => (
                        <div
                            key={insight.goalId}
                            className="bg-background/50 rounded-xl p-4 border border-border/50"
                        >
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                    <span className={`text-sm ${getTrendColor(insight.trend)}`}>
                                        {getTrendIcon(insight.trend)}
                                    </span>
                                    <span className="font-medium text-foreground text-sm truncate max-w-[180px]">
                                        {insight.goalName}
                                    </span>
                                </div>
                                <span className={`text-xs px-2 py-0.5 rounded-full 
                                    ${insight.goalType === 'CORE'
                                        ? 'bg-primary/20 text-primary'
                                        : 'bg-secondary text-muted-foreground'
                                    }`}
                                >
                                    {insight.goalType}
                                </span>
                            </div>

                            <div className="grid grid-cols-3 gap-4 text-center">
                                <div>
                                    <p className="text-lg font-bold text-foreground">{insight.daysWorked}</p>
                                    <p className="text-xs text-muted-foreground">days</p>
                                </div>
                                <div>
                                    <p className="text-lg font-bold text-foreground">{formatTime(insight.totalMinutes)}</p>
                                    <p className="text-xs text-muted-foreground">total</p>
                                </div>
                                <div>
                                    <p className="text-lg font-bold text-primary">{insight.currentStreak}🔥</p>
                                    <p className="text-xs text-muted-foreground">streak</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
