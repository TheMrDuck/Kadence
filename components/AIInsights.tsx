'use client'

import { useState, useEffect } from 'react'

interface ProductivityInsight {
    type: 'best-time' | 'best-day' | 'streak-tip' | 'goal-suggestion' | 'focus-pattern'
    title: string
    description: string
    icon: string
    color: string
    action?: {
        label: string
        onClick: () => void
    }
}

interface FocusSession {
    goalName: string | null
    duration: number
    completedAt: string
}

interface Goal {
    id: string
    name: string
    currentStreak: number
    lastWorkedAt: string | null
}

export default function AIInsights() {
    const [insights, setInsights] = useState<ProductivityInsight[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        analyzeData()
    }, [])

    const analyzeData = async () => {
        try {
            // Fetch data for analysis
            const [goalsRes, sessionsData] = await Promise.all([
                fetch('/api/goals?userId=default-user').then(r => r.json()),
                Promise.resolve(JSON.parse(localStorage.getItem('focusSessions') || '[]')),
            ])

            const goals: Goal[] = goalsRes.data || []
            const sessions: FocusSession[] = sessionsData

            const generatedInsights: ProductivityInsight[] = []

            // Analyze best time of day
            const hourCounts: Record<number, number> = {}
            sessions.forEach((s: FocusSession) => {
                const hour = new Date(s.completedAt).getHours()
                hourCounts[hour] = (hourCounts[hour] || 0) + 1
            })

            const bestHour = Object.entries(hourCounts)
                .sort(([, a], [, b]) => b - a)[0]

            if (bestHour) {
                const hour = parseInt(bestHour[0])
                const period = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'
                generatedInsights.push({
                    type: 'best-time',
                    title: `You're most productive in the ${period}! 🌟`,
                    description: `${bestHour[1]} focus sessions completed around ${hour > 12 ? hour - 12 : hour}${hour >= 12 ? 'PM' : 'AM'}.`,
                    icon: period === 'morning' ? '🌅' : period === 'afternoon' ? '☀️' : '🌙',
                    color: 'text-amber-500',
                })
            }

            // Analyze best day of week
            const dayCounts: Record<string, number> = {}
            sessions.forEach((s: FocusSession) => {
                const day = new Date(s.completedAt).toLocaleDateString('en-US', { weekday: 'long' })
                dayCounts[day] = (dayCounts[day] || 0) + 1
            })

            const bestDay = Object.entries(dayCounts)
                .sort(([, a], [, b]) => b - a)[0]

            if (bestDay) {
                generatedInsights.push({
                    type: 'best-day',
                    title: `${bestDay[0]}s are your power days! 💪`,
                    description: `You've completed ${bestDay[1]} sessions on ${bestDay[0]}s.`,
                    icon: '📅',
                    color: 'text-primary',
                })
            }

            // Streak analysis
            const goalsWithStreaks = goals.filter(g => g.currentStreak > 0)
                .sort((a, b) => b.currentStreak - a.currentStreak)

            if (goalsWithStreaks.length > 0) {
                const topGoal = goalsWithStreaks[0]
                generatedInsights.push({
                    type: 'streak-tip',
                    title: `🔥 ${topGoal.currentStreak} day streak on ${topGoal.name}!`,
                    description: 'Keep it going! One more day extends your streak.',
                    icon: '🔥',
                    color: 'text-orange-500',
                })
            }

            // Goals at risk (not worked on recently)
            const now = new Date()
            const atRiskGoals = goals.filter(g => {
                if (!g.lastWorkedAt) return true
                const daysSince = (now.getTime() - new Date(g.lastWorkedAt).getTime()) / (1000 * 60 * 60 * 24)
                return daysSince > 2 && g.currentStreak > 0
            })

            if (atRiskGoals.length > 0) {
                generatedInsights.push({
                    type: 'goal-suggestion',
                    title: `⚠️ ${atRiskGoals[0].name} needs attention!`,
                    description: 'Your streak is at risk. Consider a short session today.',
                    icon: '⚠️',
                    color: 'text-yellow-500',
                })
            }

            // Focus pattern - average session length
            if (sessions.length >= 3) {
                const avgDuration = sessions.reduce((sum: number, s: FocusSession) => sum + s.duration, 0) / sessions.length
                generatedInsights.push({
                    type: 'focus-pattern',
                    title: `Your sweet spot is ${Math.round(avgDuration)} minutes 🎯`,
                    description: 'This is your average focus session length.',
                    icon: '⏱️',
                    color: 'text-cyan-500',
                })
            }

            // No data fallback
            if (generatedInsights.length === 0) {
                generatedInsights.push({
                    type: 'goal-suggestion',
                    title: 'Start your journey! 🚀',
                    description: 'Complete a few focus sessions to unlock personalized insights.',
                    icon: '💡',
                    color: 'text-primary',
                })
            }

            setInsights(generatedInsights)
        } catch (error) {
            console.error('Failed to analyze data:', error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return (
            <div className="bg-card rounded-xl border border-border p-6">
                <div className="animate-pulse space-y-3">
                    <div className="h-5 bg-secondary rounded w-1/3"></div>
                    <div className="h-4 bg-secondary rounded w-2/3"></div>
                </div>
            </div>
        )
    }

    return (
        <div className="bg-gradient-to-br from-indigo-500/10 to-purple-500/10 rounded-xl border border-indigo-500/20 p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                🤖 AI Insights
            </h2>
            <div className="space-y-4">
                {insights.map((insight, index) => (
                    <div
                        key={index}
                        className="bg-background/50 rounded-lg p-4 flex items-start gap-3
                            hover:bg-background/80 transition-colors"
                    >
                        <span className="text-2xl">{insight.icon}</span>
                        <div className="flex-1">
                            <p className={`font-medium ${insight.color}`}>{insight.title}</p>
                            <p className="text-sm text-muted-foreground mt-1">{insight.description}</p>
                            {insight.action && (
                                <button
                                    onClick={insight.action.onClick}
                                    className="mt-2 text-sm text-primary hover:underline"
                                >
                                    {insight.action.label}
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
