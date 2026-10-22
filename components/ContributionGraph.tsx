'use client'

import React from 'react'
import { ActivityCalendar } from 'react-activity-calendar'
import { subDays, format } from 'date-fns'

interface ActivityLog {
    date: string
    count: number
    level: 0 | 1 | 2 | 3 | 4
}

interface ContributionGraphProps {
    data: ActivityLog[]
}

export default function ContributionGraph({ data }: ContributionGraphProps) {
    // If data is empty, provide a fallback range to render an empty calendar for the last year
    const endDate = new Date()
    const startDate = subDays(endDate, 365)

    const displayData = data.length > 0 ? data : [
        { date: format(startDate, 'yyyy-MM-dd'), count: 0, level: 0 as const },
        { date: format(endDate, 'yyyy-MM-dd'), count: 0, level: 0 as const }
    ]

    // Theme using our app's semantic color tokens
    const theme = {
        light: ['hsl(var(--parchment))', 'hsl(var(--ochre) / 0.3)', 'hsl(var(--ochre) / 0.5)', 'hsl(var(--ochre))', 'hsl(var(--sienna))'],
        dark: ['hsl(var(--parchment))', 'hsl(var(--sienna))', 'hsl(var(--ochre))', 'hsl(var(--ochre) / 0.7)', 'hsl(var(--ochre) / 0.4)'],
    }

    return (
        <div className="w-full overflow-x-auto max-w-full pb-2 scrollbar-thin">
            <ActivityCalendar
                data={displayData}
                theme={theme}
                labels={{
                    legend: {
                        less: 'Less',
                        more: 'More',
                    },
                }}
                showWeekdayLabels
                blockRadius={4}
                blockSize={10}
                blockMargin={3}
                fontSize={12}
            />
        </div>
    )
}
