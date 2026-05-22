'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'

interface WeekNavigationProps {
    currentWeekStart: Date
    weekNumber: number
    year: number
}

export default function WeekNavigation({ currentWeekStart, weekNumber, year }: WeekNavigationProps) {
    const router = useRouter()

    // Calculate previous week
    const prevWeekStart = new Date(currentWeekStart)
    prevWeekStart.setDate(prevWeekStart.getDate() - 7)

    // Calculate next week
    const nextWeekStart = new Date(currentWeekStart)
    nextWeekStart.setDate(nextWeekStart.getDate() + 7)

    // Format date range
    const formatWeekRange = (start: Date) => {
        const end = new Date(start)
        end.setDate(end.getDate() + 6)
        const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }
        return `${start.toLocaleDateString('en-US', options)} - ${end.toLocaleDateString('en-US', options)}`
    }

    const goToPreviousWeek = () => {
        const params = new URLSearchParams()
        params.set('week', prevWeekStart.toISOString().split('T')[0])
        // Force full navigation to bypass any caching
        window.location.href = `/week?${params.toString()}`
    }

    const goToNextWeek = () => {
        const params = new URLSearchParams()
        params.set('week', nextWeekStart.toISOString().split('T')[0])
        window.location.href = `/week?${params.toString()}`
    }

    const goToCurrentWeek = () => {
        window.location.href = '/week'
    }

    const isCurrentWeek = currentWeekStart.toDateString() === new Date().toDateString() ||
        (new Date().getDay() !== 0 &&
         new Date(currentWeekStart.getTime() + 7 * 24 * 60 * 60 * 1000) > new Date())

    return (
        <div className="flex items-center gap-2">
            <button
                onClick={goToPreviousWeek}
                className="min-h-[44px] px-3 py-1.5 bg-secondary hover:bg-secondary/80 rounded-lg text-sm transition-colors"
                title="Previous week"
            >
                ← Prev
            </button>

            <div className="text-center min-w-[180px]">
                <span className="text-sm font-medium">
                    Week {weekNumber}, {year}
                </span>
                <p className="text-xs text-foreground/60">
                    {formatWeekRange(currentWeekStart)}
                </p>
            </div>

            <button
                onClick={goToNextWeek}
                className="min-h-[44px] px-3 py-1.5 bg-secondary hover:bg-secondary/80 rounded-lg text-sm transition-colors"
                title="Next week"
            >
                Next →
            </button>

            {!isCurrentWeek && (
                <button
                    onClick={goToCurrentWeek}
                    className="min-h-[44px] px-3 py-1.5 bg-primary/20 hover:bg-primary/30 text-primary rounded-lg text-sm transition-colors ml-2"
                >
                    Today
                </button>
            )}
        </div>
    )
}
