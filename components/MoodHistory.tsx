'use client'

import { useState, useEffect } from 'react'
import { MOODS } from './MoodSelector'

interface MoodEntry {
    id: string
    mood: number
    note: string | null
    energyLevel: number | null
    date: string
}

interface MoodHistoryProps {
    days?: number
}

export default function MoodHistory({ days = 30 }: MoodHistoryProps) {
    const [entries, setEntries] = useState<MoodEntry[]>([])
    const [averageMood, setAverageMood] = useState(0)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        loadMoodData()
    }, [days])

    const loadMoodData = async () => {
        try {
            const response = await fetch(`/api/moods?days=${days}`)
            const data = await response.json()
            
            if (data.success) {
                setEntries(data.data.entries)
                setAverageMood(data.data.averageMood)
            }
        } catch (error) {
            console.error('Error loading mood data:', error)
        } finally {
            setLoading(false)
        }
    }

    const getMoodData = (moodValue: number) => {
        return MOODS.find(m => m.value === moodValue) || MOODS[2]
    }

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr)
        const today = new Date()
        const yesterday = new Date(today)
        yesterday.setDate(yesterday.getDate() - 1)

        if (dateStr === today.toISOString().split('T')[0]) {
            return 'Today'
        }
        if (dateStr === yesterday.toISOString().split('T')[0]) {
            return 'Yesterday'
        }
        return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
    }

    const getAverageLabel = (avg: number) => {
        if (avg === 0) return 'No data'
        if (avg < 1.5) return 'Terrible'
        if (avg < 2.5) return 'Bad'
        if (avg < 3.5) return 'Okay'
        if (avg < 4.5) return 'Good'
        return 'Great'
    }

    if (loading) {
        return (
            <div className="bg-card rounded-2xl p-5 border border-border">
                <div className="animate-pulse space-y-3">
                    <div className="h-6 bg-secondary rounded w-1/3"></div>
                    <div className="h-20 bg-secondary rounded"></div>
                    <div className="h-10 bg-secondary rounded"></div>
                </div>
            </div>
        )
    }

    return (
        <div className="bg-card rounded-2xl p-5 border border-border">
            <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-lg flex items-center gap-2">
                    <span>🧠</span> Mood Tracker
                </h3>
                <span className="text-xs text-muted-foreground">Last {days} days</span>
            </div>

            {/* Average Mood */}
            <div className="bg-secondary/50 rounded-xl p-4 mb-4 text-center">
                <p className="text-sm text-muted-foreground mb-1">Average Mood</p>
                <div className="flex items-center justify-center gap-2">
                    {averageMood > 0 && (
                        <span className="text-3xl">{getMoodData(Math.round(averageMood)).emoji}</span>
                    )}
                    <span className="text-2xl font-bold">
                        {averageMood > 0 ? averageMood.toFixed(1) : '—'}
                    </span>
                    <span className="text-sm text-muted-foreground">
                        {averageMood > 0 && `(${getAverageLabel(averageMood)})`}
                    </span>
                </div>
            </div>

            {/* Recent Entries */}
            {entries.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground">
                    <span className="text-4xl mb-2 block">📊</span>
                    <p className="text-sm">No mood entries yet</p>
                    <p className="text-xs">Start tracking your mood in Daily Check-in!</p>
                </div>
            ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                    {entries.slice(0, 14).map((entry) => {
                        const moodData = getMoodData(entry.mood)
                        return (
                            <div
                                key={entry.id}
                                className="flex items-center justify-between p-2 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors"
                            >
                                <div className="flex items-center gap-2">
                                    <span className="text-xl">{moodData.emoji}</span>
                                    <span className="text-sm">{formatDate(entry.date.split('T')[0])}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    {entry.note && (
                                        <span className="text-xs text-muted-foreground max-w-32 truncate">
                                            {entry.note}
                                        </span>
                                    )}
                                    {entry.energyLevel && (
                                        <span className="text-xs bg-primary/20 px-2 py-0.5 rounded-full">
                                            ⚡ {entry.energyLevel}
                                        </span>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {/* Mood Distribution */}
            {entries.length > 0 && (
                <div className="mt-4 pt-4 border-t border-border">
                    <p className="text-xs text-muted-foreground mb-2">Mood Distribution</p>
                    <div className="flex gap-1">
                        {MOODS.map((mood) => {
                            const count = entries.filter(e => e.mood === mood.value).length
                            const percentage = entries.length > 0 ? (count / entries.length) * 100 : 0
                            return (
                                <div
                                    key={mood.value}
                                    className="flex-1 flex flex-col items-center"
                                    title={`${mood.label}: ${count} days (${percentage.toFixed(0)}%)`}
                                >
                                    <div
                                        className={`w-full rounded-t ${mood.color}`}
                                        style={{ height: `${Math.max(percentage, 5)}%` }}
                                    ></div>
                                    <span className="text-xs mt-1">{mood.emoji}</span>
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}
        </div>
    )
}
