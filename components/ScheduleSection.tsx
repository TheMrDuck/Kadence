'use client'

import { ScheduleItem } from '@/types'
import { useState } from 'react'
import dynamic from 'next/dynamic'
import EmptyState from './EmptyState'
import { Skeleton } from './Skeleton'

const ScheduleEditor = dynamic(() => import('./ScheduleEditor'), { ssr: false })

interface ScheduleSectionProps {
    items: ScheduleItem[]
    isLoading?: boolean
}

export default function ScheduleSection({ items, isLoading = false }: ScheduleSectionProps) {
    const [showEditor, setShowEditor] = useState(false)
    const [view, setView] = useState<'day' | 'week'>('day')

    // Filter for today
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' })
    const todayItems = items.filter(item => item.dayOfWeek === today)

    // Group by day for weekly view
    const days = ['Saturday', 'Sunday', 'Monday', 'Tuesday']
    const weeklyData = days.map(day => ({
        day,
        items: items.filter(item => item.dayOfWeek === day)
    }))

    return (
        <>
            <div className="glass-card rounded-xl p-6 animate-slide-up relative group">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                        <span className="text-3xl">📅</span>
                        Schedule
                    </h2>
                    <div className="flex gap-2">
                        <button
                            onClick={() => setView('day')}
                            className={`px-3 py-1 rounded-lg text-sm transition-colors ${view === 'day' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary'}`}
                        >
                            Today
                        </button>
                        <button
                            onClick={() => setView('week')}
                            className={`px-3 py-1 rounded-lg text-sm transition-colors ${view === 'week' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary'}`}
                        >
                            Week
                        </button>
                        <button
                            onClick={() => setShowEditor(true)}
                            className="p-2 text-muted-foreground hover:text-primary transition-opacity"
                            title="Manage Schedule"
                        >
                            ⚙️
                        </button>
                    </div>
                </div>

                {isLoading ? (
                    <div className="space-y-3">
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                    </div>
                ) : view === 'day' ? (
                    todayItems.length === 0 ? (
                        <EmptyState
                            icon="📅"
                            title="No classes today"
                            description={`Enjoy your day off! - ${today}`}
                            action={{
                                label: 'Manage Schedule',
                                onClick: () => setShowEditor(true)
                            }}
                        />
                    ) : (
                        <div className="space-y-3">
                            {todayItems.map((item) => (
                                <ScheduleItemCard key={item.id} item={item} />
                            ))}
                        </div>
                    )
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {weeklyData.map(({ day, items }) => (
                            <div key={day} className="bg-secondary/30 rounded-lg p-3">
                                <h3 className="font-semibold text-center mb-3 text-primary">{day}</h3>
                                {items.length === 0 ? (
                                    <p className="text-xs text-center text-muted-foreground">Free</p>
                                ) : (
                                    <div className="space-y-2">
                                        {items.map(item => (
                                            <div key={item.id} className="text-xs p-2 bg-card rounded border border-border">
                                                <div className="font-medium">{item.title}</div>
                                                <div className="text-muted-foreground">{item.startTime}</div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {showEditor && (
                <ScheduleEditor
                    items={items}
                    onClose={() => setShowEditor(false)}
                />
            )}
        </>
    )
}

function ScheduleItemCard({ item }: { item: ScheduleItem }) {
    return (
        <div
            className={`p-4 rounded-xl border-l-4 transition-all duration-300 hover:scale-[1.02] ${item.type === 'transportation'
                ? 'bg-secondary/50 border-blue-400 hover:bg-secondary'
                : 'bg-secondary/50 border-purple-400 hover:bg-secondary'
                }`}
        >
            <div className="flex justify-between items-start">
                <div>
                    <h3 className="font-semibold text-foreground text-lg">{item.title}</h3>
                    <p className="text-muted-foreground text-sm mt-1">
                        {item.startTime} - {item.endTime}
                    </p>
                </div>
                <span className="text-2xl">
                    {item.type === 'transportation' ? '🚗' : '📚'}
                </span>
            </div>
        </div>
    )
}
