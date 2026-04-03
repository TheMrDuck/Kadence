'use client'

import { useState, useEffect } from 'react'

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
            const response = await fetch('/api/prayer-times', {
                method: 'POST',
            })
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
        { name: 'Fajr', time: prayerTimes?.fajr || '--:--', icon: '🌅' },
        { name: 'Dhuhr', time: prayerTimes?.dhuhr || '--:--', icon: '☀️' },
        { name: 'Asr', time: prayerTimes?.asr || '--:--', icon: '🌤️' },
        { name: 'Maghrib', time: prayerTimes?.maghrib || '--:--', icon: '🌆' },
        { name: 'Isha', time: prayerTimes?.isha || '--:--', icon: '🌙' },
    ]

    return (
        <div className="glass-card rounded-xl p-6 animate-slide-up">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                    <span className="text-3xl">🕌</span>
                    Prayer Times
                </h2>
                <button
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="px-4 py-2 bg-primary/10 hover:bg-primary/20 text-primary rounded-lg transition-all duration-300 hover:scale-105 disabled:opacity-50 border border-primary/20"
                >
                    {refreshing ? '🔄' : '↻'} Refresh
                </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {prayers.map((prayer) => (
                    <div
                        key={prayer.name}
                        className="bg-secondary p-4 rounded-xl border border-border hover:scale-105 transition-all duration-300 hover:shadow-lg"
                    >
                        <div className="text-center">
                            <div className="text-3xl mb-2">{prayer.icon}</div>
                            <h3 className="font-semibold text-foreground text-lg">{prayer.name}</h3>
                            <p className="text-primary text-xl font-bold mt-1">
                                {prayer.time || '--:--'}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
            {prayerTimes?.lastUpdated && (
                <p className="text-muted-foreground text-xs mt-4 text-center">
                    Last updated: {new Date(prayerTimes.lastUpdated).toLocaleDateString()}
                </p>
            )}
        </div>
    )
}