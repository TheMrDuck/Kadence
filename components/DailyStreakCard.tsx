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

export function DailyStreakCard({ userId }: DailyStreakCardProps) {
    const [streak, setStreak] = useState<DailyStreakData | null>(null)
    const [todayProgress, setTodayProgress] = useState<TodayProgress | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchStreak() {
            try {
                const res = await fetch(`/api/daily-streak?type=status`)
                if (res.ok) {
                    const data = await res.json()
                    setStreak(data.dailyStreak)
                    setTodayProgress(data.todayProgress)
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
            <div className="animate-pulse">
                <div className="h-20 bg-muted/50 rounded-md"></div>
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

    return (
        <div className="flex items-center gap-6">
            {/* Streak Number */}
            <div className="flex-shrink-0 text-center">
                <div className={`font-serif text-5xl tabular-mono ${currentStreak > 0 ? 'fire-glow text-primary' : 'text-muted-foreground'}`}>
                    {currentStreak}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                    {currentStreak === 1 ? 'day' : 'days'}
                </p>
            </div>

            {/* Divider */}
            <div className="w-px h-12 bg-border" />

            {/* Progress */}
            <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between mb-2">
                    <span className="text-sm text-muted-foreground">Today</span>
                    <span className="font-mono text-sm tabular-mono text-foreground">
                        {todayProgress?.tasksCompleted || 0}<span className="text-muted-foreground">/{todayProgress?.totalTasks || 0}</span>
                    </span>
                </div>

                {/* Progress bar — ink fill style */}
                <div className="h-2 bg-muted/50 rounded-full overflow-hidden" role="progressbar" aria-valuenow={displayPercentage} aria-valuemin={0} aria-valuemax={100} aria-label="Today's progress">
                    <motion.div
                        className="h-full rounded-full ink-fill"
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(displayPercentage, 100)}%` }}
                        transition={{ duration: 0.6, ease: 'easeOut' }}
                    />
                </div>

                <div className="flex items-center justify-between mt-2">
                    <p className="text-xs text-muted-foreground">
                        {isComplete && todayProgress?.totalTasks
                            ? 'All done.'
                            : todayProgress?.totalTasks
                                ? `${displayPercentage}%`
                                : 'No tasks yet'}
                    </p>
                    {longestStreak > 0 && (
                        <p className="text-xs text-muted-foreground">
                            Best: {longestStreak}
                        </p>
                    )}
                </div>
            </div>

            {/* Complete Badge */}
            {isComplete && (
                <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                    className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center"
                >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M2 7L5.5 10.5L12 3.5" stroke="hsl(var(--primary))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                </motion.div>
            )}
        </div>
    )
}
