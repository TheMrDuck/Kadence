'use client'

import { useEffect, useState } from 'react'
import { ScheduleItem } from '@/types'

export default function ScheduleSection() {
    const [schedule, setSchedule] = useState<{
        items: ScheduleItem[]
        dayOfWeek: string
        message?: string
    } | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchSchedule()
    }, [])

    const fetchSchedule = async () => {
        try {
            const response = await fetch('/api/schedule?userId=default-user')
            const data = await response.json()
            if (data.success) {
                setSchedule(data.data)
            }
        } catch (error) {
            console.error('Error fetching schedule:', error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return (
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20 animate-pulse">
                <div className="h-8 bg-white/20 rounded w-1/3 mb-4"></div>
                <div className="space-y-3">
                    <div className="h-16 bg-white/20 rounded"></div>
                    <div className="h-16 bg-white/20 rounded"></div>
                </div>
            </div>
        )
    }

    if (!schedule || schedule.items.length === 0) {
        return (
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20 animate-slide-up">
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                    <span className="text-3xl">📅</span>
                    Today&apos;s Schedule
                </h2>
                <div className="text-center py-8">
                    <p className="text-gray-300 text-lg">
                        {schedule?.message || 'No classes today - Enjoy your day off! 🎉'}
                    </p>
                    <p className="text-gray-400 text-sm mt-2">{schedule?.dayOfWeek}</p>
                </div>
            </div>
        )
    }

    return (
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20 animate-slide-up">
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-3xl">📅</span>
                {schedule.dayOfWeek}&apos;s Schedule
            </h2>
            <div className="space-y-3">
                {schedule.items.map((item) => (
                    <div
                        key={item.id}
                        className={`p-4 rounded-xl border-l-4 transition-all duration-300 hover:scale-[1.02] ${item.type === 'transportation'
                                ? 'bg-blue-500/20 border-blue-400 hover:bg-blue-500/30'
                                : 'bg-purple-500/20 border-purple-400 hover:bg-purple-500/30'
                            }`}
                    >
                        <div className="flex justify-between items-start">
                            <div>
                                <h3 className="font-semibold text-white text-lg">{item.title}</h3>
                                <p className="text-gray-300 text-sm mt-1">
                                    {item.startTime} - {item.endTime}
                                </p>
                            </div>
                            <span className="text-2xl">
                                {item.type === 'transportation' ? '🚗' : '📚'}
                            </span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
