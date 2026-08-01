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

    // Theme using our app colors (assuming Tailwind CSS variables)
    // We'll hardcode some harmonious colors for now that match the "blue" theme
    const theme = {
        light: ['#f5f0e8', '#e8cdb0', '#d4a373', '#c45a1f', '#8b3a0f'],
        dark: ['#2b2720', '#8b3a0f', '#c45a1f', '#d4a373', '#e8cdb0'],
    }

    return (
        <div className="w-full">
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
