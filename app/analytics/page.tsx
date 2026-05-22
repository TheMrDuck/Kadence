'use client'

import { useState, useEffect } from 'react'
import { BarChart3, TrendingUp, Target, Zap, Loader, Sparkles, Brain, ArrowUpRight, ArrowDownRight, Minus, ArrowLeft } from 'lucide-react'
import ParchmentWrapper from '@/components/ParchmentWrapper'
import Link from 'next/link'

interface UserAnalytics {
    totalCollaborations: number
    wins: number
    losses: number
    winRate: number
    avgReadabilityScore: number
    avgRobustnessScore: number
    avgSimplicityScore: number
    totalSubmissions: number
    averageTimeToSubmit: number
    recentPerformance: {
        lastTenAverage: number
        trend: 'improving' | 'declining' | 'stable'
    }
}

interface AIInsight {
    type: 'strength' | 'improvement' | 'prediction'
    icon: string
    title: string
    description: string
}

function generateInsights(analytics: UserAnalytics): AIInsight[] {
    const insights: AIInsight[] = []
    
    if (analytics.winRate >= 70) {
        insights.push({
            type: 'strength',
            icon: '🏆',
            title: 'Strong Collaboration Record',
            description: `Your ${analytics.winRate.toFixed(0)}% win rate puts you in the top tier. Keep maintaining this consistency.`
        })
    } else if (analytics.winRate >= 40) {
        insights.push({
            type: 'improvement',
            icon: '📈',
            title: 'Room for Growth',
            description: `At ${analytics.winRate.toFixed(0)}% win rate, focus on submission quality to climb the leaderboard.`
        })
    }

    const avgScore = (analytics.avgReadabilityScore + analytics.avgRobustnessScore + analytics.avgSimplicityScore) / 3
    if (avgScore >= 80) {
        insights.push({
            type: 'strength',
            icon: '⭐',
            title: 'High Quality Submissions',
            description: `Average score of ${avgScore.toFixed(1)} shows consistent high-quality work.`
        })
    }

    if (analytics.recentPerformance.trend === 'improving') {
        insights.push({
            type: 'prediction',
            icon: '🚀',
            title: 'Upward Trajectory',
            description: 'Your recent submissions show improvement. Expect higher scores in upcoming collaborations.'
        })
    } else if (analytics.recentPerformance.trend === 'declining') {
        insights.push({
            type: 'improvement',
            icon: '⚠️',
            title: 'Attention Needed',
            description: 'Recent performance has dipped. Review feedback from last submissions to identify areas for improvement.'
        })
    }

    if (analytics.totalCollaborations === 0) {
        insights.push({
            type: 'prediction',
            icon: '🤝',
            title: 'Start Collaborating',
            description: 'You haven\'t started any collaborations yet. Join a plan to begin earning wins and building your reputation.'
        })
    }

    return insights
}

