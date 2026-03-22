'use client'

import { useState, useEffect } from 'react'

interface ProductivityInsight {
    type: 'best-time' | 'best-day' | 'streak-tip' | 'goal-suggestion' | 'focus-pattern' | 'prediction' | 'motivation'
    title: string
    description: string
    icon: string
    color: string
    priority: number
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
    type: string
    currentStreak: number
    longestStreak: number
    lastWorkedAt: string | null
    deadline: string | null
    status: string
}

interface WeeklyPlan {
    days: Array<{
        isCompleted: boolean
        plannedMinutes: number
        actualMinutes: number
    }>
}

export default function AIInsights() {
    const [insights, setInsights] = useState<ProductivityInsight[]>([])
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState<'today' | 'week' | 'goals'>('today')

    useEffect(() => {
        analyzeData()
    }, [])

    const analyzeData = async () => {
        try {
            const [goalsRes, weeklyPlanRes, sessionsData] = await Promise.all([
                fetch('/api/goals').then(r => r.json()),
                fetch('/api/weekly-plan').then(r => r.json()),
                Promise.resolve(JSON.parse(localStorage.getItem('focusSessions') || '[]')),
            ])

            const goals: Goal[] = goalsRes.data || []
            const weeklyPlan: WeeklyPlan | null = weeklyPlanRes.data
            const sessions: FocusSession[] = sessionsData

            const generatedInsights: ProductivityInsight[] = []

            // ========== TODAY INSIGHTS ==========

            // Analyze best time of day
            const hourCounts: Record<number, { count: number; totalDuration: number }> = {}
            sessions.forEach((s: FocusSession) => {
                const hour = new Date(s.completedAt).getHours()
                if (!hourCounts[hour]) hourCounts[hour] = { count: 0, totalDuration: 0 }
                hourCounts[hour].count++
                hourCounts[hour].totalDuration += s.duration
            })

            const bestHourEntry = Object.entries(hourCounts)
                .sort(([, a], [, b]) => b.totalDuration - a.totalDuration)[0]

            if (bestHourEntry) {
                const hour = parseInt(bestHourEntry[0])
                const period = hour < 9 ? 'morning' : hour < 14 ? 'midday' : hour < 18 ? 'afternoon' : 'evening'
                const hourStr = hour > 12 ? `${hour - 12}` : hour === 0 ? '12' : `${hour}`
                const ampm = hour >= 12 ? 'PM' : 'AM'
                
                generatedInsights.push({
                    type: 'best-time',
                    title: `${period.charAt(0).toUpperCase() + period.slice(1)} is your power time!`,
                    description: `${hourStr}:00 ${ampm} - You complete ${bestHourEntry[1].count} sessions with highest focus.`,
                    icon: period === 'morning' ? '🌅' : period === 'midday' ? '☀️' : period === 'afternoon' ? '🌤️' : '🌙',
                    color: 'text-amber-500',
                    priority: 1,
                })
            }

            // Analyze best day of week
            const dayCounts: Record<string, number> = {}
            sessions.forEach((s: FocusSession) => {
                const day = new Date(s.completedAt).toLocaleDateString('en-US', { weekday: 'short' })
                dayCounts[day] = (dayCounts[day] || 0) + 1
            })

            const bestDayEntry = Object.entries(dayCounts)
                .sort(([, a], [, b]) => b - a)[0]

            if (bestDayEntry) {
                generatedInsights.push({
                    type: 'best-day',
                    title: `${bestDayEntry[0]}s are your power days!`,
                    description: `${bestDayEntry[1]} focus sessions completed. Schedule important tasks for ${bestDayEntry[0]}s.`,
                    icon: '📅',
                    color: 'text-primary',
                    priority: 2,
                })
            }

            // Current streak highlight
            const activeGoals = goals.filter(g => g.status === 'ACTIVE')
            const goalsWithStreaks = activeGoals
                .filter(g => g.currentStreak > 0)
                .sort((a, b) => b.currentStreak - a.currentStreak)

            if (goalsWithStreaks.length > 0) {
                const topGoal = goalsWithStreaks[0]
                const emoji = topGoal.currentStreak >= 30 ? '🏆' : topGoal.currentStreak >= 7 ? '🔥' : '⭐'
                generatedInsights.push({
                    type: 'streak-tip',
                    title: `${emoji} ${topGoal.currentStreak}-day streak on ${topGoal.name}!`,
                    description: topGoal.currentStreak >= 7 
                        ? 'Incredible consistency! Keep the momentum going.'
                        : 'Great start! Every day adds up.',
                    icon: emoji,
                    color: 'text-orange-500',
                    priority: 1,
                })
            }

            // ========== WEEK INSIGHTS ==========

            // Weekly completion prediction
            if (weeklyPlan?.days) {
                const completedDays = weeklyPlan.days.filter(d => d.isCompleted).length
                const totalDays = weeklyPlan.days.length
                const weekProgress = Math.round((completedDays / totalDays) * 100)

                let prediction: ProductivityInsight = {
                    type: 'prediction',
                    title: 'This week is going...',
                    description: `${weekProgress}% completion rate predicted based on current pace.`,
                    icon: weekProgress >= 80 ? '🚀' : weekProgress >= 50 ? '💪' : '🎯',
                    color: weekProgress >= 80 ? 'text-emerald-500' : weekProgress >= 50 ? 'text-blue-500' : 'text-amber-500',
                    priority: 3,
                }

                if (weekProgress >= 80) {
                    prediction.description = 'Excellent! You\'re on track to crush your goals this week!'
                } else if (weekProgress >= 50) {
                    prediction.description = 'Solid progress! A bit more effort and you\'ll hit your target.'
                } else {
                    prediction.description = 'Focus mode needed! Consider rescheduling missed blocks.'
                }

                generatedInsights.push(prediction)
            }

            // ========== GOAL INSIGHTS ==========

            // Goals at risk
            const now = new Date()
            const atRiskGoals = activeGoals.filter(g => {
                if (!g.lastWorkedAt) return g.status === 'ACTIVE'
                const daysSince = (now.getTime() - new Date(g.lastWorkedAt).getTime()) / (1000 * 60 * 60 * 24)
                return daysSince > 2 && g.currentStreak > 0
            })

            if (atRiskGoals.length > 0) {
                const mostAtRisk = atRiskGoals.sort((a, b) => {
                    const aDays = a.lastWorkedAt ? (now.getTime() - new Date(a.lastWorkedAt).getTime()) / 86400000 : 999
                    const bDays = b.lastWorkedAt ? (now.getTime() - new Date(b.lastWorkedAt).getTime()) / 86400000 : 999
                    return bDays - aDays
                })[0]

                const daysSince = mostAtRisk.lastWorkedAt 
                    ? Math.floor((now.getTime() - new Date(mostAtRisk.lastWorkedAt).getTime()) / 86400000)
                    : 'never'

                generatedInsights.push({
                    type: 'goal-suggestion',
                    title: `⚠️ "${mostAtRisk.name}" needs attention!`,
                    description: `Last worked ${daysSince === 'never' ? 'never' : `${daysSince} days ago`}. Your ${mostAtRisk.currentStreak}-day streak is at risk!`,
                    icon: '⚠️',
                    color: 'text-red-500',
                    priority: 1,
                })
            }

            // Deadline awareness
            const upcomingDeadlines = activeGoals
                .filter(g => g.deadline)
                .map(g => ({
                    ...g,
                    daysUntil: Math.floor((new Date(g.deadline!).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
                }))
                .filter(g => g.daysUntil >= 0 && g.daysUntil <= 30)
                .sort((a, b) => a.daysUntil - b.daysUntil)

            if (upcomingDeadlines.length > 0) {
                const nearest = upcomingDeadlines[0]
                const urgency = nearest.daysUntil <= 7 ? '🔴' : nearest.daysUntil <= 14 ? '🟡' : '🟢'
                generatedInsights.push({
                    type: 'goal-suggestion',
                    title: `${urgency} "${nearest.name}" - ${nearest.daysUntil === 0 ? 'Due today!' : `${nearest.daysUntil} days left`}`,
                    description: nearest.daysUntil === 0 
                        ? 'This goal is due today! Prioritize it immediately.'
                        : nearest.daysUntil <= 7 
                            ? 'Final stretch! Focus on this goal this week.'
                            : `Keep making progress - deadline is approaching.`,
                    icon: '📌',
                    color: nearest.daysUntil <= 7 ? 'text-red-500' : 'text-amber-500',
                    priority: 1,
                })
            }

            // Focus pattern analysis
            if (sessions.length >= 3) {
                const avgDuration = sessions.reduce((sum: number, s: FocusSession) => sum + s.duration, 0) / sessions.length
                const durationInsight = avgDuration < 25 
                    ? 'Short sessions work well for you. Try breaking tasks into 25-min chunks.'
                    : avgDuration < 40 
                        ? 'Your sweet spot is the classic Pomodoro length. Perfect!'
                        : 'Long focus sessions are your strength. Great for deep work!'

                generatedInsights.push({
                    type: 'focus-pattern',
                    title: `Your sweet spot: ${Math.round(avgDuration)} minutes`,
                    description: durationInsight,
                    icon: '⏱️',
                    color: 'text-cyan-500',
                    priority: 4,
                })
            }

            // Motivational insight
            if (sessions.length >= 10) {
                const totalHours = sessions.reduce((sum: number, s: FocusSession) => sum + s.duration, 0) / 60
                generatedInsights.push({
                    type: 'motivation',
                    title: `🎉 ${totalHours.toFixed(1)} hours of deep work!`,
                    description: 'You\'ve accomplished incredible focus. Every minute counts toward your goals.',
                    icon: '🎉',
                    color: 'text-emerald-500',
                    priority: 5,
                })
            }

            // Sort by priority and set
            generatedInsights.sort((a, b) => a.priority - b.priority)
            setInsights(generatedInsights.slice(0, 6))

        } catch (error) {
            console.error('Failed to analyze data:', error)
        } finally {
            setLoading(false)
        }
    }

    const getInsightsByTab = () => {
        switch (activeTab) {
            case 'today':
                return insights.filter(i => ['best-time', 'best-day', 'streak-tip', 'motivation'].includes(i.type))
            case 'week':
                return insights.filter(i => ['prediction'].includes(i.type))
            case 'goals':
                return insights.filter(i => ['goal-suggestion', 'focus-pattern'].includes(i.type))
            default:
                return insights
        }
    }

    const filteredInsights = getInsightsByTab()

    if (loading) {
        return (
            <div className="bg-card rounded-xl border border-border p-6">
                <div className="animate-pulse space-y-3">
                    <div className="h-5 bg-secondary rounded w-1/3"></div>
                    <div className="h-4 bg-secondary rounded w-2/3"></div>
                    <div className="h-4 bg-secondary rounded w-1/2"></div>
                </div>
            </div>
        )
    }

    return (
        <div className="bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-pink-500/10 rounded-xl border border-indigo-500/20 p-6">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold flex items-center gap-2">
                    <span className="text-2xl">🤖</span>
                    AI Insights
                </h2>
                
                {/* Tab Filter */}
                <div className="flex gap-1 bg-background/50 rounded-lg p-1">
                    {(['today', 'week', 'goals'] as const).map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-3 py-1 text-xs rounded-md transition-all ${
                                activeTab === tab
                                    ? 'bg-primary text-primary-foreground font-medium'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {tab === 'today' ? '📈 Today' : tab === 'week' ? '📅 Week' : '🎯 Goals'}
                        </button>
                    ))}
                </div>
            </div>

            <div className="space-y-3">
                {filteredInsights.length === 0 ? (
                    <div className="text-center py-8">
                        <p className="text-4xl mb-3">📊</p>
                        <p className="text-muted-foreground">Not enough data yet</p>
                        <p className="text-sm text-muted-foreground mt-1">
                            Complete some tasks and focus sessions to unlock insights.
                        </p>
                    </div>
                ) : (
                    filteredInsights.map((insight, index) => (
                        <div
                            key={index}
                            className="bg-background/70 backdrop-blur-sm rounded-lg p-4 flex items-start gap-3
                                hover:bg-background transition-colors border border-transparent hover:border-primary/20"
                            style={{ animationDelay: `${index * 100}ms` }}
                        >
                            <span className="text-2xl">{insight.icon}</span>
                            <div className="flex-1">
                                <p className={`font-semibold ${insight.color}`}>{insight.title}</p>
                                <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                                    {insight.description}
                                </p>
                            </div>
                            {insight.action && (
                                <button
                                    onClick={insight.action.onClick}
                                    className="px-3 py-1 bg-primary/10 text-primary rounded-lg text-sm hover:bg-primary/20 transition-colors"
                                >
                                    {insight.action.label}
                                </button>
                            )}
                        </div>
                    ))
                )}
            </div>

            {insights.length > 0 && (
                <div className="mt-4 pt-4 border-t border-indigo-500/20">
                    <button
                        onClick={analyzeData}
                        className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                        🔄 Refresh insights
                    </button>
                </div>
            )}
        </div>
    )
}
