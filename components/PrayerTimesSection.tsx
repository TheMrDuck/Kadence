'use client'

import { useState, useEffect, useCallback } from 'react'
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
    isLoading?: boolean
}

const prayerIcons = {
    fajr:    Moon,
    dhuhr:   Sun,
    asr:     CloudSun,
    maghrib: Sunset,
    isha:    MoonStar,
}

function getCurrentPrayer(prayerTimes: PrayerTimes | null): string | null {
    if (!prayerTimes) return null
    const now = new Date()
    const currentMinutes = now.getHours() * 60 + now.getMinutes()

    const toMinutes = (timeStr: string): number => {
        const [h, m] = timeStr.split(':').map(Number)
        return h * 60 + m
    }

    const prayers = [
        { name: 'fajr',    time: toMinutes(prayerTimes.fajr) },
        { name: 'dhuhr',   time: toMinutes(prayerTimes.dhuhr) },
        { name: 'asr',     time: toMinutes(prayerTimes.asr) },
        { name: 'maghrib', time: toMinutes(prayerTimes.maghrib) },
        { name: 'isha',    time: toMinutes(prayerTimes.isha) },
    ]

    let current: string | null = null
    for (const p of prayers) {
        if (currentMinutes >= p.time) {
            current = p.name
        }
    }
    return current
}

export default function PrayerTimesSection({ initialData, isLoading = false }: PrayerTimesSectionProps) {
    const [prayerTimes, setPrayerTimes] = useState<PrayerTimes | null>(initialData)
    const [refreshing,  setRefreshing]  = useState(false)
    const [mounted, setMounted] = useState(false)

    useEffect(() => { setMounted(true) }, [])

    const fetchPrayerTimes = useCallback(async () => {
        try {
            const response = await fetch('/api/prayer-times', { method: 'POST' })
            const data = await response.json()
            if (data.success) {
                setPrayerTimes(data.data)
            }
        } catch {
            // Ignore
        }
    }, [])

    useEffect(() => {
        if (!prayerTimes && !isLoading) {
            fetchPrayerTimes()
        }
    }, [prayerTimes, isLoading, fetchPrayerTimes])

    const handleRefresh = async () => {
        setRefreshing(true)
        await fetchPrayerTimes()
        setRefreshing(false)
    }

    const currentPrayer = mounted ? getCurrentPrayer(prayerTimes) : null

    const prayers = [
        { key: 'fajr',    name: 'Fajr',    time: prayerTimes?.fajr    || '--:--', icon: prayerIcons.fajr },
        { key: 'dhuhr',   name: 'Dhuhr',   time: prayerTimes?.dhuhr   || '--:--', icon: prayerIcons.dhuhr },
        { key: 'asr',     name: 'Asr',     time: prayerTimes?.asr     || '--:--', icon: prayerIcons.asr },
        { key: 'maghrib', name: 'Maghrib', time: prayerTimes?.maghrib  || '--:--', icon: prayerIcons.maghrib },
        { key: 'isha',    name: 'Isha',    time: prayerTimes?.isha     || '--:--', icon: prayerIcons.isha },
    ]

    return (
        <div className="space-y-0">
            {/* Prayer rows */}
            <div role="list" aria-label="Today's prayer times">
                {prayers.map((prayer) => {
                    const isCurrent = currentPrayer === prayer.key
                    const Icon = prayer.icon
                    return (
                        <div
                            key={prayer.key}
                            className="prayer-row"
                            data-current={isCurrent}
                            role="listitem"
                        >
                            <div className="flex items-center gap-2">
                                <Icon
                                    size={13}
                                    aria-hidden="true"
                                    style={{ opacity: isCurrent ? 1 : 0.65 }}
                                />
                                <span className="prayer-name">{prayer.name}</span>
                                {isCurrent && (
                                    <span
                                        className="w-1.5 h-1.5 rounded-full bg-primary inline-block"
                                        aria-label="Current prayer"
                                    />
                                )}
                            </div>
                            <span className="prayer-time">{prayer.time}</span>
                        </div>
                    )
                })}
            </div>

            {/* Footnote with refresh */}
            {mounted && prayerTimes?.lastUpdated && (
                <div className="flex items-center justify-between mt-1">
                    <p className="type-caption text-[10px] text-foreground/60">
                        Updated {new Date(prayerTimes.lastUpdated).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                        })}
                    </p>
                    <button
                        onClick={handleRefresh}
                        disabled={refreshing}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded text-foreground/50 hover:text-foreground/80 transition-colors disabled:opacity-50 active:scale-95"
                        aria-label="Refresh prayer times"
                        title="Refresh prayer times"
                    >
                        <RefreshCw
                            size={12}
                            className={refreshing ? 'animate-spin' : ''}
                            aria-hidden="true"
                        />
                    </button>
                </div>
            )}
        </div>
    )
}
