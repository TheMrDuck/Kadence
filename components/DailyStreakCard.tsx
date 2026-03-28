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

export function DailyStreakCard({ userId = 'default-user' }: DailyStreakCardProps) {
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
    }, [userId])

    if (loading) {
        return (
            <div className="bg-card rounded-xl border border-border p-4 animate-pulse">
                <div className="h-16 bg-muted rounded-lg"></div>
            </div>
        )
    }

    const progress = todayProgress?.completionRate || 0
    const isComplete = progress >= 1

    return (
        <div className="bg-card rounded-xl border border-border p-4">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <span className="text-2xl">{streak?.currentStreak && streak.currentStreak > 0 ? '🔥' : '💤'}</span>
                    <div>
                        <p className="text-lg font-bold">
                            {streak?.currentStreak || 0} day streak
                        </p>
                        <p className="text-xs text-muted-foreground">
                            Best: {streak?.longestStreak || 0} days
                        </p>
                    </div>
                </div>
                {isComplete && (
                    <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="text-green-500 text-sm font-medium"
                    >
                        ✓ Complete!
                    </motion.div>
                )}
            </div>

            {/* Progress bar */}
            <div className="space-y-2">
                <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                        Today&apos;s progress
                    </span>
                    <span className="font-medium">
                        {todayProgress?.tasksCompleted || 0} / {todayProgress?.totalTasks || 0}
                    </span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                    <motion.div
                        className={`h-full rounded-full ${
                            isComplete 
                                ? 'bg-green-500' 
                                : progress >= 0.5 
                                    ? 'bg-amber-500' 
                                    : 'bg-primary'
                        }`}
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(progress * 100, 100)}%` }}
                        transition={{ duration: 0.5, ease: 'easeOut' }}
                    />
                </div>
                <p className="text-xs text-muted-foreground text-center">
                    {isComplete 
                        ? 'Great job! You completed your daily plan.' 
                        : `${Math.round(progress * 100)}% complete - keep going!`
                    }
                </p>
            </div>
        </div>
    )
}
