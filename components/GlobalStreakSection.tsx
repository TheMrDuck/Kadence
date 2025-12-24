'use client'

import { useEffect, useState } from 'react'
import { GlobalStreakSummary } from '@/types'

export default function GlobalStreakSection() {
    const [globalStreak, setGlobalStreak] = useState<GlobalStreakSummary | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchGlobalStreak()
        // Refresh every 30 seconds
        const interval = setInterval(fetchGlobalStreak, 30000)
        return () => clearInterval(interval)
    }, [])

    const fetchGlobalStreak = async () => {
        try {
            const response = await fetch('/api/global-streak?userId=default-user')
            const data = await response.json()
            if (data.success) {
                setGlobalStreak(data.data)
            }
        } catch (error) {
            console.error('Error fetching global streak:', error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return (
            <div className="bg-gradient-to-r from-orange-500/20 to-red-500/20 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border-2 border-orange-400/50 animate-pulse">
                <div className="h-12 bg-white/20 rounded w-1/2 mx-auto"></div>
            </div>
        )
    }

    if (!globalStreak) {
        return null
    }

    const streakMilestone = globalStreak.currentStreak >= 30

    return (
        <div className={`bg-gradient-to-r from-orange-500/20 to-red-500/20 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border-2 animate-slide-up ${streakMilestone ? 'border-yellow-400/70 shadow-yellow-500/30' : 'border-orange-400/50'
            }`}>
            <div className="text-center">
                <h2 className="text-3xl font-bold text-white mb-2 flex items-center justify-center gap-3">
                    <span className="text-5xl animate-pulse-slow">🔥</span>
                    Global Streak
                    {streakMilestone && <span className="text-5xl animate-pulse-slow">🏆</span>}
                </h2>

                <div className="flex justify-center items-baseline gap-4 mb-6">
                    <div>
                        <p className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-red-400">
                            {globalStreak.currentStreak}
                        </p>
                        <p className="text-gray-300 text-sm mt-1">Current Streak</p>
                    </div>
                    <div className="text-left">
                        <p className="text-3xl font-bold text-orange-300">
                            {globalStreak.longestStreak}
                        </p>
                        <p className="text-gray-400 text-xs">Longest</p>
                    </div>
                </div>

                {streakMilestone && (
                    <div className="mb-6 p-4 bg-yellow-500/20 border border-yellow-400/50 rounded-xl">
                        <p className="text-yellow-300 font-bold text-lg">
                            🎉 Congratulations! 30-Day Streak Milestone! 🎉
                        </p>
                    </div>
                )}

                <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-white/10 p-4 rounded-xl border border-white/20">
                        <p className="text-4xl font-bold text-white">
                            {globalStreak.activitiesCompleted}
                        </p>
                        <p className="text-gray-300 text-sm mt-1">Completed Today</p>
                    </div>
                    <div className="bg-white/10 p-4 rounded-xl border border-white/20">
                        <p className="text-4xl font-bold text-white">
                            {globalStreak.totalActivities}
                        </p>
                        <p className="text-gray-300 text-sm mt-1">Total Activities</p>
                    </div>
                </div>

                {/* Weekly Summary */}
                {globalStreak.weeklySummary && globalStreak.weeklySummary.length > 0 && (
                    <div className="mt-6 pt-6 border-t border-white/20">
                        <h3 className="text-white font-semibold mb-3">This Week</h3>
                        <div className="flex justify-center gap-2">
                            {globalStreak.weeklySummary.map((day, index) => (
                                <div
                                    key={index}
                                    className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-semibold ${day.completed
                                            ? 'bg-green-500/30 text-green-300 border border-green-400/50'
                                            : 'bg-gray-700/30 text-gray-400 border border-gray-600/50'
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
