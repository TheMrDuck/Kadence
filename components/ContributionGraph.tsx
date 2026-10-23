'use client'

import React from 'react'
import { ActivityCalendar } from 'react-activity-calendar'
import { subDays, format } from 'date-fns'
import { roughRoundedRect } from 'drawably'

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
        dark: ['hsl(var(--parchment) / 0.3)', 'hsl(var(--sienna) / 0.6)', 'hsl(var(--ochre) / 0.7)', 'hsl(var(--ochre))', 'hsl(var(--ochre) / 0.4)'],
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
                blockRadius={3}
                blockSize={10}
                blockMargin={3}
                fontSize={12}
                renderBlock={(block, activity) => {
                    const x = Number(block.props.x || 0)
                    const y = Number(block.props.y || 0)
                    const fill = block.props.fill || 'transparent'
                    const seed = (Math.floor(x * 37 + y * 19 + activity.level * 101) % 9999) + 1
                    const pathD = roughRoundedRect(x, y, 10, 10, 2.5, { seed, roughness: 0.9 })
                    return (
                        <g key={activity.date} className="transition-transform hover:scale-125">
                            <path
                                d={pathD}
                                fill={fill}
                                stroke={activity.level > 0 ? 'hsl(var(--foreground) / 0.35)' : 'hsl(var(--border) / 0.3)'}
                                strokeWidth={0.8}
                            />
                            <title>{`${activity.count} contributions on ${activity.date}`}</title>
                        </g>
                    )
                }}
            />
        </div>
    )
}
