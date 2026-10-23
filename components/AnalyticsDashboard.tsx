'use client'

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, LineChart, Line, Label } from 'recharts'
import ClientOnly from './ClientOnly'
import { useState, useEffect } from 'react'
import ContributionGraph from './ContributionGraph'
import { Timer, Target, Flame, Calendar, BarChart3, TrendingUp, FileText } from 'lucide-react'
import { DrawablyButton } from 'drawably/react'
import { roughRoundedRect, roughCircle, scribbleFill } from 'drawably'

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
    totalSessionsCompleted: number
    totalMinutes: number
}

interface FocusSession {
    id?: string
    goalName: string | null
    duration: number
    completedAt: string
    todoTitle?: string | null
    note?: string | null
}

// Shape of a raw /api/focus-sessions row (canonical relations included)
export interface RawFocusSession {
    id?: string
    goal?: { id: string; name: string } | null
    goalId?: string | null
    tag?: string | null
    durationMinutes: number
    createdAt: string
    completed?: boolean
    todo?: { id: string; title: string } | null
    note?: string | null
}

export function buildGoalNameMap(goals: { id: string; name: string }[]): Map<string, string> {
    return new Map(goals.map(g => [g.id, g.name]))
}

/**
 * Canonical goal resolution hierarchy:
 * goal relation → goalId map → legacy tag fallback → null ('General').
 * Legacy `tag` is a read-only compatibility fallback for historical rows.
 */
export function resolveSessionGoalName(
    session: RawFocusSession,
    goalsMap: Map<string, string>
): string | null {
    if (session.goal?.name) return session.goal.name
    if (session.goalId) {
        const byGoalId = goalsMap.get(session.goalId)
        if (byGoalId) return byGoalId
    }
    if (session.tag) {
        const byTag = goalsMap.get(session.tag)
        if (byTag) return byTag
    }
    return null
}

export function mapFocusSessionsForDisplay(
    sessions: RawFocusSession[],
    goals: { id: string; name: string }[]
): FocusSession[] {
    const goalsMap = buildGoalNameMap(goals)
    return sessions.map(s => ({
        id: s.id,
        goalName: resolveSessionGoalName(s, goalsMap),
        duration: s.durationMinutes,
        completedAt: s.createdAt,
        todoTitle: s.todo?.title ?? null,
        note: s.note ?? null,
    }))
}

const COLORS = ['hsl(var(--ochre))', 'hsl(var(--sienna-light, 30 50% 65%))', 'hsl(var(--sage))', 'hsl(var(--sienna))', 'hsl(var(--ochre) / 0.6)', 'hsl(var(--gold))']

type TimeRange = '7d' | '30d' | '90d' | '6m' | '1y'

const RANGE_OPTIONS: { value: TimeRange; label: string }[] = [
    { value: '7d', label: '7d' },
    { value: '30d', label: '30d' },
    { value: '90d', label: '90d' },
    { value: '6m', label: '6m' },
    { value: '1y', label: '1y' },
]

function RangeFilter({ value, onChange }: { value: TimeRange; onChange: (v: TimeRange) => void }) {
    return (
        <div className="flex gap-1 sm:gap-1.5 flex-wrap max-w-full">
            {RANGE_OPTIONS.map(opt => (
                <DrawablyButton
                    key={opt.value}
                    variant={value === opt.value ? 'solid' : 'outline'}
                    tone={value === opt.value ? undefined : 'neutral'}
                    onClick={() => onChange(opt.value)}
                    className="text-xs px-2 sm:px-2.5 py-1 cursor-pointer"
                >
                    {opt.label}
                </DrawablyButton>
            ))}
        </div>
    )
}

