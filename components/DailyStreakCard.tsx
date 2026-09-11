'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

interface DailyStreakData {
    currentStreak: number
    longestStreak: number
    lastActiveDate: string | null
    streakActiveToday: boolean
}

interface TodayProgress {
    tasksCompleted: number
    totalTasks: number
    completionRate: number
}

interface DailyStreakCardProps {
    userId?: string
}

function LivingJournalFlame({
    learningStreak,
    checkInStreak
}: {
    learningStreak: number;
    checkInStreak: number;
}) {
    const isLearningActive = learningStreak > 0
    const isCheckInActive = checkInStreak > 0
    const hasHarmony = isLearningActive && isCheckInActive

    let learningLevel = 0
    if (isLearningActive) {
        learningLevel = 1
        if (learningStreak >= 7) learningLevel = 2
        if (learningStreak >= 30) learningLevel = 3
        if (learningStreak >= 100) learningLevel = 4
    }

    let checkInLevel = 0
    if (isCheckInActive) {
        checkInLevel = 1
        if (checkInStreak >= 7) checkInLevel = 2
        if (checkInStreak >= 30) checkInLevel = 3
        if (checkInStreak >= 100) checkInLevel = 4
    }

    const learningColorMap = {
        0: 'hsl(var(--paper-40))',
        1: 'hsl(var(--sienna-light))',
        2: 'hsl(var(--sienna))',
        3: 'hsl(var(--sienna-hover))',
        4: 'hsl(var(--sienna-hover))',
    }

    const checkInColorMap = {
        0: 'transparent',
        1: 'hsl(var(--ochre) / 0.6)',
        2: 'hsl(var(--ochre) / 0.75)',
        3: 'hsl(var(--ochre))',
        4: 'hsl(var(--sienna))',
    }

    const outerColor = learningColorMap[learningLevel as keyof typeof learningColorMap] || learningColorMap[0]
    const innerColor = checkInColorMap[checkInLevel as keyof typeof checkInColorMap] || checkInColorMap[0]

    return (
        <div className="relative flex items-center justify-center">
            {hasHarmony && (
                <div
                    className="absolute rounded-full blur-xl animate-pulse bg-gradient-to-br from-ochre/20 to-primary/20"
                    style={{ width: '44px', height: '44px', top: '-4px', left: '-4px' }}
                />
            )}
            {!hasHarmony && isLearningActive && (
                <div
                    className="absolute rounded-full blur-xl opacity-75 bg-primary/15"
                    style={{ width: '36px', height: '36px', top: '-2px', left: '-2px' }}
                />
            )}

            <svg
                width="40"
                height="40"
                viewBox="0 0 100 100"
                fill="none"
                className={`relative z-10 transition-transform duration-500 active:scale-95 ${isLearningActive ? 'animate-pulse' : ''}`}
            >
                <path
                    d="M50,12 C55,28 72,44 72,62 C72,78 59,86 50,86 C41,86 28,78 28,62 C28,44 45,28 50,12 Z"
                    fill={outerColor}
                    opacity={isLearningActive ? "0.85" : "0.3"}
                    className="origin-bottom transition-opacity duration-700"
                    style={{ transformOrigin: '50px 86px' }}
                />
                {isCheckInActive && (
                    <path
                        d="M50,30 C53,40 64,50 64,65 C64,75 56,79 50,79 C44,79 36,75 36,65 C36,50 47,40 50,30 Z"
                        fill={innerColor}
                        opacity="0.9"
                        className="origin-bottom transition-opacity duration-500"
                        style={{ transformOrigin: '50px 79px' }}
                    />
                )}
                {hasHarmony && (
                    <path
                        d="M50,46 C52,53 56,59 56,66 C56,71 53,73 50,73 C47,73 44,71 44,66 C44,59 48,53 50,46 Z"
                        fill="hsl(var(--ochre))"
                        className="origin-bottom transition-opacity duration-300"
                        style={{ transformOrigin: '50px 73px' }}
                    />
                )}
                {hasHarmony && (
                    <>
                        <circle cx="24" cy="46" r="2" fill="hsl(var(--sienna))" className="animate-pulse" style={{ animationDelay: '0.2s', animationDuration: '2s' }} />
                        <circle cx="76" cy="50" r="1.5" fill="hsl(var(--sienna-light))" className="animate-pulse" style={{ animationDelay: '0.5s', animationDuration: '2.5s' }} />
                        <circle cx="50" cy="20" r="1" fill="hsl(var(--ochre))" className="animate-pulse" style={{ animationDelay: '0.8s', animationDuration: '1.8s' }} />
                    </>
                )}
            </svg>
        </div>
    )
}

