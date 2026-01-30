'use client'

import { GlobalStreakSummary } from '@/types'

interface GlobalStreakSectionProps {
    initialData: GlobalStreakSummary | null
}

import confetti from 'canvas-confetti'
import { useEffect, useRef } from 'react'

export default function GlobalStreakSection({ initialData }: GlobalStreakSectionProps) {
    const globalStreak = initialData
    const confettifired = useRef(false)

    useEffect(() => {
        if (globalStreak &&
            globalStreak.activitiesCompleted === globalStreak.totalActivities &&
            globalStreak.totalActivities > 0 &&
            !confettifired.current
        ) {
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 }
            })
            confettifired.current = true
        }
    }, [globalStreak])

    if (!globalStreak) {
        return null
    }

    const streakMilestone = globalStreak.currentStreak >= 30
    // XP Progress Calculation
    const xpProgress = ((globalStreak.xp % 500) / 500) * 100

    return (
        <div className={`bg-card rounded-2xl p-4 md:p-8 shadow-md border-2 animate-slide-up relative overflow-hidden ${streakMilestone ? 'border-yellow-400 shadow-yellow-500/10' : 'border-border'
            }`}>

            {/* Level Badge */}
            <div className="flex justify-center md:absolute md:top-4 md:right-4 mb-4 md:mb-0">
                <div className="bg-primary/10 border border-primary/20 rounded-full px-3 py-1 md:px-4 md:py-1">
                    <p className="text-primary font-bold text-xs md:text-sm">Level {globalStreak.level || 1}</p>
                </div>
            </div>

            <div className="text-center">
                <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2 flex items-center justify-center gap-3">
                    <span className="text-4xl md:text-5xl animate-pulse-slow">🔥</span>
                    Global Streak
                    {streakMilestone && <span className="text-4xl md:text-5xl animate-pulse-slow">🏆</span>}
                </h2>

                <div className="flex justify-center items-baseline gap-4 mb-6">
                    <div>
                        <p className="text-5xl md:text-7xl font-black text-primary">
                            {globalStreak.currentStreak}
                        </p>
                        <p className="text-muted-foreground text-xs md:text-sm mt-1">Current Streak</p>
                    </div>
                    <div className="text-left">
                        <p className="text-3xl font-bold text-secondary-foreground">
                            {globalStreak.longestStreak}
                        </p>
                        <p className="text-muted-foreground text-xs">Longest</p>
                    </div>
                </div>

                {/* XP Progress Bar */}
                <div className="max-w-md mx-auto mb-8">
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                        <span>{globalStreak.xp} XP</span>
                        <span>{globalStreak.nextLevelXp} XP (Next Lvl)</span>
                    </div>
                    <div className="h-3 w-full bg-secondary rounded-full overflow-hidden border border-border">
                        <div
                            className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-1000"
                            style={{ width: `${xpProgress}%` }}
                        />
                    </div>
                    <p className="text-xs text-center mt-1 text-muted-foreground">
                        {Math.floor(500 - (globalStreak.xp % 500))} XP to Level {globalStreak.level + 1}
                    </p>
                </div>

                {streakMilestone && (
                    <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 dark:bg-yellow-900/10 dark:border-yellow-700/30 rounded-xl">
                        <p className="text-yellow-600 dark:text-yellow-400 font-bold text-lg">
                            🎉 Congratulations! 30-Day Streak Milestone! 🎉
                        </p>
                    </div>
                )}

                <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-secondary p-4 rounded-xl border border-secondary">
                        <p className="text-4xl font-bold text-foreground">
                            {globalStreak.activitiesCompleted}
                        </p>
                        <p className="text-muted-foreground text-sm mt-1">Completed Today</p>
                    </div>
                    <div className="bg-secondary p-4 rounded-xl border border-secondary">
                        <p className="text-4xl font-bold text-foreground">
                            {globalStreak.totalActivities}
                        </p>
                        <p className="text-muted-foreground text-sm mt-1">Total Activities</p>
                    </div>
                </div>

                {/* Weekly Summary */}
                {globalStreak.weeklySummary && globalStreak.weeklySummary.length > 0 && (
                    <div className="mt-6 pt-6 border-t border-border">
                        <h3 className="text-card-foreground font-semibold mb-3">This Week</h3>
                        <div className="flex justify-center gap-2">
                            {globalStreak.weeklySummary.map((day, index) => (
                                <div
                                    key={index}
                                    className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-semibold ${day.completed
                                        ? 'bg-primary text-primary-foreground'
                                        : 'bg-muted text-muted-foreground'
                                        }`}
                                    title={day.day}
                                >
                                    {day.day.substring(0, 3)}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
