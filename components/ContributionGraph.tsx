'use client'

import React from 'react'
import { ActivityCalendar } from 'react-activity-calendar'
import { subDays } from 'date-fns'

interface ActivityLog {
    date: string
    count: number
    level: 0 | 1 | 2 | 3 | 4
}

interface ContributionGraphProps {
    data: ActivityLog[]
}

export default function ContributionGraph({ data }: ContributionGraphProps) {
    // Fill empty days for the last year
    const endDate = new Date()
    const startDate = subDays(endDate, 365)

    // Theme using our app colors (assuming Tailwind CSS variables)
    // We'll hardcode some harmonious colors for now that match the "blue" theme
    const theme = {
        light: ['#e2e8f0', '#93c5fd', '#3b82f6', '#1d4ed8', '#1e3a8a'],
        dark: ['#1e293b', '#1e3a8a', '#3b82f6', '#60a5fa', '#93c5fd'],
    }

    return (
        <div className="bg-card text-card-foreground rounded-xl border border-border shadow-md p-6 animate-slide-up">
            <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-2">
                <span className="text-3xl">📊</span> Activity History
            </h2>

            <div className="w-full overflow-x-auto">
                <div className="min-w-[800px]">
                    <ActivityCalendar
                        data={data}
                        theme={theme}
                        labels={{
                            legend: {
                                less: 'Less',
                                more: 'More',
                            },
                        }}
                        showWeekdayLabels
                        blockRadius={4}
                        blockSize={12}
                        blockMargin={4}
                        fontSize={14}
                    />
                </div>
            </div>
        </div>
    )
}
