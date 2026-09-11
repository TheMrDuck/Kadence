'use client'

import { useEffect, useState, useCallback } from 'react'

interface DayArcProps {
    completedBlocks: number
    totalBlocks: number
    completedMinutes: number
    totalMinutes: number
}

export default function DayArc({ completedBlocks: initialCompleted, totalBlocks, completedMinutes: initialCompletedMinutes, totalMinutes }: DayArcProps) {
    const [mounted, setMounted] = useState(false)
    const [timeProgress, setTimeProgress] = useState(0)
    const [currentTime, setCurrentTime] = useState('')
    const [currentDate, setCurrentDate] = useState('')
    const [currentDateShort, setCurrentDateShort] = useState('')
    const [completedBlocks, setCompletedBlocks] = useState(initialCompleted)
    const [completedMinutes, setCompletedMinutes] = useState(initialCompletedMinutes)
    const [loading, setLoading] = useState(true)

    const fetchProgress = useCallback(async () => {
        try {
            await new Promise(r => setTimeout(r, 300))
            const res = await fetch('/api/weekly-plan', { cache: 'no-store' })
            if (res.ok) {
                const data = await res.json()
                if (data.success && data.data?.days) {
                    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' })
                    const todaysBlocks = data.data.days.filter((b: any) => b.dayOfWeek === today)
                    const done = todaysBlocks.filter((b: any) => b.isCompleted).length
                    const doneMin = todaysBlocks.filter((b: any) => b.isCompleted).reduce((sum: number, b: any) => sum + (b.plannedMinutes || 60), 0)
                    setCompletedBlocks(done)
                    setCompletedMinutes(doneMin)
                }
            }
        } catch (err) {
            console.error('DayArc fetchProgress error:', err)
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        setMounted(true)
        fetchProgress()
    }, [fetchProgress])

    useEffect(() => {
        const handleBlockComplete = () => {
            fetchProgress()
            window.dispatchEvent(new CustomEvent('streakRefresh'))
        }
        window.addEventListener('blockCompleted', handleBlockComplete)
        return () => window.removeEventListener('blockCompleted', handleBlockComplete)
    }, [fetchProgress])

    useEffect(() => {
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

            setCurrentDateShort(now.toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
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

    const radius = 120
    const strokeWidth = 6
    const circumference = Math.PI * radius
    const timeArcLength = circumference * timeProgress
    const completionArcLength = circumference * completionRate

    if (loading) {
        return (
            <div className="journal-card p-4 animate-pulse">
                <div className="h-4 bg-muted rounded w-1/3 mb-3"></div>
                <div className="space-y-2">
                    <div className="h-3 bg-muted rounded w-full"></div>
                    <div className="h-3 bg-muted rounded w-2/3"></div>
                </div>
            </div>
        )
    }

    return (
        <div className={`relative animate-fade-in-up ${mounted ? '' : 'opacity-0'}`}>

            {/* ── MOBILE: Compact horizontal hero strip ── */}
            <div className="md:hidden hero-strip">
                {/* Left — date + time */}
                <div className="flex flex-col justify-center min-w-0 flex-1">
                    <p className="hero-strip-date truncate">{currentDateShort}</p>
                    <p className="hero-strip-time">{currentTime}</p>

                    {/* Day progress bar */}
                    <div className="mt-2 space-y-1">
                        <div className="progress-bar-sm">
                            <div
                                className="progress-bar-fill bg-primary/40"
                                style={{ width: `${timePercentage}%` }}
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] md:text-sm text-muted-foreground">6 AM</span>
                            <span className="text-[10px] md:text-sm text-muted-foreground">{timePercentage}% of day</span>
                            <span className="text-[10px] md:text-sm text-muted-foreground">11 PM</span>
                        </div>
                    </div>
                </div>

                {/* Divider */}
                <div className="w-px self-stretch bg-border/40 mx-1" />

                {/* Right — completion */}
                <div className="flex flex-col items-end justify-center flex-shrink-0">
                    <div className="flex items-baseline gap-0.5">
                        <span className="hero-strip-pct">{completionPercentage}</span>
                        <span className="hero-strip-pct-unit">%</span>
                    </div>
                    <p className="text-micro text-muted-foreground tabular-mono text-right">
                        {completedBlocks}/{totalBlocks} blocks
                    </p>
                    <p className="text-nano text-muted-foreground tabular-mono text-right">
                        {completedMinutes}m done
                    </p>
                </div>
            </div>

            {/* ── DESKTOP: Full arc layout (unchanged) ── */}
            <div className="hidden md:block mb-4">
                <h1 className="font-display text-3xl md:text-4xl text-foreground">
                    {currentDate}
                </h1>
                <p className="font-mono text-sm text-muted-foreground mt-1 tabular-mono">
                    {currentTime}
                </p>
            </div>

            <div className="hidden md:flex relative items-end gap-6">
                <div className="relative w-48 h-28 md:w-56 md:h-32 flex-shrink-0">
                    <svg viewBox="0 0 260 140" className="w-full h-full" style={{ overflow: 'visible' }}>
                        <path
                            d={`M 10 130 A ${radius} ${radius} 0 0 1 250 130`}
                            fill="none"
                            stroke="hsl(var(--muted) / 0.3)"
                            strokeWidth={strokeWidth}
                            strokeLinecap="round"
                        />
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
                        {completionRate > 0 && (
                            <path
                                d={`M 10 130 A ${radius} ${radius} 0 0 1 250 130`}
                                fill="none"
                                stroke="hsl(var(--primary))"
                                strokeWidth={strokeWidth + 2}
                                strokeLinecap="round"
                                strokeDasharray={`${circumference}`}
                                strokeDashoffset={circumference - completionArcLength}
                                style={{ transition: 'stroke-dashoffset 800ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                            />
                        )}
                        {timeProgress > 0 && timeProgress < 1 && (
                            <circle
                                cx={130 - radius * Math.cos(Math.PI * timeProgress)}
                                cy={130 - radius * Math.sin(Math.PI * timeProgress)}
                                r={4}
                                fill="hsl(var(--primary))"
                                className="pulse-glow"
                            />
                        )}
                    </svg>
                </div>

                <div className="flex-1 flex flex-col justify-end pb-1 gap-3">
                    <div>
                        <div className="flex items-baseline gap-2">
                            <span className="font-display text-5xl md:text-6xl text-foreground tabular-mono">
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

                    <div className="mt-2">
                        <div className="flex justify-between text-xs text-muted-foreground mb-1">
                            <span>6 AM</span>
                            <span>{timePercentage}% of day</span>
                            <span>11 PM</span>
                        </div>
                        <div className="h-1 bg-muted rounded-full overflow-hidden">
                            <div
                                className="h-full bg-primary/40 rounded-full origin-left"
                                style={{ transform: `scaleX(${timePercentage / 100})`, transition: 'transform 600ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