function HandDrawnBar(props: any) {
    const { x = 0, y = 0, width = 0, height = 0, fill } = props
    const numX = Number(x)
    const numY = Number(y)
    const numW = Number(width)
    const numH = Number(height)
    const absW = Math.abs(numW)
    const absH = Math.abs(numH)
    if (absW <= 1 || absH <= 1) return null
    const finalX = numW < 0 ? numX + numW : numX
    const finalY = numH < 0 ? numY + numH : numY

    const seed = (Math.abs(Math.floor(finalX * 17 + finalY * 31 + absW * 7 + absH * 13)) % 9999) + 1
    const pathD = roughRoundedRect(finalX, finalY, absW, absH, 3, { seed, roughness: 1.1 })
    const fillD = scribbleFill(finalX, finalY, absW, absH, { seed, roughness: 1.1 })
    
    return (
        <g className="transition-opacity hover:opacity-85">
            <path d={pathD} fill={fill} opacity={0.65} />
            <path d={fillD} fill="none" stroke={fill} strokeWidth={1} opacity={0.45} />
            <path d={pathD} fill="none" stroke="hsl(var(--foreground) / 0.35)" strokeWidth={1} />
        </g>
    )
}

function HandDrawnDot(props: any) {
    const { cx, cy, fill } = props
    if (cx == null || cy == null) return null
    const numCx = Number(cx)
    const numCy = Number(cy)
    const seed = (Math.abs(Math.floor(numCx * 23 + numCy * 41)) % 9999) + 1
    const circleD = roughCircle(numCx, numCy, 4.5, { seed, roughness: 1.2 })
    return (
        <g>
            <path d={circleD} fill={fill} stroke="hsl(var(--card))" strokeWidth={1.5} />
        </g>
    )
}

const getRangeDays = (range: TimeRange) =>
    range === '7d' ? 7 : range === '30d' ? 30 : range === '90d' ? 90 : range === '6m' ? 180 : 365

