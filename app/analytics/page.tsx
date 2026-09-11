'use client'

import { useState, useEffect } from 'react'
import { BarChart3, TrendingUp, Target, Zap, Loader, Sparkles, Brain, ArrowUpRight, ArrowDownRight, Minus, ArrowLeft, Trophy, Star, Rocket, AlertTriangle, Handshake } from 'lucide-react'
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
    icon: React.ReactNode
    title: string
    description: string
}

function generateInsights(analytics: UserAnalytics): AIInsight[] {
    const insights: AIInsight[] = []
    
    if (analytics.winRate >= 70) {
        insights.push({
            type: 'strength',
            icon: <Trophy className="w-5 h-5 text-primary" />,
            title: 'Strong Collaboration Record',
            description: `Your ${analytics.winRate.toFixed(0)}% win rate puts you in the top tier. Keep maintaining this consistency.`
        })
    } else if (analytics.winRate >= 40) {
        insights.push({
            type: 'improvement',
            icon: <TrendingUp className="w-5 h-5 text-secondary" />,
            title: 'Room for Growth',
            description: `At ${analytics.winRate.toFixed(0)}% win rate, focus on submission quality to climb the leaderboard.`
        })
    }

    const avgScore = (analytics.avgReadabilityScore + analytics.avgRobustnessScore + analytics.avgSimplicityScore) / 3
    if (avgScore >= 80) {
        insights.push({
            type: 'strength',
            icon: <Star className="w-5 h-5 text-ochre" />,
            title: 'High Quality Submissions',
            description: `Average score of ${avgScore.toFixed(1)} shows consistent high-quality work.`
        })
    }

    if (analytics.recentPerformance.trend === 'improving') {
        insights.push({
            type: 'prediction',
            icon: <Rocket className="w-5 h-5 text-verdigris" />,
            title: 'Upward Trajectory',
            description: 'Your recent submissions show improvement. Expect higher scores in upcoming collaborations.'
        })
    } else if (analytics.recentPerformance.trend === 'declining') {
        insights.push({
            type: 'improvement',
            icon: <AlertTriangle className="w-5 h-5 text-ochre" />,
            title: 'Attention Needed',
            description: 'Recent performance has dipped. Review feedback from last submissions to identify areas for improvement.'
        })
    }

    if (analytics.totalCollaborations === 0) {
        insights.push({
            type: 'prediction',
            icon: <Handshake className="w-5 h-5 text-primary" />,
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
            <div className="max-w-5xl mx-auto space-y-3 md:space-y-6">
                {/* Mobile-compact page header */}
                <div className="page-header-mobile">
                    <div className="page-header-left">
                        <div className="page-header-icon">
                            <BarChart3 className="w-4 h-4" />
                        </div>
                        <div>
                            <h1 className="page-title-mobile">Analytics</h1>
                            <p className="page-subtitle-mobile">Performance overview</p>
                        </div>
                    </div>
                    <Link
                        href="/"
                        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                        style={{ minHeight: 44, minWidth: 44, display: 'flex', alignItems: 'center' }}
                        aria-label="Back to Dashboard"
                    >
                        <ArrowLeft size={16} />
                        <span className="hidden md:inline">Dashboard</span>
                    </Link>
                </div>

            {/* Main Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
                <div className="stat-tile">
                    <span className="stat-tile-label">Collaborations</span>
                    <span className="stat-tile-value">{analytics.totalCollaborations}</span>
                </div>
                <div className="stat-tile">
                    <span className="stat-tile-label">Win Rate</span>
                    <span className="stat-tile-value text-primary">{analytics.winRate.toFixed(1)}%</span>
                    <span className="text-[10px] md:text-sm text-muted-foreground tabular-mono">{analytics.wins}W · {analytics.losses}L</span>
                </div>
                <div className="stat-tile">
                    <span className="stat-tile-label">Avg Time</span>
                    <span className="stat-tile-value">{analytics.averageTimeToSubmit.toFixed(1)}h</span>
                </div>
                <div className="journal-card p-4">
                    <p className="text-[10px] md:text-sm text-muted-foreground/50 uppercase tracking-wider mb-1">Trend</p>
                    <div className="flex items-center gap-1.5">
                        {analytics.recentPerformance.trend === 'improving' && <ArrowUpRight size={16} className="text-verdigris" />}
                        {analytics.recentPerformance.trend === 'declining' && <ArrowDownRight size={16} className="text-destructive" />}
                        {analytics.recentPerformance.trend === 'stable' && <Minus size={16} className="text-muted-foreground" />}
                        <span className="font-display text-lg text-foreground capitalize tabular-mono">{analytics.recentPerformance.trend}</span>
                    </div>
                </div>
            </div>

            {/* Score Breakdown */}
            <div className="journal-card p-5">
                <h2 className="font-display text-base text-foreground/90 italic mb-1">Score Breakdown</h2>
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
                    <span className="font-display text-lg text-primary tabular-mono">{avgScore.toFixed(1)}</span>
                </div>
            </div>

            {/* AI Insights */}
            {insights.length > 0 && (
                <div className="journal-card p-5">
                    <h2 className="font-display text-base text-foreground/90 italic mb-1 flex items-center gap-2">
                        <Sparkles size={14} className="text-primary" />
                        AI Insights
                    </h2>
                    <div className="rule-line mb-4" />
                    <div className="space-y-3">
                        {insights.map((insight, i) => (
                            <div key={i} className="flex gap-3 p-3 bg-muted/20 rounded-lg border border-border/30">
                                <span className="flex-shrink-0 mt-0.5">{insight.icon}</span>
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
            <div className="journal-card p-5">
                <h2 className="font-display text-base text-foreground/90 italic mb-1">Recent Performance</h2>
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
