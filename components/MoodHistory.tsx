'use client'

import { useState, useEffect, useCallback, memo } from 'react'
import { MOODS } from './MoodSelector'
import { Smile } from 'lucide-react'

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

const MoodHistory = memo(function MoodHistory({ days = 30 }: MoodHistoryProps) {
    const [entries, setEntries] = useState<MoodEntry[]>([])
    const [averageMood, setAverageMood] = useState(0)
    const [loading, setLoading] = useState(true)

    const loadMoodData = useCallback(async () => {
        try {
            const response = await fetch(`/api/moods?days=${days}`)
            const data = await response.json()
            if (data.success) {
                setEntries(data.data.entries)
                setAverageMood(data.data.averageMood)
            }
        } catch {
            // Ignore
        } finally {
            setLoading(false)
        }
    }, [days])

    useEffect(() => { loadMoodData() }, [days, loadMoodData])

    const getMoodData = (moodValue: number) => MOODS.find(m => m.value === moodValue) || MOODS[2]

    if (loading) return <div className="animate-pulse h-20 bg-muted/30 rounded-md" />

    return (
        <div>
            {averageMood > 0 && (
                <div className="flex items-center gap-2 mb-3">
                    <Smile size={14} className="text-muted-foreground/40" />
                    <span className="text-sm tabular-mono text-foreground/80">{averageMood.toFixed(1)}</span>
                    <span className="text-[10px] md:text-sm text-muted-foreground/50">avg</span>
                </div>
            )}

            {entries.length === 0 ? (
                <p className="text-xs text-muted-foreground/50">No entries yet</p>
            ) : (
                <div className="space-y-0">
                    {entries.slice(0, 7).map((entry) => {
                        const moodData = getMoodData(entry.mood)
                        const date = new Date(entry.date.split('T')[0])
                        return (
                            <div key={entry.id} className="flex items-center justify-between py-1.5 border-b border-border/20 last:border-0">
                                <div className="flex items-center gap-2">
                                    <span className="text-sm">{(() => { const Icon = moodData.icon; return <Icon size={16} />; })()}</span>
                                    <span className="text-[10px] md:text-sm text-muted-foreground/50 tabular-mono">
                                        {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                    </span>
                                </div>
                                {entry.energyLevel && (
                                    <span className="text-[10px] md:text-sm text-muted-foreground/40 tabular-mono">{entry.energyLevel}</span>
                                )}
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
})

export default MoodHistory