export default function AnalyticsDashboard() {
    const [analytics, setAnalytics] = useState<UserAnalytics | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchAnalytics()
    }, [])

    const fetchAnalytics = async () => {
        try {
            const res = await fetch('/api/analytics')
            if (res.ok) {
                const data = await res.json()
                setAnalytics(data)
            }
        } catch {
            // Ignore
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return (
            <ParchmentWrapper>
                <div className="max-w-5xl mx-auto py-8 flex items-center justify-center min-h-[60vh]">
                    <div className="text-center">
                        <Loader className="w-8 h-8 text-primary animate-spin mx-auto mb-4" />
                        <p className="text-sm text-muted-foreground">Loading analytics...</p>
                    </div>
                </div>
            </ParchmentWrapper>
        )
    }

    if (!analytics) {
        return (
            <ParchmentWrapper>
                <div className="max-w-5xl mx-auto py-8">
                    <p className="text-sm text-muted-foreground">Failed to load analytics</p>
                </div>
            </ParchmentWrapper>
        )
    }

    const insights = generateInsights(analytics)
    const avgScore = (analytics.avgReadabilityScore + analytics.avgRobustnessScore + analytics.avgSimplicityScore) / 3

    return (
        <ParchmentWrapper>
            <div className="max-w-5xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center">
                            <BarChart3 className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                            <h1 className="font-serif text-2xl text-foreground italic">Analytics</h1>
                            <p className="text-xs text-foreground/60 tabular-mono">Performance overview & insights</p>
                        </div>
                    </div>
                    <Link href="/" className="flex items-center gap-1.5 text-sm text-muted-foreground/60 hover:text-foreground transition-colors min-h-[44px] py-2">
                        <ArrowLeft size={14} />
                        Dashboard
                    </Link>
                </div>

            {/* Main Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="section-card p-4">
                    <p className="text-[10px] text-muted-foreground/50 uppercase tracking-wider mb-1">Collaborations</p>
                    <p className="font-serif text-2xl text-foreground tabular-mono">{analytics.totalCollaborations}</p>
                </div>
                <div className="section-card p-4">
                    <p className="text-[10px] text-muted-foreground/50 uppercase tracking-wider mb-1">Win Rate</p>
                    <p className="font-serif text-2xl text-primary tabular-mono">{analytics.winRate.toFixed(1)}%</p>
                    <p className="text-[10px] text-muted-foreground/40 tabular-mono">{analytics.wins}W · {analytics.losses}L</p>
                </div>
                <div className="section-card p-4">
                    <p className="text-[10px] text-muted-foreground/50 uppercase tracking-wider mb-1">Avg Time</p>
                    <p className="font-serif text-2xl text-foreground tabular-mono">{analytics.averageTimeToSubmit.toFixed(1)}h</p>
                </div>
                <div className="section-card p-4">
                    <p className="text-[10px] text-muted-foreground/50 uppercase tracking-wider mb-1">Trend</p>
                    <div className="flex items-center gap-1.5">
                        {analytics.recentPerformance.trend === 'improving' && <ArrowUpRight size={16} className="text-emerald-500" />}
                        {analytics.recentPerformance.trend === 'declining' && <ArrowDownRight size={16} className="text-red-500" />}
                        {analytics.recentPerformance.trend === 'stable' && <Minus size={16} className="text-muted-foreground" />}
                        <span className="font-serif text-lg text-foreground capitalize tabular-mono">{analytics.recentPerformance.trend}</span>
                    </div>
                </div>
            </div>

            {/* Score Breakdown */}
            <div className="section-card p-5">
                <h2 className="font-serif text-base text-foreground/90 italic mb-1">Score Breakdown</h2>
                <div className="rule-line mb-4" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                        { label: 'Readability', score: analytics.avgReadabilityScore, color: 'text-primary' },
                        { label: 'Robustness', score: analytics.avgRobustnessScore, color: 'text-foreground' },
                        { label: 'Simplicity', score: analytics.avgSimplicityScore, color: 'text-foreground' },
                    ].map((item) => (
                        <div key={item.label}>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs text-muted-foreground/60">{item.label}</span>
                                <span className={`text-sm font-medium tabular-mono ${item.color}`}>{item.score.toFixed(1)}</span>
                            </div>
                            <div className="h-1.5 bg-muted/50 rounded-full overflow-hidden">
                                <div className="h-full rounded-full ink-fill" style={{ width: `${item.score}%` }} />
                            </div>
                        </div>
                    ))}
                </div>
                <div className="mt-4 pt-3 border-t border-border/30 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground/60">Overall Average</span>
                    <span className="font-serif text-lg text-primary tabular-mono">{avgScore.toFixed(1)}</span>
                </div>
            </div>

            {/* AI Insights */}
            {insights.length > 0 && (
                <div className="section-card p-5">
                    <h2 className="font-serif text-base text-foreground/90 italic mb-1 flex items-center gap-2">
                        <Sparkles size={14} className="text-primary" />
                        AI Insights
                    </h2>
                    <div className="rule-line mb-4" />
                    <div className="space-y-3">
                        {insights.map((insight, i) => (
                            <div key={i} className="flex gap-3 p-3 bg-muted/20 rounded-lg border border-border/30">
                                <span className="text-lg flex-shrink-0 mt-0.5">{insight.icon}</span>
                                <div>
                                    <p className="text-sm font-medium text-foreground/80">{insight.title}</p>
                                    <p className="text-xs text-muted-foreground/60 mt-0.5">{insight.description}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Recent Performance Chart */}
            <div className="section-card p-5">
                <h2 className="font-serif text-base text-foreground/90 italic mb-1">Recent Performance</h2>
                <div className="rule-line mb-4" />
                <div className="flex items-end justify-between h-24 gap-1.5">
                    {[...Array(10)].map((_, i) => (
                        <div
                            key={i}
                            className="flex-1 bg-primary/30 rounded-t-sm hover:bg-primary/50 transition-colors"
                            style={{ height: `${Math.max(10, (analytics.recentPerformance.lastTenAverage / 100) * 100)}%` }}
                        />
                    ))}
                </div>
                <p className="text-center text-xs text-muted-foreground/50 mt-3 tabular-mono">
                    Avg: {analytics.recentPerformance.lastTenAverage.toFixed(1)}/100
                </p>
            </div>
            </div>
        </ParchmentWrapper>
    )
}
