'use client'

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, LineChart, Line } from 'recharts'
import ClientOnly from './ClientOnly'
import { useState, useEffect } from 'react'
import ContributionGraph from './ContributionGraph'

interface ActivityData {
    date: string
    count: number
    level: 0 | 1 | 2 | 3 | 4
}

interface Goal {
    id: string
    name: string
    type: string
    status: string
    currentStreak: number
    longestStreak: number
}

interface FocusSession {
    goalName: string | null
    duration: number
    completedAt: string
}

const COLORS = ['#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e']

export default function AnalyticsDashboard() {
    // Data State
    const [chartData, setChartData] = useState<{ name: string, tasks: number }[]>([])
    const [xp, setXp] = useState(0)
    const [activityHistory, setActivityHistory] = useState<ActivityData[]>([])
    const [goals, setGoals] = useState<Goal[]>([])
    const [focusSessions, setFocusSessions] = useState<FocusSession[]>([])
    const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null)
    const [weekComparison, setWeekComparison] = useState<{ name: string, thisWeek: number, lastWeek: number }[]>([])
    const [bestDayData, setBestDayData] = useState<{ day: string, productivity: number }[]>([])
    const [loading, setLoading] = useState(true)
    const [hideCompleted, setHideCompleted] = useState(true)

    // Date range filter
    const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('30d')

    // Filter sessions by date range
    const getFilteredSessions = (sessions: FocusSession[]) => {
        const now = new Date()
        const days = dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : 90
        const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000)
        return sessions.filter(s => new Date(s.completedAt) >= cutoff)
    }

    useEffect(() => {
        // Fetch all data in parallel
        Promise.all([
            fetch('/api/stats').then(res => res.json()),
            fetch('/api/stats?activity=true').then(res => res.json()),
            fetch('/api/stats?weekly=true').then(res => res.json()),
            fetch('/api/goals').then(res => res.json()),
        ]).then(([statsData, activityData, weeklyData, goalsData]) => {
            if (statsData.success) {
                setChartData(statsData.chartData || [])
                setXp(statsData.totalXp || 0)
            }
            if (activityData.activityHistory) {
                setActivityHistory(activityData.activityHistory)
            }
            if (weeklyData.success && weeklyData.weeklyData) {
                setWeekComparison(weeklyData.weeklyData.daily)
                setBestDayData(weeklyData.weeklyData.daily.map((d: { name: string; productivity: number }) => ({
                    day: d.name,
                    productivity: d.productivity
                })))
            } else {
                // Fallback: generate from chartData if weekly data not available
                const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
                setWeekComparison(days.map(day => ({
                    name: day,
                    thisWeek: 0,
                    lastWeek: 0,
                })))
                setBestDayData(days.map((day: string) => ({
                    day,
                    productivity: 0,
                })))
            }
            if (goalsData.success && goalsData.data) {
                setGoals(goalsData.data)
            }
        }).catch(err => {
            console.error('Error fetching data:', err)
        }).finally(() => {
            setLoading(false)
        })

        // Load focus sessions from localStorage
        const savedSessions = localStorage.getItem('focusSessions')
        if (savedSessions) {
            setFocusSessions(JSON.parse(savedSessions))
        }
    }, [])

    // Calculate goal-specific stats
    const goalStats = goals
        .filter(goal => !hideCompleted || (goal.status !== 'COMPLETED' && goal.status !== 'ARCHIVED'))
        .map(goal => ({
            name: goal.name.length > 15 ? goal.name.substring(0, 15) + '...' : goal.name,
            streak: goal.currentStreak,
            fullName: goal.name,
        }))

    // Focus time by goal
    const filteredSessions = getFilteredSessions(focusSessions)
    const focusTimeByGoal = filteredSessions.reduce((acc, session) => {
        const name = session.goalName || 'General'
        acc[name] = (acc[name] || 0) + session.duration
        return acc
    }, {} as Record<string, number>)

    const focusTimeChartData = Object.entries(focusTimeByGoal).map(([name, time]) => ({
        name: name.length > 12 ? name.substring(0, 12) + '...' : name,
        time,
        fullName: name,
    }))

    // Total focus time
    const totalFocusMinutes = filteredSessions.reduce((sum, s) => sum + s.duration, 0)
    const totalFocusHours = (totalFocusMinutes / 60).toFixed(1)

    return (
        <div className="space-y-8 p-4 md:p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <h1 className="text-3xl font-bold">Productivity Analytics</h1>

                {/* Date Range Filter */}
                <div className="flex gap-2">
                    {(['7d', '30d', '90d'] as const).map(range => (
                        <button
                            key={range}
                            onClick={() => setDateRange(range)}
                            className={`px-3 py-1.5 rounded-lg text-sm transition-colors
                                ${dateRange === range
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-secondary text-foreground hover:bg-secondary/80'
                                }`}
                        >
                            {range === '7d' ? '7 Days' : range === '30d' ? '30 Days' : '90 Days'}
                        </button>
                    ))}
                </div>
            </div>

            {/* Top Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="sticky-note sticky-note--yellow p-4 text-center">
                    <div className="text-3xl mb-1">⚡</div>
                    <p className="text-2xl font-bold text-primary">{xp}</p>
                    <p className="text-xs text-muted-foreground">Total XP</p>
                </div>
                <div className="sticky-note sticky-note--mint p-4 text-center">
                    <div className="text-3xl mb-1">⏱️</div>
                    <p className="text-2xl font-bold text-emerald-500">{totalFocusHours}h</p>
                    <p className="text-xs text-muted-foreground">Focus Time</p>
                </div>
                <div className="sticky-note sticky-note--blue p-4 text-center">
                    <div className="text-3xl mb-1">🎯</div>
                    <p className="text-2xl font-bold text-blue-500">{goals.length}</p>
                    <p className="text-xs text-muted-foreground">Active Goals</p>
                </div>
                <div className="sticky-note sticky-note--pink p-4 text-center">
                    <div className="text-3xl mb-1">🔥</div>
                    <p className="text-2xl font-bold text-amber-500">
                        {Math.max(...goals.map(g => g.currentStreak), 0)}
                    </p>
                    <p className="text-xs text-muted-foreground">Best Streak</p>
                </div>
            </div>

            {/* Activity History - Full Width */}
            <div className="notebook-section section-card rounded-xl p-6">
                <h2 className="text-lg font-semibold mb-4">📅 Activity History</h2>
                <ContributionGraph data={activityHistory} />
            </div>

            {/* Week Comparison */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="notebook-section section-card p-6 rounded-xl">
                    <h2 className="text-lg font-semibold mb-4">📊 This Week vs Last Week</h2>
                    <div className="h-[250px] w-full">
                        <ClientOnly fallback={<div className="h-full flex items-center justify-center text-muted-foreground">Loading...</div>}>
                            <ResponsiveContainer width="99%" height="100%" minWidth={0}>
                                <BarChart data={weekComparison}>
                                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                                    <XAxis dataKey="name" fontSize={12} stroke="#888888" />
                                    <YAxis fontSize={12} stroke="#888888" />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '8px', border: '1px solid var(--border)' }}
                                    />
                                    <Bar dataKey="thisWeek" fill="#6366f1" name="This Week" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="lastWeek" fill="#94a3b8" name="Last Week" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </ClientOnly>
                    </div>
                </div>

                {/* Best Productivity Days */}
                <div className="notebook-section section-card p-6 rounded-xl">
                    <h2 className="text-lg font-semibold mb-4">📈 Productivity by Day</h2>
                    <div className="h-[250px] w-full">
                        <ClientOnly fallback={<div className="h-full flex items-center justify-center text-muted-foreground">Loading...</div>}>
                            <ResponsiveContainer width="99%" height="100%" minWidth={0}>
                                <LineChart data={bestDayData}>
                                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                                    <XAxis dataKey="day" fontSize={12} stroke="#888888" />
                                    <YAxis fontSize={12} stroke="#888888" />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '8px', border: '1px solid var(--border)' }}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="productivity"
                                        stroke="#10b981"
                                        strokeWidth={3}
                                        dot={{ fill: '#10b981', strokeWidth: 2 }}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </ClientOnly>
                    </div>
                </div>
            </div>

            {/* Goal Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="notebook-section section-card p-6 rounded-xl">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold">🎯 Goal Streaks</h2>
                        <button
                            onClick={() => setHideCompleted(!hideCompleted)}
                            className={`text-xs px-2 py-1 rounded-full transition-colors ${
                                hideCompleted
                                    ? 'bg-primary/10 text-primary'
                                    : 'bg-muted text-muted-foreground'
                            }`}
                        >
                            {hideCompleted ? 'Active only' : 'All goals'}
                        </button>
                    </div>
                    <div className="h-[250px] w-full">
                        <ClientOnly fallback={<div className="h-full flex items-center justify-center text-muted-foreground">Loading...</div>}>
                            {goalStats.length > 0 ? (
                                <ResponsiveContainer width="99%" height="100%" minWidth={0}>
                                    <BarChart data={goalStats} layout="vertical">
                                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                                        <XAxis type="number" fontSize={12} stroke="#888888" />
                                        <YAxis dataKey="name" type="category" fontSize={10} stroke="#888888" width={80} />
                                        <Tooltip
                                            contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '8px', border: '1px solid var(--border)' }}
                                            formatter={(value, name, props) => [value, `${props.payload.fullName} Streak`]}
                                        />
                                        <Bar dataKey="streak" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="h-full flex items-center justify-center text-muted-foreground">
                                    No goals yet
                                </div>
                            )}
                        </ClientOnly>
                    </div>
                </div>

                {/* Focus Time by Goal */}
                <div className="notebook-section section-card p-6 rounded-xl">
                    <h2 className="text-lg font-semibold mb-4">⏱️ Focus Time by Goal</h2>
                    <div className="h-[250px] w-full">
                        <ClientOnly fallback={<div className="h-full flex items-center justify-center text-muted-foreground">Loading...</div>}>
                            {focusTimeChartData.length > 0 ? (
                                <ResponsiveContainer width="99%" height="100%" minWidth={0}>
                                    <PieChart>
                                        <Pie
                                            data={focusTimeChartData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={50}
                                            outerRadius={80}
                                            paddingAngle={5}
                                            dataKey="time"
                                            label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                                            labelLine={false}
                                        >
                                            {focusTimeChartData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '8px', border: '1px solid var(--border)' }}
                                            formatter={(value) => [`${value ?? 0} min`, 'Focus Time']}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                                    <p>No focus sessions yet</p>
                                    <p className="text-sm">Complete a focus session to see stats</p>
                                </div>
                            )}
                        </ClientOnly>
                    </div>
                </div>
            </div>

            {/* Recent Focus Sessions */}
            {focusSessions.length > 0 && (
                <div className="notebook-section section-card p-6 rounded-xl">
                    <h2 className="text-lg font-semibold mb-4">📝 Recent Focus Sessions</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {focusSessions.slice(0, 6).map((session, i) => (
                            <div key={i} className="bg-secondary/30 rounded-lg p-3 flex items-center justify-between">
                                <div>
                                    <p className="font-medium text-sm">{session.goalName || 'General Focus'}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {new Date(session.completedAt).toLocaleDateString()}
                                    </p>
                                </div>
                                <span className="text-primary font-bold">{session.duration}m</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
