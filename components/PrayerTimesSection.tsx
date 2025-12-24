'use client'

import { useEffect, useState } from 'react'

interface PrayerTimes {
    fajr: string
    dhuhr: string
    asr: string
    maghrib: string
    isha: string
    lastUpdated: Date
}

export default function PrayerTimesSection() {
    const [prayerTimes, setPrayerTimes] = useState<PrayerTimes | null>(null)
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)

    useEffect(() => {
        fetchPrayerTimes()
    }, [])

    const fetchPrayerTimes = async () => {
        try {
            const response = await fetch('/api/prayer-times?userId=default-user')
            const data = await response.json()
            if (data.success) {
                setPrayerTimes(data.data)
            }
        } catch (error) {
            console.error('Error fetching prayer times:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleRefresh = async () => {
        setRefreshing(true)
        try {
            const response = await fetch('/api/prayer-times?userId=default-user', {
                method: 'POST',
            })
            const data = await response.json()
            if (data.success) {
                setPrayerTimes(data.data)
            }
        } catch (error) {
            console.error('Error refreshing prayer times:', error)
        } finally {
            setRefreshing(false)
        }
    }

    const prayers = [
        { name: 'Fajr', time: prayerTimes?.fajr, icon: '🌅' },
        { name: 'Dhuhr', time: prayerTimes?.dhuhr, icon: '☀️' },
        { name: 'Asr', time: prayerTimes?.asr, icon: '🌤️' },
        { name: 'Maghrib', time: prayerTimes?.maghrib, icon: '🌆' },
        { name: 'Isha', time: prayerTimes?.isha, icon: '🌙' },
    ]

    if (loading) {
        return (
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20 animate-pulse">
                <div className="h-8 bg-white/20 rounded w-1/3 mb-4"></div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {[...Array(5)].map((_, i) => (
                        <div key={i} className="h-20 bg-white/20 rounded-xl"></div>
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20 animate-slide-up">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                    <span className="text-3xl">🕌</span>
                    Prayer Times
                </h2>
                <button
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="px-4 py-2 bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded-lg transition-all duration-300 hover:scale-105 disabled:opacity-50 border border-green-400/30"
                >
                    {refreshing ? '🔄' : '↻'} Refresh
                </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {prayers.map((prayer) => (
                    <div
                        key={prayer.name}
                        className="bg-gradient-to-br from-green-500/20 to-emerald-500/20 p-4 rounded-xl border border-green-400/30 hover:scale-105 transition-all duration-300 hover:shadow-lg hover:shadow-green-500/20"
                    >
                        <div className="text-center">
                            <div className="text-3xl mb-2">{prayer.icon}</div>
                            <h3 className="font-semibold text-white text-lg">{prayer.name}</h3>
                            <p className="text-green-300 text-xl font-bold mt-1">
                                {prayer.time || '--:--'}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
            {prayerTimes?.lastUpdated && (
                <p className="text-gray-400 text-xs mt-4 text-center">
                    Last updated: {new Date(prayerTimes.lastUpdated).toLocaleString()}
                </p>
            )}
        </div>
    )
}
