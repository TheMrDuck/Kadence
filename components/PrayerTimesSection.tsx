'use client'

import { useState, useEffect } from 'react'
import { RefreshCw } from 'lucide-react'

interface PrayerTimes {
    fajr: string
    dhuhr: string
    asr: string
    maghrib: string
    isha: string
    lastUpdated: Date
}

interface PrayerTimesSectionProps {
    initialData: PrayerTimes | null
}

export default function PrayerTimesSection({ initialData }: PrayerTimesSectionProps) {
    const [prayerTimes, setPrayerTimes] = useState<PrayerTimes | null>(initialData)
    const [refreshing, setRefreshing] = useState(false)

    useEffect(() => {
        if (!prayerTimes) {
            fetchPrayerTimes()
        }
    }, [])

    const fetchPrayerTimes = async () => {
        try {
            const response = await fetch('/api/prayer-times', { method: 'POST' })
            const data = await response.json()
            if (data.success) {
                setPrayerTimes(data.data)
            }
        } catch (error) {
            console.error('Error fetching prayer times:', error)
        }
    }

    const handleRefresh = async () => {
        setRefreshing(true)
        await fetchPrayerTimes()
        setRefreshing(false)
    }

    const prayers = [
        { name: 'Fajr', time: prayerTimes?.fajr || '--:--' },
        { name: 'Dhuhr', time: prayerTimes?.dhuhr || '--:--' },
        { name: 'Asr', time: prayerTimes?.asr || '--:--' },
        { name: 'Maghrib', time: prayerTimes?.maghrib || '--:--' },
        { name: 'Isha', time: prayerTimes?.isha || '--:--' },
    ]

    return (
        <div>
            <div className="flex justify-end mb-2">
                <button
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="text-muted-foreground hover:text-foreground transition-colors p-1 disabled:opacity-50"
                >
                    <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
                </button>
            </div>

            <div className="space-y-0">
                {prayers.map((prayer) => (
                    <div
                        key={prayer.name}
                        className="flex items-center justify-between py-2 border-b border-border/30 last:border-0"
                    >
                        <span className="text-sm text-foreground">{prayer.name}</span>
                        <span className="text-sm tabular-mono text-foreground">{prayer.time}</span>
                    </div>
                ))}
            </div>

            {prayerTimes?.lastUpdated && (
                <p className="text-muted-foreground text-xs mt-3 tabular-mono">
                    {new Date(prayerTimes.lastUpdated).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </p>
            )}
        </div>
    )
}
