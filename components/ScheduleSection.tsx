'use client'

import { ScheduleItem } from '@/types'
import { useState } from 'react'
import dynamic from 'next/dynamic'
import EmptyState from './EmptyState'
import { Skeleton } from './Skeleton'
import { Clock, Plus } from 'lucide-react'

const ScheduleEditor = dynamic(() => import('./ScheduleEditor'), { ssr: false })

interface ScheduleSectionProps {
    items: ScheduleItem[]
    isLoading?: boolean
}

export default function ScheduleSection({ items, isLoading = false }: ScheduleSectionProps) {
    const [showEditor, setShowEditor] = useState(false)
    const [view, setView] = useState<'day' | 'week'>('day')

    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' })
    const todayItems = items.filter(item => item.dayOfWeek === today)

    const days = ['Saturday', 'Sunday', 'Monday', 'Tuesday']
    const weeklyData = days.map(day => ({
        day,
        items: items.filter(item => item.dayOfWeek === day)
    }))

    return (
        <>
            <div>
                <div className="flex justify-between items-center mb-3">
                    <div className="flex gap-1 bg-secondary/50 rounded-md p-0.5">
                        <button
                            onClick={() => setView('day')}
                            className={`px-3 py-1 rounded text-xs font-medium transition-colors
                                ${view === 'day' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                        >
                            Today
                        </button>
                        <button
                            onClick={() => setView('week')}
                            className={`px-3 py-1 rounded text-xs font-medium transition-colors
                                ${view === 'week' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                        >
                            Week
                        </button>
                    </div>
                    <button
                        onClick={() => setShowEditor(true)}
                        className="text-muted-foreground hover:text-foreground transition-colors p-1"
                        title="Manage Schedule"
                    >
                        <Plus size={16} />
                    </button>
                </div>

                {isLoading ? (
                    <div className="space-y-3">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                    </div>
                ) : view === 'day' ? (
                    todayItems.length === 0 ? (
                        <EmptyState
                            icon="📅"
                            title="No classes today"
                            description={`Enjoy your day off — ${today}`}
                            action={{
                                label: 'Manage Schedule',
                                onClick: () => setShowEditor(true)
                            }}
                        />
                    ) : (
                        <div className="space-y-0">
                            {todayItems.map((item) => (
                                <ScheduleItemCard key={item.id} item={item} />
                            ))}
                        </div>
                    )
                ) : (
                    <div className="space-y-4">
                        {weeklyData.filter(d => d.items.length > 0).map(({ day, items }) => (
                            <div key={day}>
                                <p className="text-xs text-muted-foreground tabular-mono mb-1.5">{day}</p>
                                <div className="space-y-0">
                                    {items.map(item => (
                                        <div key={item.id} className="flex items-center gap-3 py-2 border-b border-border/30 last:border-0">
                                            <Clock size={12} className="text-muted-foreground/40 flex-shrink-0" />
                                            <span className="text-sm text-foreground flex-1">{item.title}</span>
                                            <span className="text-xs text-muted-foreground tabular-mono">{item.startTime}</span>
                                        </div>
                                    ))}
                                </div>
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
        <div className="flex items-center gap-3 py-2.5 border-b border-border/30 last:border-0">
            <Clock size={14} className="text-muted-foreground/40 flex-shrink-0" />
            <div className="flex-1 min-w-0">
                <p className="text-sm text-foreground">{item.title}</p>
            </div>
            <span className="text-xs text-muted-foreground tabular-mono">
                {item.startTime}–{item.endTime}
            </span>
        </div>
    )
}
