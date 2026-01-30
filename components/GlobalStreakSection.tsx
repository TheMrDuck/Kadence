'use client'

import { GlobalStreakSummary } from '@/types'

interface GlobalStreakSectionProps {
    initialData: GlobalStreakSummary | null
}

export default function GlobalStreakSection({ initialData }: GlobalStreakSectionProps) {
    // If we wanted to add client-side refreshing later, we could use SWR here with `initialData` fallback.
    // For now, static server data is fine and much faster.
    const globalStreak = initialData

    if (!globalStreak) {
        return null
    }

    const streakMilestone = globalStreak.currentStreak >= 30

    return (
        <div className={`bg-card rounded-2xl p-8 shadow-md border-2 animate-slide-up ${streakMilestone ? 'border-yellow-400 shadow-yellow-500/10' : 'border-border'
            }`}>
            <div className="text-center">
                <h2 className="text-3xl font-bold text-foreground mb-2 flex items-center justify-center gap-3">
                    <span className="text-5xl animate-pulse-slow">🔥</span>
                    Global Streak
                    {streakMilestone && <span className="text-5xl animate-pulse-slow">🏆</span>}
                </h2>

                <div className="flex justify-center items-baseline gap-4 mb-6">
                    <div>
                        <p className="text-7xl font-black text-primary">
                            {globalStreak.currentStreak}
                        </p>
                        <p className="text-muted-foreground text-sm mt-1">Current Streak</p>
                    </div>
                    <div className="text-left">
                        <p className="text-3xl font-bold text-secondary-foreground">
                            {globalStreak.longestStreak}
                        </p>
                        <p className="text-muted-foreground text-xs">Longest</p>
                    </div>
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
