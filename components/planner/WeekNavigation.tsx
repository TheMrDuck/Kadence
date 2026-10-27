'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { DrawablyButton } from 'drawably/react'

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
        <div className="flex items-center justify-center gap-2 sm:gap-3 w-full">
            <DrawablyButton
                variant="outline"
                tone="neutral"
                onClick={goToPreviousWeek}
                className="text-xs px-3 py-1 cursor-pointer shrink-0"
                title="Previous week"
            >
                ← Prev
            </DrawablyButton>

            <div className="text-center min-w-[150px]">
                <span className="text-sm font-semibold font-serif italic text-foreground block">
                    Week {weekNumber}, {year}
                </span>
                <p className="text-xs text-muted-foreground/75 mt-0.5">
                    {formatWeekRange(currentWeekStart)}
                </p>
            </div>

            <DrawablyButton
                variant="outline"
                tone="neutral"
                onClick={goToNextWeek}
                className="text-xs px-3 py-1 cursor-pointer shrink-0"
                title="Next week"
            >
                Next →
            </DrawablyButton>

            {!isCurrentWeek && (
                <DrawablyButton
                    variant="solid"
                    onClick={goToCurrentWeek}
                    className="text-xs px-2.5 py-1 ml-1 cursor-pointer shrink-0"
                    title="Go to current week"
                >
                    Today
                </DrawablyButton>
            )}
        </div>
    )
}