export function DailyStreakCard({ userId }: DailyStreakCardProps) {
    const [streak, setStreak] = useState<DailyStreakData | null>(null)
    const [checkInStreak, setCheckInStreak] = useState<number>(0)
    const [todayProgress, setTodayProgress] = useState<TodayProgress | null>(null)
    const [recentCompletions, setRecentCompletions] = useState<any[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchStreak() {
            try {
                const res = await fetch(`/api/daily-streak?type=status`)
                if (res.ok) {
                    const data = await res.json()
                    setStreak(data.dailyStreak)
                    setCheckInStreak(data.checkInStreak || 0)
                    setTodayProgress(data.todayProgress)
                    setRecentCompletions(data.recentCompletions || [])
                }
            } catch (error) {
                console.error('Failed to fetch streak:', error)
            } finally {
                setLoading(false)
            }
        }

        fetchStreak()

        const handleRefresh = () => fetchStreak()
        window.addEventListener('blockCompleted', handleRefresh)
        window.addEventListener('streakRefresh', handleRefresh)
        return () => {
            window.removeEventListener('blockCompleted', handleRefresh)
            window.removeEventListener('streakRefresh', handleRefresh)
        }
    }, [userId])

    if (loading) {
        return (
            <div className="animate-pulse flex items-center gap-3">
                <div className="w-10 h-10 bg-muted/50 rounded-full" />
                <div className="flex-1 space-y-2">
                    <div className="h-3 bg-muted/50 rounded w-1/3" />
                    <div className="h-1.5 bg-muted/50 rounded w-full" />
                </div>
            </div>
        )
    }

    const progress = todayProgress?.totalTasks && todayProgress.totalTasks > 0
        ? todayProgress.completionRate
        : 0
    const isComplete = progress >= 0.99
    const currentStreak = streak?.currentStreak || 0
    const longestStreak = streak?.longestStreak || 0
    const displayPercentage = todayProgress?.totalTasks && todayProgress.totalTasks > 0
        ? Math.round(progress * 100)
        : 0

    const last7Days = Array.from({ length: 7 }, (_, i) => {
        const date = new Date()
        date.setDate(date.getDate() - (6 - i))
        const dateStr = date.toISOString().split('T')[0]
        const completion = recentCompletions.find(c => c.date === dateStr)
        return {
            date: dateStr,
            dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
            dayNum: date.getDate(),
            rate: completion ? completion.completionRate : 0,
            tasksCompleted: completion ? completion.tasksCompleted : 0,
            totalTasks: completion ? completion.totalTasks : 0,
            isToday: i === 6,
        }
    })

    return (
        <div className="space-y-3">
            {/* Top Row: Flame + Progress */}
            <div className="flex items-center gap-3">
                <div className="flex-shrink-0 flex flex-col items-center">
                    <LivingJournalFlame learningStreak={currentStreak} checkInStreak={checkInStreak} />
                    <div className="text-center mt-0.5">
                        <span className={`font-display text-xl font-bold tracking-tight tabular-mono leading-none ${currentStreak > 0 ? 'text-primary' : 'text-foreground/70'}`}>
                            {currentStreak}
                        </span>
                        <p className="text-nano text-foreground/60 font-medium uppercase tracking-wider leading-none">
                            {currentStreak === 1 ? 'day' : 'days'}
                        </p>
                    </div>
                </div>

                <div className="w-px h-10 bg-border/30" />

                <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between mb-1">
                        <span className="text-micro text-muted-foreground">Today</span>
                        <span className="text-micro tabular-mono text-foreground/80">
                            {todayProgress?.tasksCompleted || 0}/{todayProgress?.totalTasks || 0}
                        </span>
                    </div>
                    <div className="progress-bar">
                        <motion.div
                            className="progress-bar-fill"
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(displayPercentage, 100)}%` }}
                            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                        />
                    </div>
                    <div className="flex items-center justify-between mt-1">
                        <p className="text-nano text-foreground/60">
                            {isComplete ? 'Complete' : todayProgress?.totalTasks ? `${displayPercentage}%` : 'No tasks yet'}
                        </p>
                        {longestStreak > 0 && (
                            <p className="text-nano text-foreground/50 tabular-mono">Best: {longestStreak}d</p>
                        )}
                    </div>
                </div>

                {isComplete && (
                    <motion.div
                        initial={{ scale: 0, rotate: -15 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                        className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center"
                    >
                        <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                            <path d="M2 7L5.5 10.5L12 3.5" stroke="hsl(var(--primary))" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                    </motion.div>
                )}
            </div>

            {/* 7-Day Heatmap */}
            <div className="border-t border-border/20 pt-2">
                <div className="grid grid-cols-7 gap-1">
                    {last7Days.map((day) => {
                        const hasActivity = day.totalTasks > 0
                        const rate = day.rate
                        let circleBg = 'bg-muted/10 border border-border/10 text-muted-foreground/30'
                        if (hasActivity) {
                            if (rate >= 0.99) circleBg = 'bg-primary text-primary-foreground shadow-resting shadow-primary/20'
                            else if (rate >= 0.5) circleBg = 'bg-primary/50 text-primary-foreground border border-primary/20'
                            else if (rate > 0) circleBg = 'bg-primary/20 text-primary border border-primary/10'
                        }
                        return (
                            <div key={day.date} className="flex flex-col items-center gap-0.5">
                                <span className="text-nano text-foreground/50 font-medium uppercase leading-none">
                                    {day.dayName.charAt(0)}
                                </span>
                                <div
                                    className={`relative w-6 h-6 rounded-full flex items-center justify-center text-nano font-bold transition-colors ${circleBg} ${
                                        day.isToday ? 'ring-1.5 ring-primary/30 ring-offset-1 ring-offset-background' : ''
                                    }`}
                                    title={hasActivity ? `${day.tasksCompleted}/${day.totalTasks} (${Math.round(rate * 100)}%)` : 'No tasks'}
                                >
                                    <span className="tabular-mono">{day.dayNum}</span>
                                    {day.isToday && (
                                        <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-primary rounded-full ring-1 ring-background" />
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}
