'use client'

import { useState, useEffect, useCallback } from 'react'
import { Moon, Sun, CloudSun, Sunset, MoonStar, RefreshCw } from 'lucide-react'

interface PrayerTimes {
    fajr: string
    dhuhr: string
    asr: string
    maghrib: string
    isha: string
    lastUpdated: Date
}

const prayerIcons = {
    fajr: Moon,
    dhuhr: Sun,
    asr: CloudSun,
    maghrib: Sunset,
    isha: MoonStar,
}

const prayerLabels = {
    fajr: 'Fajr',
    dhuhr: 'Dhuhr',
    asr: 'Asr',
    maghrib: 'Maghrib',
    isha: 'Isha',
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
        { name: 'fajr', time: toMinutes(prayerTimes.fajr) },
        { name: 'dhuhr', time: toMinutes(prayerTimes.dhuhr) },
        { name: 'asr', time: toMinutes(prayerTimes.asr) },
        { name: 'maghrib', time: toMinutes(prayerTimes.maghrib) },
        { name: 'isha', time: toMinutes(prayerTimes.isha) },
    ]

    let current: string | null = null
    for (const p of prayers) {
        if (currentMinutes >= p.time) {
            current = p.name
        }
    }
    return current
}

export default function MarginRail({ initialData, isLoading = false }: { initialData: PrayerTimes | null; isLoading?: boolean }) {
    const [prayerTimes, setPrayerTimes] = useState<PrayerTimes | null>(initialData)
    const [refreshing, setRefreshing] = useState(false)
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
        { key: 'fajr', name: 'Fajr', time: prayerTimes?.fajr || '--:--', icon: prayerIcons.fajr },
        { key: 'dhuhr', name: 'Dhuhr', time: prayerTimes?.dhuhr || '--:--', icon: prayerIcons.dhuhr },
        { key: 'asr', name: 'Asr', time: prayerTimes?.asr || '--:--', icon: prayerIcons.asr },
        { key: 'maghrib', name: 'Maghrib', time: prayerTimes?.maghrib || '--:--', icon: prayerIcons.maghrib },
        { key: 'isha', name: 'Isha', time: prayerTimes?.isha || '--:--', icon: prayerIcons.isha },
    ]

    return (
        <>
            {/* Desktop: Vertical margin rail (left spine) */}
            <aside
                className="fixed left-0 top-0 bottom-0 z-30 hidden md:block"
                style={{
                    width: 'var(--margin-rail-width)',
                    backgroundColor: 'hsl(var(--parchment))',
                    borderRight: '1px solid hsl(var(--border) / 0.4)',
                    boxShadow: 'var(--shadow-sidebar)',
                }}
                role="complementary"
                aria-label="Prayer times — canonical hours"
            >
                <div className="flex flex-col h-full p-4">
                    {/* Header — compact for the 80px rail */}
                    <div className="flex items-start justify-between mb-6 pb-4 border-b border-border/40">
                        <div className="min-w-0">
                            <p className="type-overline" style={{ fontSize: '0.5625rem' }}>Canonical Hours</p>
                            <p className="type-display" style={{ fontSize: '0.9375rem', lineHeight: 1.2 }}>Prayer Times</p>
                        </div>
                        <button
                            onClick={handleRefresh}
                            disabled={refreshing}
                            className="touch-target-sm rounded text-muted-foreground/50 hover:text-foreground/80 transition-colors flex-shrink-0"
                            aria-label="Refresh prayer times"
                        >
                            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} aria-hidden="true" />
                        </button>
                    </div>

                    {/* Prayer spine — vertical list */}
                    <nav className="flex-1 flex flex-col" role="list" aria-label="Today's canonical hours">
                        {prayers.map((prayer, index) => {
                            const isCurrent = currentPrayer === prayer.key
                            const isPast = currentPrayer && prayers.slice(0, prayers.indexOf(prayer)).some(p => p.key === currentPrayer)
                            const Icon = prayer.icon

                            return (
                                <div
                                    key={prayer.key}
                                    className={`flex flex-col items-start gap-1.5 py-3 px-2 relative transition-colors ${
                                        isCurrent ? 'bg-primary/5 rounded-md' : ''
                                    }`}
                                    data-current={isCurrent}
                                    role="listitem"
                                    style={{
                                        borderLeft: isCurrent ? '3px solid hsl(var(--primary))' : '3px solid transparent',
                                    }}
                                >
                                    {/* Connecting line between prayers (the spine) */}
                                    {index < prayers.length - 1 && (
                                        <div
                                            className="absolute left-[14px] top-0 bottom-0 w-0.5 pointer-events-none"
                                            style={{
                                                background: isPast || isCurrent
                                                    ? 'hsl(var(--primary) / 0.3)'
                                                    : 'hsl(var(--border) / 0.2)',
                                            }}
                                        />
                                    )}

                                    <div className="flex items-center gap-2 relative z-10 w-full">
                                        <Icon
                                            size={16}
                                            aria-hidden="true"
                                            className={`flex-shrink-0 transition-colors ${
                                                isCurrent ? 'text-primary' : isPast ? 'text-sage' : 'text-muted-foreground/50'
                                            }`}
                                            style={{ opacity: isCurrent ? 1 : isPast ? 0.8 : 0.5 }}
                                        />
                                        <div className="flex-1 min-w-0">
                                            <p className={`type-label-sm font-medium truncate ${
                                                isCurrent ? 'text-primary' : isPast ? 'text-sage' : 'text-foreground'
                                            }`}>
                                                {prayer.name}
                                            </p>
                                            <p className={`type-mono-sm ${
                                                isCurrent ? 'text-primary' : isPast ? 'text-sage' : 'text-muted-foreground'
                                            }`}>
                                                {prayer.time}
                                            </p>
                                        </div>
                                        {isCurrent && (
                                            <span
                                                className="w-2 h-2 rounded-full bg-primary flex-shrink-0 animate-pulse"
                                                aria-label="Current prayer"
                                            />
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                    </nav>

                    {/* Footnote */}
                    {mounted && prayerTimes?.lastUpdated && (
                        <div className="mt-4 pt-4 border-t border-border/40">
                            <p className="type-caption text-[10px] md:text-sm text-center">
                                Updated {new Date(prayerTimes.lastUpdated).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                })}
                            </p>
                        </div>
                    )}
                </div>
            </aside>

            {/* Mobile: Horizontal prayer strip (top) */}
            <nav
                className="fixed top-0 left-0 right-0 z-30 md:hidden"
                style={{
                    backgroundColor: 'hsl(var(--parchment) / 0.95)',
                    backdropFilter: 'blur(12px) saturate(180%)',
                    borderBottom: '1px solid hsl(var(--border) / 0.4)',
                    boxShadow: 'var(--shadow-mobile-nav)',
                }}
                role="navigation"
                aria-label="Prayer times"
            >
                <div className="overflow-x-auto pb-2" style={{ scrollbarWidth: 'none' }}>
                    <div className="flex items-center gap-3 px-4 py-2 min-w-max" style={{ width: 'max-content' }}>
                        {prayers.map((prayer, index) => {
                            const isCurrent = currentPrayer === prayer.key
                            const isPast = currentPrayer && prayers.slice(0, prayers.indexOf(prayer)).some(p => p.key === currentPrayer)
                            const Icon = prayer.icon

                            return (
                                <div
                                    key={prayer.key}
                                    className={`flex flex-col items-center gap-1 px-2 py-1.5 relative transition-colors ${
                                        isCurrent ? 'bg-primary/5 rounded-md' : ''
                                    }`}
                                    data-current={isCurrent}
                                    role="listitem"
                                >
                                    <Icon
                                        size={14}
                                        aria-hidden="true"
                                        className={`transition-colors ${
                                            isCurrent ? 'text-primary' : isPast ? 'text-sage' : 'text-muted-foreground/50'
                                        }`}
                                        style={{ opacity: isCurrent ? 1 : isPast ? 0.8 : 0.5 }}
                                    />
                                    <p className={`type-mono-sm whitespace-nowrap ${
                                        isCurrent ? 'text-primary font-medium' : isPast ? 'text-sage' : 'text-muted-foreground'
                                    }`}>
                                        {prayer.time}
                                    </p>
                                    <p className={`type-overline text-[9px] whitespace-nowrap ${
                                        isCurrent ? 'text-primary' : isPast ? 'text-sage' : 'text-muted-foreground/70'
                                    }`}>
                                        {prayer.name}
                                    </p>
                                    {isCurrent && (
                                        <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-primary animate-pulse" aria-label="Current" />
                                    )}
                                    {/* Connecting dot between mobile items */}
                                    {index < prayers.length - 1 && (
                                        <div
                                            className="absolute right-[-8px] top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full pointer-events-none"
                                            style={{
                                                background: isPast || isCurrent
                                                    ? 'hsl(var(--primary) / 0.3)'
                                                    : 'hsl(var(--border) / 0.3)',
                                            }}
                                        />
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </div>
            </nav>
        </>
    )
}