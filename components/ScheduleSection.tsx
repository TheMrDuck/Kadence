'use client'

import { ScheduleItem } from '@/types'
import { useState } from 'react'
import dynamic from 'next/dynamic'
import EmptyState from './EmptyState'
import { Skeleton } from './Skeleton'
import { Clock, Plus, CalendarDays, ChevronRight } from 'lucide-react'
import Portal from './Portal'
import { useRoleLabels } from '@/hooks/useRoleLabels'

const ScheduleEditor = dynamic(() => import('./ScheduleEditor'), { ssr: false })

interface ScheduleSectionProps {
    items: ScheduleItem[]
    isLoading?: boolean
}

export default function ScheduleSection({ items, isLoading = false }: ScheduleSectionProps) {
    const [showEditor, setShowEditor] = useState(false)
    const [view, setView] = useState<'day' | 'week'>('day')
    const { classes } = useRoleLabels()

    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' })
    const todayItems = items.filter(item => item.dayOfWeek === today)

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    const weeklyData = days.map(day => ({
        day,
        items: items.filter(item => item.dayOfWeek === day)
    }))

    return (
        <>
            <div>
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <CalendarDays size={14} className="text-muted-foreground/40" />
                        <span className="text-xs text-muted-foreground/60 tabular-mono">{today}</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <div className="flex gap-0.5 bg-muted/30 rounded-lg p-0.5">
                            <button
                                onClick={() => setView('day')}
                                className={`touch-target-sm px-3 py-1.5 rounded-md text-[10px] md:text-sm font-medium transition-colors tabular-mono
                                    ${view === 'day' ? 'bg-primary/10 text-primary' : 'text-muted-foreground/50 hover:text-foreground'}`}
                            >
                                Today
                            </button>
                            <button
                                onClick={() => setView('week')}
                                className={`touch-target-sm px-3 py-1.5 rounded-md text-[10px] md:text-sm font-medium transition-colors tabular-mono
                                    ${view === 'week' ? 'bg-primary/10 text-primary' : 'text-muted-foreground/50 hover:text-foreground'}`}
                            >
                                Week
                            </button>
                        </div>
                        <button
                            onClick={() => setShowEditor(true)}
                            className="text-muted-foreground/40 hover:text-foreground transition-colors touch-target-sm"
                            title="Manage Schedule"
                            aria-label="Manage schedule"
                        >
                            <Plus size={14} />
                        </button>
                    </div>
                </div>

                {isLoading ? (
                    <div className="space-y-2">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                ) : view === 'day' ? (
                    todayItems.length === 0 ? (
                        <div className="py-6 text-center">
                            <EmptyState
                                icon={<CalendarDays size={24} className="text-muted-foreground/30" />}
                                title={`No ${classes.toLowerCase()} today`}
                                description={`Nothing scheduled for ${today}`}
                                action={{ label: 'Manage Schedule', onClick: () => setShowEditor(true) }}
                            />
                        </div>
                    ) : (
                        <div className="space-y-0">
                            {todayItems.map((item) => (
                                <ScheduleItemCard key={item.id} item={item} />
                            ))}
                        </div>
                    )
                ) : (
                    <div className="space-y-3">
                        {weeklyData.filter(d => d.items.length > 0).map(({ day, items }) => (
                            <div key={day}>
                                <p className="text-[10px] md:text-sm text-foreground/60 tabular-mono mb-1.5 uppercase tracking-wider">{day}</p>
                                <div className="space-y-0">
                                    {items.map(item => (
                                        <div key={item.id} className="flex items-center gap-3 py-2 border-b border-border/20 last:border-0">
                                            <Clock size={12} className="text-muted-foreground/30 flex-shrink-0" />
                                            <span className="text-xs text-foreground/80 flex-1">{item.title}</span>
                                            <span className="text-[10px] md:text-sm text-muted-foreground/50 tabular-mono">{item.startTime}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {showEditor && (
                <Portal>
                    <ScheduleEditor items={items} onClose={() => setShowEditor(false)} />
                </Portal>
            )}
        </>
    )
}

function ScheduleItemCard({ item }: { item: ScheduleItem }) {
    return (
        <div className="flex items-center gap-3 py-2.5 border-b border-border/20 last:border-0 group">
            <div className="w-1 h-8 rounded-full bg-primary/20 flex-shrink-0" />
            <Clock size={12} className="text-muted-foreground/30 flex-shrink-0" />
            <div className="flex-1 min-w-0">
                <p className="text-xs text-foreground/80">{item.title}</p>
            </div>
            <span className="text-[10px] md:text-sm text-muted-foreground/50 tabular-mono">
                {item.startTime}-{item.endTime}
            </span>
            <ChevronRight size={12} className="text-muted-foreground/20 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
    )
}
