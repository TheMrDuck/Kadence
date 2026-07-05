'use client'

import { useState, useEffect } from 'react'
import { RefreshCw, Moon, Sun, CloudSun, Sunset, MoonStar } from 'lucide-react'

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

const prayerIcons = {
    fajr: Moon,
    dhuhr: Sun,
    asr: CloudSun,
    maghrib: Sunset,
    isha: MoonStar,
}

export default function PrayerTimesSection({ initialData }: PrayerTimesSectionProps) {
    const [prayerTimes, setPrayerTimes] = useState<PrayerTimes | null>(initialData)
    const [refreshing, setRefreshing] = useState(false)

    useEffect(() => {
        if (!prayerTimes) {
            fetchPrayerTimes()
        }
    }, [prayerTimes])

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
        { name: 'Fajr', time: prayerTimes?.fajr || '--:--', icon: prayerIcons.fajr },
        { name: 'Dhuhr', time: prayerTimes?.dhuhr || '--:--', icon: prayerIcons.dhuhr },
        { name: 'Asr', time: prayerTimes?.asr || '--:--', icon: prayerIcons.asr },
        { name: 'Maghrib', time: prayerTimes?.maghrib || '--:--', icon: prayerIcons.maghrib },
        { name: 'Isha', time: prayerTimes?.isha || '--:--', icon: prayerIcons.isha },
    ]

    return (
        <div>
            <div className="flex justify-between items-center mb-3">
                <span className="text-[10px] text-foreground/60 tabular-mono uppercase tracking-wider">
                    Prayer Times
                </span>
                <button
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="text-muted-foreground/40 hover:text-foreground transition-colors touch-target-sm disabled:opacity-50"
                    aria-label="Refresh prayer times"
                >
                    <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
                </button>
            </div>

            <div className="space-y-0">
                {prayers.map((prayer) => {
                    const Icon = prayer.icon
                    return (
                        <div
                            key={prayer.name}
                            className="flex items-center justify-between py-2 border-b border-border/20 last:border-0 group"
                        >
                            <div className="flex items-center gap-2.5">
                                <Icon size={12} className="text-muted-foreground/30 group-hover:text-muted-foreground/50 transition-colors" />
                                <span className="text-xs text-foreground/70">{prayer.name}</span>
                            </div>
                            <span className="text-xs tabular-mono text-muted-foreground/60">{prayer.time}</span>
                        </div>
                    )
                })}
            </div>

            {prayerTimes?.lastUpdated && (
                <p className="text-[10px] text-muted-foreground/40 mt-2 tabular-mono">
                    {new Date(prayerTimes.lastUpdated).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </p>
            )}
        </div>
    )
}
