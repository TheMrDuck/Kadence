'use client'

import { useState, useEffect } from 'react'
import { TrendingDown, TrendingUp, Minus, Clock, SkipForward, Target, Flame } from 'lucide-react'

interface VelocityData {
    goalId: string
    goalName: string
    totalPlanned: number
    totalActual: number
    velocityRatio: number
    sessionsCount: number
    skipCount: number
    skipReasons: Record<string, number>
    trend: 'faster' | 'slower' | 'consistent'
    suggestedAdjustment: number
}

interface GoalInsight {
    id: string
    name: string
    type: string
    currentStreak: number
    longestStreak: number
}

interface WeeklySummary {
    totalPlanned: number
    totalActual: number
    completedBlocks: number
    skippedBlocks: number
    totalBlocks: number
    goalBreakdown: {
        goalId: string
        goalName: string
        planned: number
        actual: number
        completed: number
        skipped: number
    }[]
}

export default function VelocityInsights() {
    const [velocity, setVelocity] = useState<VelocityData[]>([])
    const [weeklySummary, setWeeklySummary] = useState<WeeklySummary | null>(null)
    const [goalInsights, setGoalInsights] = useState<GoalInsight[]>([])
    const [loading, setLoading] = useState(true)
    const [period, setPeriod] = useState<'week' | 'month'>('week')

    useEffect(() => {
        Promise.all([
            fetch(`/api/velocity?period=${period}`).then(res => res.json()),
            fetch('/api/goals?status=ACTIVE').then(res => res.json()),
        ]).then(([velocityData, goalsData]) => {
            if (velocityData.success) {
                setVelocity(velocityData.data.velocity)
                setWeeklySummary(velocityData.data.weeklySummary)
            }
            if (goalsData.success && goalsData.data) {
                setGoalInsights(goalsData.data.map((g: GoalInsight) => ({
                    id: g.id,
                    name: g.name,
                    type: g.type,
                    currentStreak: g.currentStreak,
                    longestStreak: g.longestStreak,
                })))
            }
        }).finally(() => setLoading(false))
    }, [period])

    if (loading) {
        return (
            <div className="section-card p-4 animate-pulse">
                <div className="h-4 bg-muted rounded w-1/3 mb-3"></div>
                <div className="space-y-2">
                    <div className="h-3 bg-muted rounded w-full"></div>
                    <div className="h-3 bg-muted rounded w-2/3"></div>
                </div>
            </div>
        )
    }

    if (velocity.length === 0 && !weeklySummary && goalInsights.length === 0) {
        return null
    }

    const formatMinutes = (mins: number) => {
        if (mins < 60) return `${mins}m`
        const h = Math.floor(mins / 60)
        const m = mins % 60
        return m > 0 ? `${h}h ${m}m` : `${h}h`
    }

    const getTrendIcon = (trend: string) => {
        switch (trend) {
            case 'faster': return <TrendingDown size={14} className="text-emerald-500" />
            case 'slower': return <TrendingUp size={14} className="text-amber-500" />
            default: return <Minus size={14} className="text-muted-foreground" />
        }
    }

    const getTrendLabel = (ratio: number) => {
        if (ratio < 0.8) return 'Faster than planned'
        if (ratio > 1.2) return 'Slower than planned'
        return 'On track'
    }

    return (
        <div className="space-y-4">
            {/* Weekly Summary */}
            {weeklySummary && (
                <div className="section-card p-4">
                    <div className="flex items-center gap-2 mb-3">
                        <h3 className="text-sm font-medium text-foreground">This Week</h3>
                        <div className="relative group">
                            <button className="text-muted-foreground hover:text-foreground transition-colors" aria-label="What is this?">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </button>
                            <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-48 p-2 bg-popover text-popover-foreground text-xs rounded-lg shadow-lg border border-border opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 pointer-events-none">
                                <p className="font-medium mb-1">Weekly Summary</p>
                                <p className="text-muted-foreground">Your productivity stats for the current week. Completed blocks, skipped blocks, and time spent vs planned.</p>
                            </div>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="text-center">
                            <div className="text-lg font-bold text-foreground">{weeklySummary.completedBlocks}</div>
                            <div className="text-xs text-muted-foreground">Completed</div>
                        </div>
                        <div className="text-center">
                            <div className="text-lg font-bold text-foreground">{weeklySummary.skippedBlocks}</div>
                            <div className="text-xs text-muted-foreground">Skipped</div>
                        </div>
                        <div className="text-center">
                            <div className="text-lg font-bold text-foreground">{formatMinutes(weeklySummary.totalActual)}</div>
                            <div className="text-xs text-muted-foreground">Actual</div>
                        </div>
                        <div className="text-center">
                            <div className="text-lg font-bold text-foreground">{formatMinutes(weeklySummary.totalPlanned)}</div>
                            <div className="text-xs text-muted-foreground">Planned</div>
                        </div>
                    </div>

                    {/* Goal Breakdown */}
                    {weeklySummary.goalBreakdown.length > 0 && (
                        <div className="mt-4 space-y-2">
                            {weeklySummary.goalBreakdown.map(goal => (
                                <div key={goal.goalId} className="flex items-center justify-between text-xs">
                                    <span className="text-foreground truncate flex-1">{goal.goalName}</span>
                                    <div className="flex items-center gap-3 text-muted-foreground">
                                        <span>{goal.completed}/{goal.completed + goal.skipped} done</span>
                                        <span className="tabular-mono">{formatMinutes(goal.actual)}/{formatMinutes(goal.planned)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Goal Streaks + Velocity Combined */}
            <div className="section-card p-4">
                <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-medium text-foreground">Goals</h3>
                    <div className="flex gap-1 bg-secondary/50 rounded-md p-0.5">
                        {(['week', 'month'] as const).map(p => (
                            <button
                                key={p}
                                onClick={() => setPeriod(p)}
                                className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors capitalize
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

                <div className="space-y-2">
                    {/* Merge velocity data with streak data */}
                    {goalInsights.map(goal => {
                        const v = velocity.find(vel => vel.goalId === goal.id)
                        return (
                            <div key={goal.id} className="p-2.5 rounded-lg bg-muted/30 border border-border/50">
                                <div className="flex items-center justify-between mb-1">
                                    <div className="flex items-center gap-2 min-w-0">
                                        {v ? getTrendIcon(v.trend) : <Flame size={14} className="text-muted-foreground" />}
                                        <span className="text-sm font-medium text-foreground truncate">{goal.name}</span>
                                    </div>
                                    <div className="flex items-center gap-2 flex-shrink-0">
                                        {goal.currentStreak > 0 && (
                                            <span className="flex items-center gap-0.5 text-xs text-amber-500">
                                                <Flame size={10} />
                                                {goal.currentStreak}
                                            </span>
                                        )}
                                        <span className={`text-[10px] px-1.5 py-0.5 rounded-sm font-medium ${
                                            goal.type === 'CORE'
                                                ? 'bg-primary/10 text-primary'
                                                : 'bg-muted/50 text-muted-foreground'
                                        }`}>
                                            {goal.type}
                                        </span>
                                    </div>
                                </div>

                                {/* Velocity bar */}
                                {v && (
                                    <>
                                        <div className="h-1.5 bg-muted rounded-full overflow-hidden mb-1">
                                            <div
                                                className={`h-full rounded-full transition-all ${
                                                    v.velocityRatio < 0.8 ? 'bg-emerald-400' :
                                                    v.velocityRatio > 1.2 ? 'bg-amber-400' : 'bg-amber-300'
                                                }`}
                                                style={{ width: `${Math.min(100, v.velocityRatio * 100)}%` }}
                                            />
                                        </div>
                                        <div className="flex items-center justify-between text-[10px]">
                                            <span className="text-muted-foreground">{getTrendLabel(v.velocityRatio)}</span>
                                            <span className="tabular-mono text-muted-foreground">
                                                {formatMinutes(v.totalActual)} / {formatMinutes(v.totalPlanned)}
                                            </span>
                                        </div>

                                        {/* Skip info */}
                                        {v.skipCount > 0 && (
                                            <div className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
                                                <SkipForward size={10} />
                                                <span>Skipped {v.skipCount}x</span>
                                            </div>
                                        )}

                                        {/* Suggested adjustment */}
                                        {v.suggestedAdjustment !== 0 && (
                                            <div className="mt-1">
                                                <span className={`text-[10px] inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full ${
                                                    v.suggestedAdjustment < 0
                                                        ? 'bg-emerald-500/10 text-emerald-500'
                                                        : 'bg-amber-500/10 text-amber-500'
                                                }`}>
                                                    <Target size={8} />
                                                    {v.suggestedAdjustment > 0 ? '+' : ''}{v.suggestedAdjustment}% time
                                                </span>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}