export default function AnalyticsDashboard() {
    // Data State
    const [chartData, setChartData] = useState<{ name: string, tasks: number }[]>([])
    const [activityHistory, setActivityHistory] = useState<ActivityData[]>([])
    const [goals, setGoals] = useState<Goal[]>([])
    const [focusSessions, setFocusSessions] = useState<FocusSession[]>([])
    const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null)
    const [weekComparison, setWeekComparison] = useState<{ name: string, thisWeek: number, lastWeek: number }[]>([])
    const [bestDayData, setBestDayData] = useState<{ day: string, productivity: number }[]>([])
    const [loading, setLoading] = useState(true)
    const [hideCompleted, setHideCompleted] = useState(true)
    const [bestStreak, setBestStreak] = useState(0)

    // Per-section date range filters
    const [focusTimeRange, setFocusTimeRange] = useState<TimeRange>('30d')
    const [recentRange, setRecentRange] = useState<TimeRange>('7d')
    const [dayRange, setDayRange] = useState<TimeRange>('30d')

    // Raw data for recomputing Productivity by Day
    const [allSessions, setAllSessions] = useState<FocusSession[]>([])
    const [allBlocks, setAllBlocks] = useState<{ completedAt: Date | null; date: Date }[]>([])

    // Filter sessions by date range
    const getFilteredSessions = (sessions: FocusSession[], range: TimeRange) => {
        const now = new Date()
        const days = getRangeDays(range)
        const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000)
        return sessions.filter(s => new Date(s.completedAt) >= cutoff)
    }

    // Recompute Productivity by Day when range changes
    useEffect(() => {
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
        const now = new Date()
        const days = getRangeDays(dayRange)
        const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000)

        const counts = new Map<string, number>()
        dayNames.forEach(d => counts.set(d, 0))

        // Count focus sessions in range by day of week
        allSessions.forEach(s => {
            const d = new Date(s.completedAt)
            if (d >= cutoff) {
                const dayName = dayNames[d.getDay()]
                counts.set(dayName, (counts.get(dayName) || 0) + 1)
            }
        })

        // Count completed blocks in range by day of week
        allBlocks.forEach(b => {
            const d = b.completedAt || b.date
            if (d >= cutoff) {
                const dayName = dayNames[d.getDay()]
                counts.set(dayName, (counts.get(dayName) || 0) + 1)
            }
        })

        setBestDayData(dayNames.map(day => ({
            day,
            productivity: counts.get(day) || 0,
        })))
    }, [dayRange, allSessions, allBlocks])

    useEffect(() => {
        // Fetch all data in parallel
        Promise.all([
            fetch('/api/stats').then(res => res.json()),
            fetch('/api/stats?activity=true').then(res => res.json()),
            fetch('/api/stats?weekly=true').then(res => res.json()),
            fetch('/api/goals').then(res => res.json()),
            fetch('/api/focus-sessions?limit=500').then(res => res.json()),
            fetch('/api/daily-streak').then(res => res.json()),
            fetch('/api/blocks').then(res => res.json()),
        ]).then(([statsData, activityData, weeklyData, goalsData, sessionsData, streakData, blocksData]) => {
            if (statsData.success) {
                setChartData(statsData.chartData || [])
            }
            if (activityData.activityHistory) {
                setActivityHistory(activityData.activityHistory)
            }
            if (weeklyData.success && weeklyData.weeklyData && Array.isArray(weeklyData.weeklyData.daily)) {
                setWeekComparison(weeklyData.weeklyData.daily)
            } else {
                const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
                setWeekComparison(days.map(day => ({
                    name: day,
                    thisWeek: 0,
                    lastWeek: 0,
                })))
            }
            if (goalsData.success && Array.isArray(goalsData.data)) {
                setGoals(goalsData.data)
            }
            if (sessionsData.success && Array.isArray(sessionsData.data)) {
                const goalsList = Array.isArray(goalsData.data) ? goalsData.data : []
                const mapped = mapFocusSessionsForDisplay(sessionsData.data, goalsList)
                setFocusSessions(mapped)
                setAllSessions(mapped)
            }
            if (blocksData.success && Array.isArray(blocksData.data)) {
                setAllBlocks(blocksData.data.filter((b: { isCompleted: boolean; completedAt: string | null }) => b.isCompleted).map((b: { completedAt: string | null; date: string }) => ({
                    completedAt: b.completedAt ? new Date(b.completedAt) : null,
                    date: new Date(b.date),
                })))
            }
            if (streakData.longestStreak !== undefined) {
                setBestStreak(streakData.longestStreak || 0)
            }
        }).catch(err => {
            console.error('Error fetching data:', err)
        }).finally(() => {
            setLoading(false)
        })
    }, [])

    // Calculate goal-specific stats
    const goalStats = goals
        .filter(goal => !hideCompleted || (goal.status !== 'COMPLETED' && goal.status !== 'ARCHIVED'))
        .map(goal => ({
            name: goal.name.length > 15 ? goal.name.substring(0, 15) + '...' : goal.name,
            sessions: goal.totalSessionsCompleted,
            fullName: goal.name,
        }))

    // Focus time by goal
    const filteredSessions = getFilteredSessions(focusSessions, focusTimeRange)
    const focusTimeByGoal = filteredSessions.reduce((acc, session) => {
        const name = session.goalName || 'General'
        acc[name] = (acc[name] || 0) + session.duration
        return acc
    }, {} as Record<string, number>)

    const focusTimeChartData = Object.entries(focusTimeByGoal).map(([name, time]) => ({
        name,
        time,
        fullName: name,
    }))

    // Total focus time
    const totalFocusMinutes = filteredSessions.reduce((sum, s) => sum + s.duration, 0)
    const totalFocusHours = (totalFocusMinutes / 60).toFixed(1)

    // Recent sessions with their own range
    const recentSessions = getFilteredSessions(focusSessions, recentRange)

    return (
        <div className="space-y-8 p-2 sm:p-4 md:p-6 max-w-full overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <h2 className="text-xl font-bold text-foreground">Productivity Metrics</h2>
            </div>

            {/* Top Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sticky-note sticky-note--mint p-4 text-center">
                    <div className="text-3xl mb-1 flex justify-center"><Timer size={32} /></div>
                    <p className="text-2xl font-bold text-verdigris">{totalFocusHours}h</p>
                    <p className="text-xs text-muted-foreground">Focus Time</p>
                </div>
                <div className="sticky-note sticky-note--blue p-4 text-center">
                    <div className="text-3xl mb-1 flex justify-center"><Target size={32} /></div>
                    <p className="text-2xl font-bold text-primary">{goals.length}</p>
                    <p className="text-xs text-muted-foreground">Active Goals</p>
                </div>
                <div className="sticky-note sticky-note--pink p-4 text-center">
                    <div className="text-3xl mb-1 flex justify-center"><Flame size={32} /></div>
                    <p className="text-2xl font-bold text-ochre">
                        {bestStreak}
                    </p>
                    <p className="text-xs text-muted-foreground">Best Streak</p>
                </div>
            </div>

            {/* Activity History - Full Width */}
            <div className="notebook-section journal-card rounded-xl p-4 sm:p-6 max-w-full overflow-hidden">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><Calendar size={18} /> Activity History</h2>
                <ContributionGraph data={activityHistory} />
            </div>

            {/* Week Comparison */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="notebook-section journal-card p-4 sm:p-6 rounded-xl">
                    <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><BarChart3 size={18} /> This Week vs Last Week</h2>
                    <div className="h-[250px] w-full">
                        <ClientOnly fallback={<div className="h-full flex items-center justify-center text-muted-foreground">Loading...</div>}>
                            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={250}>
                                <BarChart data={weekComparison}>
                                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                                    <XAxis dataKey="name" fontSize={12} stroke="hsl(var(--muted-foreground))" />
                                    <YAxis fontSize={12} stroke="hsl(var(--muted-foreground))" />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '8px', border: '1px solid var(--border)', color: 'hsl(var(--foreground))' }}
                                    />
                                    <Bar dataKey="thisWeek" fill="hsl(var(--primary))" name="This Week" shape={<HandDrawnBar />} />
                                    <Bar dataKey="lastWeek" fill="hsl(var(--muted-foreground) / 0.4)" name="Last Week" shape={<HandDrawnBar />} />
                                </BarChart>
                            </ResponsiveContainer>
                        </ClientOnly>
                    </div>
                </div>

                {/* Best Productivity Days */}
                <div className="notebook-section journal-card p-4 sm:p-6 rounded-xl">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                        <h2 className="text-lg font-semibold flex items-center gap-2"><TrendingUp size={18} /> Productivity by Day</h2>
                        <RangeFilter value={dayRange} onChange={setDayRange} />
                    </div>
                    <div className="h-[250px] w-full">
                        <ClientOnly fallback={<div className="h-full flex items-center justify-center text-muted-foreground">Loading...</div>}>
                            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={250}>
                                <LineChart data={bestDayData}>
                                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                                    <XAxis dataKey="day" fontSize={12} stroke="hsl(var(--muted-foreground))" />
                                    <YAxis fontSize={12} stroke="hsl(var(--muted-foreground))" />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '8px', border: '1px solid var(--border)', color: 'hsl(var(--foreground))' }}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="productivity"
                                        stroke="hsl(var(--sage))"
                                        strokeWidth={2.5}
                                        dot={<HandDrawnDot />}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </ClientOnly>
                    </div>
                </div>
            </div>

            {/* Goal Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="notebook-section journal-card p-4 sm:p-6 rounded-xl">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                        <h2 className="text-lg font-semibold flex items-center gap-2"><Target size={18} /> Goal Sessions</h2>
                        <DrawablyButton
                            variant={hideCompleted ? 'solid' : 'outline'}
                            tone={hideCompleted ? undefined : 'neutral'}
                            onClick={() => setHideCompleted(!hideCompleted)}
                            className="text-xs px-3 py-1 cursor-pointer self-start sm:self-auto"
                        >
                            {hideCompleted ? 'Active only' : 'All goals'}
                        </DrawablyButton>
                    </div>
                    <div className="h-[250px] w-full">
                        <ClientOnly fallback={<div className="h-full flex items-center justify-center text-muted-foreground">Loading...</div>}>
                            {goalStats.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={250}>
                                    <BarChart data={goalStats} layout="vertical">
                                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                                        <XAxis type="number" fontSize={12} stroke="hsl(var(--muted-foreground))" />
                                        <YAxis dataKey="name" type="category" fontSize={10} stroke="hsl(var(--muted-foreground))" width={80} />
                                        <Tooltip
                                            contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '8px', border: '1px solid var(--border)', color: 'hsl(var(--foreground))' }}
                                            formatter={(value, name, props) => [value, `${props.payload.fullName} Sessions`]}
                                        />
                                        <Bar dataKey="sessions" fill="hsl(var(--gold))" shape={<HandDrawnBar />} />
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
                <div className="notebook-section journal-card p-4 sm:p-6 rounded-xl">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                        <h2 className="text-lg font-semibold flex items-center gap-2"><Timer size={18} /> Focus Time by Goal</h2>
                        <RangeFilter value={focusTimeRange} onChange={setFocusTimeRange} />
                    </div>
                    <div className="flex justify-center">
                        <div className="w-full max-w-[250px] aspect-square">
                            <ClientOnly fallback={<div className="h-full flex items-center justify-center text-muted-foreground">Loading...</div>}>
                                {focusTimeChartData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={250}>
                                        <PieChart>
                                            <Pie
                                                data={focusTimeChartData}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={65}
                                                outerRadius={95}
                                                paddingAngle={4}
                                                dataKey="time"
                                                label={false}
                                                isAnimationActive={true}
                                            >
                                                {focusTimeChartData.map((entry, index) => (
                                                    <Cell
                                                        key={`cell-${index}`}
                                                        fill={COLORS[index % COLORS.length]}
                                                        stroke="hsl(var(--card))"
                                                        strokeWidth={2}
                                                    />
                                                ))}
                                                <Label
                                                    content={({ viewBox }) => {
                                                        if (viewBox && 'cx' in viewBox && 'cy' in viewBox) {
                                                            const cx = viewBox.cx ?? 125
                                                            const cy = viewBox.cy ?? 125
                                                            return (
                                                                <text
                                                                    x={cx}
                                                                    y={cy}
                                                                    textAnchor="middle"
                                                                    dominantBaseline="middle"
                                                                >
                                                                    <tspan
                                                                        x={cx}
                                                                        dy="-0.3em"
                                                                        fontSize="18"
                                                                        fontWeight="700"
                                                                        fill="hsl(var(--foreground))"
                                                                    >
                                                                        {totalFocusMinutes} min
                                                                    </tspan>
                                                                    <tspan
                                                                        x={cx}
                                                                        dy="1.5em"
                                                                        fontSize="11"
                                                                        fontWeight="500"
                                                                        fill="hsl(var(--muted-foreground))"
                                                                    >
                                                                        Total Focus
                                                                    </tspan>
                                                                </text>
                                                            )
                                                        }
                                                        return null
                                                    }}
                                                />
                                            </Pie>
                                            <Tooltip
                                                contentStyle={{
                                                    backgroundColor: 'hsl(var(--card))',
                                                    borderRadius: '8px',
                                                    border: '1px solid hsl(var(--border))',
                                                    color: 'hsl(var(--foreground))',
                                                    boxShadow: 'var(--shadow-tooltip)',
                                                }}
                                                itemStyle={{ color: 'hsl(var(--foreground))' }}
                                                labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 600 }}
                                                formatter={(value, _name, props) => [`${value ?? 0} min`, props.payload.fullName || props.payload.name]}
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
            </div>

            {/* Recent Focus Sessions */}
            {recentSessions.length > 0 && (
                <div className="notebook-section journal-card p-4 sm:p-6 rounded-xl">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                        <h2 className="text-lg font-semibold flex items-center gap-2"><FileText size={18} /> Recent Focus Sessions</h2>
                        <RangeFilter value={recentRange} onChange={setRecentRange} />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {recentSessions.slice(0, 6).map((session, i) => (
                            <div
                                key={i}
                                className="bg-secondary/30 rounded-lg p-3 flex items-start justify-between gap-3"
                                data-testid="recent-session"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="font-medium text-sm" data-testid="recent-session-goal">
                                        {session.goalName || 'General Focus'}
                                    </p>
                                    {session.todoTitle && (
                                        <p className="text-xs text-verdigris truncate" data-testid="recent-session-task">
                                            ↳ {session.todoTitle}
                                        </p>
                                    )}
                                    {session.note && (
                                        <p className="text-xs text-muted-foreground italic truncate" data-testid="recent-session-note">
                                            {session.note}
                                        </p>
                                    )}
                                    <p className="text-xs text-muted-foreground">
                                        {new Date(session.completedAt).toLocaleDateString()}
                                    </p>
                                </div>
                                <span className="text-primary font-bold shrink-0">{session.duration}m</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
