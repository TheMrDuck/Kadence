'use client'

import { ScheduleItem } from '@/types'
import { useState } from 'react'
import dynamic from 'next/dynamic'

const ScheduleEditor = dynamic(() => import('./ScheduleEditor'), { ssr: false })

interface ScheduleSectionProps {
    schedule: {
        items: ScheduleItem[]
        dayOfWeek: string
        message?: string
    } | null
}

export default function ScheduleSection({ schedule }: ScheduleSectionProps) {
    const [showEditor, setShowEditor] = useState(false)

    // Merge items if we want to edit ALL items, but ScheduleSection usually shows ONE day.
    // However, the Editor should probably allow editing ANY day for flexibility.
    // For now, let's pass all items if we had them, OR just refetch inside the editor if we want to be clean.
    // But simplest is: user edits, server action revalidates, parent updates.

    // Actually, `schedule` prop only has Today's items. 
    // To edit the Full Schedule, we might need to fetch all items inside the Editor or pass them down.
    // Let's assume for now we only see/edit Today's items in the list, but the Form allows changing the Day.
    // Ideally, the Editor checks the whole DB. 
    // Let's keep it simple: The list in Editor shows `schedule.items` (Today). 
    // BUT, that might be confusing if you add a class for Tomorrow and it disappears.
    // -> Let's make the Editor fetch ALL items on mount? Or just stick to Today for now?
    // User Request: "forms to Add/Edit/Delete classes".

    // Optimization: Let's import the editor dynamically to save bundle size on initial load.

    return (
        <>
            <div className="bg-card text-card-foreground rounded-xl border border-border shadow-md p-6 animate-slide-up relative group">
                <button
                    onClick={() => setShowEditor(true)}
                    className="absolute top-4 right-4 p-2 text-muted-foreground hover:text-primary transition-opacity opacity-100 md:opacity-0 md:group-hover:opacity-100"
                    title="Manage Schedule"
                >
                    ⚙️
                </button>
                <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-2">
                    <span className="text-3xl">📅</span>
                    {schedule?.dayOfWeek || 'Today'}&apos;s Schedule
                </h2>

                {!schedule || schedule.items.length === 0 ? (
                    <div className="text-center py-8">
                        <p className="text-muted-foreground text-lg">
                            {schedule?.message || 'No classes today - Enjoy your day off! 🎉'}
                        </p>
                        <p className="text-muted-foreground text-sm mt-2">{schedule?.dayOfWeek}</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {schedule.items.map((item) => (
                            <div
                                key={item.id}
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
                        ))}
                    </div>
                )}
            </div>

            {showEditor && (
                <ScheduleEditor
                    items={schedule?.items || []}
                    onClose={() => setShowEditor(false)}
                />
            )}
        </>
    )
}
