'use client'

import { useState, useEffect } from 'react'
import { TrendingDown, TrendingUp, Minus, Clock, SkipForward, Target } from 'lucide-react'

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
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetch('/api/velocity')
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    setVelocity(data.data.velocity)
                    setWeeklySummary(data.data.weeklySummary)
                }
            })
            .finally(() => setLoading(false))
    }, [])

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

    if (velocity.length === 0 && !weeklySummary) {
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
                    <h3 className="text-sm font-medium text-foreground mb-3">This Week</h3>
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

            {/* Velocity Insights */}
            {velocity.length > 0 && (
                <div className="section-card p-4">
                    <h3 className="text-sm font-medium text-foreground mb-3">Learning Velocity</h3>
                    <div className="space-y-3">
                        {velocity.map(v => (
                            <div key={v.goalId} className="p-3 rounded-lg bg-muted/30 border border-border/50">
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                        {getTrendIcon(v.trend)}
                                        <span className="text-sm font-medium text-foreground">{v.goalName}</span>
                                    </div>
                                    <span className="text-xs text-muted-foreground">{v.sessionsCount} sessions</span>
                                </div>

                                {/* Progress bar */}
                                <div className="h-2 bg-muted rounded-full overflow-hidden mb-2">
                                    <div
                                        className={`h-full rounded-full transition-all ${
                                            v.velocityRatio < 0.8 ? 'bg-emerald-500' :
                                            v.velocityRatio > 1.2 ? 'bg-amber-500' : 'bg-primary'
                                        }`}
                                        style={{ width: `${Math.min(100, v.velocityRatio * 100)}%` }}
                                    />
                                </div>

                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-muted-foreground">{getTrendLabel(v.velocityRatio)}</span>
                                    <span className="tabular-mono text-muted-foreground">
                                        {formatMinutes(v.totalActual)} / {formatMinutes(v.totalPlanned)}
                                    </span>
                                </div>

                                {/* Skip info */}
                                {v.skipCount > 0 && (
                                    <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                                        <SkipForward size={12} />
                                        <span>Skipped {v.skipCount}x</span>
                                        {Object.entries(v.skipReasons).map(([reason, count]) => (
                                            <span key={reason} className="text-muted-foreground/60">
                                                ({reason}: {count})
                                            </span>
                                        ))}
                                    </div>
                                )}

                                {/* Suggested adjustment */}
                                {v.suggestedAdjustment !== 0 && (
                                    <div className="mt-2 text-xs">
                                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${
                                            v.suggestedAdjustment < 0
                                                ? 'bg-emerald-500/10 text-emerald-500'
                                                : 'bg-amber-500/10 text-amber-500'
                                        }`}>
                                            <Target size={10} />
                                            Suggest {v.suggestedAdjustment > 0 ? '+' : ''}{v.suggestedAdjustment}% time
                                        </span>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
