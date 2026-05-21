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

    useEffect(() => { loadMoodData() }, [days])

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

    const getMoodData = (moodValue: number) => MOODS.find(m => m.value === moodValue) || MOODS[2]

    if (loading) return <div className="animate-pulse h-20 bg-muted/50 rounded-md" />

    return (
        <div>
            {averageMood > 0 && (
                <div className="flex items-center gap-2 mb-3">
                    <span className="text-lg">{getMoodData(Math.round(averageMood)).emoji}</span>
                    <span className="text-sm tabular-mono text-foreground">{averageMood.toFixed(1)}</span>
                    <span className="text-xs text-muted-foreground">avg</span>
                </div>
            )}

            {entries.length === 0 ? (
                <p className="text-xs text-muted-foreground">No entries yet</p>
            ) : (
                <div className="space-y-0">
                    {entries.slice(0, 7).map((entry) => {
                        const moodData = getMoodData(entry.mood)
                        const date = new Date(entry.date.split('T')[0])
                        return (
                            <div key={entry.id} className="flex items-center justify-between py-1.5 border-b border-border/30 last:border-0">
                                <div className="flex items-center gap-2">
                                    <span className="text-sm">{moodData.emoji}</span>
                                    <span className="text-xs text-muted-foreground tabular-mono">
                                        {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                    </span>
                                </div>
                                {entry.energyLevel && (
                                    <span className="text-xs text-muted-foreground tabular-mono">⚡{entry.energyLevel}</span>
                                )}
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
