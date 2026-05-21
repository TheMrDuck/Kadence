'use client'

import { useEffect, useState } from 'react'

interface DayArcProps {
    completedBlocks: number
    totalBlocks: number
    completedMinutes: number
    totalMinutes: number
}

export default function DayArc({ completedBlocks, totalBlocks, completedMinutes, totalMinutes }: DayArcProps) {
    const [mounted, setMounted] = useState(false)
    const [timeProgress, setTimeProgress] = useState(0)
    const [currentTime, setCurrentTime] = useState('')
    const [currentDate, setCurrentDate] = useState('')

    useEffect(() => {
        setMounted(true)

        const updateTime = () => {
            const now = new Date()
            const startOfDay = new Date(now)
            startOfDay.setHours(6, 0, 0, 0)
            const endOfDay = new Date(now)
            endOfDay.setHours(23, 0, 0, 0)

            const total = endOfDay.getTime() - startOfDay.getTime()
            const elapsed = now.getTime() - startOfDay.getTime()
            const progress = Math.max(0, Math.min(1, elapsed / total))
            setTimeProgress(progress)

            setCurrentTime(now.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true,
            }))

            setCurrentDate(now.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
            }))
        }

        updateTime()
        const interval = setInterval(updateTime, 60000)
        return () => clearInterval(interval)
    }, [])

    const completionRate = totalBlocks > 0 ? completedBlocks / totalBlocks : 0
    const timePercentage = Math.round(timeProgress * 100)
    const completionPercentage = Math.round(completionRate * 100)

    // Arc geometry
    const radius = 120
    const strokeWidth = 6
    const circumference = Math.PI * radius
    const timeArcLength = circumference * timeProgress
    const completionArcLength = circumference * completionRate

    return (
        <div className={`relative animate-fade-in-up ${mounted ? '' : 'opacity-0'}`}>
            {/* Date Header */}
            <div className="mb-4">
                <h1 className="font-serif text-3xl md:text-4xl text-foreground">
                    {currentDate}
                </h1>
                <p className="font-mono text-sm text-muted-foreground mt-1 tabular-mono">
                    {currentTime}
                </p>
            </div>

            {/* Arc Visualization */}
            <div className="relative flex items-end gap-6">
                {/* SVG Arc */}
                <div className="relative w-48 h-28 md:w-56 md:h-32 flex-shrink-0">
                    <svg
                        viewBox="0 0 260 140"
                        className="w-full h-full"
                        style={{ overflow: 'visible' }}
                    >
                        {/* Background arc */}
                        <path
                            d={`M 10 130 A ${radius} ${radius} 0 0 1 250 130`}
                            fill="none"
                            stroke="hsl(var(--muted) / 0.3)"
                            strokeWidth={strokeWidth}
                            strokeLinecap="round"
                        />

                        {/* Time progress arc */}
                        {timeProgress > 0 && (
                            <path
                                d={`M 10 130 A ${radius} ${radius} 0 0 1 250 130`}
                                fill="none"
                                stroke="hsl(var(--primary) / 0.2)"
                                strokeWidth={strokeWidth}
                                strokeLinecap="round"
                                strokeDasharray={`${circumference}`}
                                strokeDashoffset={circumference - timeArcLength}
                                className="arc-draw"
                                style={{ strokeDasharray: circumference, strokeDashoffset: circumference - timeArcLength }}
                            />
                        )}

                        {/* Completion arc (brighter, on top) */}
                        {completionRate > 0 && (
                            <path
                                d={`M 10 130 A ${radius} ${radius} 0 0 1 250 130`}
                                fill="none"
                                stroke="hsl(var(--primary))"
                                strokeWidth={strokeWidth + 2}
                                strokeLinecap="round"
                                strokeDasharray={`${circumference}`}
                                strokeDashoffset={circumference - completionArcLength}
                                style={{ transition: 'stroke-dashoffset 800ms cubic-bezier(0.34, 1.56, 0.64, 1)' }}
                            />
                        )}

                        {/* Sun position indicator */}
                        {timeProgress > 0 && timeProgress < 1 && (
                            <circle
                                cx={10 + (240 * timeProgress)}
                                cy={130 - Math.sin(Math.PI * timeProgress) * radius}
                                r={4}
                                fill="hsl(var(--primary))"
                                className="pulse-glow"
                            />
                        )}
                    </svg>
                </div>

                {/* Stats */}
                <div className="flex-1 flex flex-col justify-end pb-1 gap-3">
                    <div>
                        <div className="flex items-baseline gap-2">
                            <span className="font-serif text-5xl md:text-6xl text-foreground tabular-mono">
                                {completionPercentage}
                            </span>
                            <span className="text-muted-foreground text-lg">%</span>
                        </div>
                        <p className="text-muted-foreground text-sm mt-0.5">
                            {completedBlocks} of {totalBlocks} blocks
                        </p>
                    </div>

                    <div className="flex items-center gap-4 text-sm">
                        <div>
                            <span className="font-mono text-foreground tabular-mono">{completedMinutes}</span>
                            <span className="text-muted-foreground ml-1">min done</span>
                        </div>
                        <div className="w-px h-4 bg-border" />
                        <div>
                            <span className="font-mono text-muted-foreground tabular-mono">{totalMinutes}</span>
                            <span className="text-muted-foreground ml-1">min planned</span>
                        </div>
                    </div>

                    {/* Time progress bar */}
                    <div className="mt-2">
                        <div className="flex justify-between text-xs text-muted-foreground mb-1">
                            <span>6 AM</span>
                            <span>{timePercentage}% of day</span>
                            <span>11 PM</span>
                        </div>
                        <div className="h-1 bg-muted rounded-full overflow-hidden">
                            <div
                                className="h-full bg-primary/40 rounded-full"
                                style={{
                                    width: `${timePercentage}%`,
                                    transition: 'width 600ms ease-out'
                                }}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
