'use client'

import { useEffect, useState, useCallback } from 'react'

export function getGreeting(hour: number): string {
    if (hour < 5) return 'Good night'
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
}

interface JournalPageHeaderProps {
    totalBlocks: number
    totalMinutes: number
}

export default function JournalPageHeader({
    totalBlocks: initialTotalBlocks,
    totalMinutes: initialTotalMinutes,
}: JournalPageHeaderProps) {
    const [mounted, setMounted] = useState(false)
    const [greeting, setGreeting] = useState('')
    const [currentTime, setCurrentTime]           = useState('')
    const [currentDateFull, setCurrentDateFull]   = useState('')
    const [currentDateShort, setCurrentDateShort] = useState('')
    const [dayOfWeek, setDayOfWeek]               = useState('')
    const [completedBlocks, setCompletedBlocks]   = useState(0)
    const [totalBlocks, setTotalBlocks]           = useState(initialTotalBlocks)
    const [timeProgress, setTimeProgress]         = useState(0)
    const [loading, setLoading]                   = useState(true)

    const fetchProgress = useCallback(async () => {
        try {
            const res = await fetch('/api/weekly-plan', { cache: 'no-store' })
            if (res.ok) {
                const data = await res.json()
                if (data.success && data.data?.days) {
                    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' })
                    const todaysBlocks = data.data.days.filter((b: any) => b.dayOfWeek === today)
                    const done = todaysBlocks.filter((b: any) => b.isCompleted).length
                    setCompletedBlocks(done)
                    setTotalBlocks(todaysBlocks.length || initialTotalBlocks)
                }
            }
        } catch {
            // Ignore
        } finally {
            setLoading(false)
        }
    }, [initialTotalBlocks])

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

    // Time updates
    useEffect(() => {
        const update = () => {
            const now = new Date()
            const h = now.getHours()
            const m = now.getMinutes()
            setCurrentTime(
                `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
            )
            setGreeting(getGreeting(h))
            // Full date: "Monday, 4th August 2026"
            setCurrentDateFull(now.toLocaleDateString('en-GB', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
            }))
            // Short: "4 Aug"
            setCurrentDateShort(now.toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
            }))
            setDayOfWeek(now.toLocaleDateString('en-US', { weekday: 'long' }))
            // Time of day progress (6am–10pm = full day)
            const totalDayMinutes = 16 * 60 // 6am to 10pm
            const elapsedMinutes  = Math.max(0, (h - 6) * 60 + m)
            setTimeProgress(Math.min(100, (elapsedMinutes / totalDayMinutes) * 100))
        }
        update()
        const interval = setInterval(update, 30_000)
        return () => clearInterval(interval)
    }, [])

    if (!mounted) return <div className="journal-page-header min-h-[100px]" />

    const progressPct = totalBlocks > 0 ? Math.round((completedBlocks / totalBlocks) * 100) : 0
    const dayOfYear = typeof window !== 'undefined'
        ? Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24))
        : 1

    // Entry line — natural language description of today's state
    const entryLine = loading
        ? 'Loading today\'s plan…'
        : totalBlocks === 0
        ? 'No tasks planned yet. Add a focus block to begin.'
        : completedBlocks === 0
        ? `${totalBlocks} chapter${totalBlocks !== 1 ? 's' : ''} waiting to be written.`
        : completedBlocks === totalBlocks
        ? `All ${totalBlocks} chapters written. Today's story is complete.`
        : `${completedBlocks} of ${totalBlocks} chapters written. ${totalBlocks - completedBlocks} remaining.`

    return (
        <header className="journal-page-header" role="banner">
            {/* Date and progress row */}
            <div className="flex items-start justify-between gap-4">

                {/* Date — display type, italic */}
                <div>
                    {/* Folio header rubric */}
                    <div className="flex items-center gap-2 mb-1.5" aria-hidden="true">
                        <span className="text-[0.625rem] font-mono uppercase tracking-[0.15em] px-2 py-0.5 rounded border border-primary/25 bg-primary/10 text-primary font-semibold">
                            Folio · No. {dayOfYear || '01'}
                        </span>
                        <span className="text-[0.625rem] text-muted-foreground/70 font-mono tracking-widest uppercase">
                            Living Chronicle
                        </span>
                    </div>

                    {/* Day label */}
                    <p className="type-overline mb-1">
                        {currentTime && (
                            <span className="type-mono-sm mr-2 opacity-70">
                                {currentTime}
                            </span>
                        )}
                        {greeting}
                    </p>

                    {/* Full date — the journal entry header */}
                    <h1
                        className="journal-page-date"
                        aria-label={currentDateFull}
                    >
                        {currentDateFull || 'Today'}
                    </h1>

                    {/* Hand-drawn ink underline */}
                    <div className="relative mt-1 mb-2 max-w-xs opacity-75" aria-hidden="true">
                        <svg className="w-full h-2 text-primary" viewBox="0 0 280 8" fill="none" preserveAspectRatio="none">
                            <path d="M2,5 Q70,1 140,5 T278,4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                    </div>

                    {/* Entry line */}
                    <p className="journal-page-entry-line">
                        {entryLine}
                    </p>
                </div>

                {/* Progress ring — small, watch-face style */}
                <div className="flex-shrink-0 pt-1">
                    <ProgressRing
                        percentage={progressPct}
                        timeProgress={timeProgress}
                        loading={loading}
                        completedBlocks={completedBlocks}
                        totalBlocks={totalBlocks}
                    />
                </div>

            </div>
        </header>
    )
}

/* ── Progress Ring — analog watch face style ── */
function ProgressRing({
    percentage,
    timeProgress,
    loading,
    completedBlocks,
    totalBlocks,
}: {
    percentage: number
    timeProgress: number
    loading: boolean
    completedBlocks: number
    totalBlocks: number
}) {
    const size          = 72
    const strokeW       = 4
    const radius        = (size - strokeW * 2) / 2
    const circumference = 2 * Math.PI * radius
    const taskOffset    = circumference - (percentage / 100) * circumference
    const timeOffset    = circumference - (timeProgress / 100) * circumference

    return (
        <div
            className="ring-progress"
            style={{ width: size, height: size }}
            role="img"
            aria-label={`${percentage}% of tasks complete, ${Math.round(timeProgress)}% of the day elapsed`}
        >
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
                {/* Track — time of day (very faint) */}
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    strokeWidth={strokeW - 1}
                    stroke="hsl(var(--border) / 0.4)"
                    strokeDasharray={circumference}
                    strokeDashoffset={loading ? circumference : timeOffset}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dashoffset 1s linear' }}
                />
                {/* Progress ring — task completion */}
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius - strokeW}
                    fill="none"
                    strokeWidth={strokeW}
                    stroke="hsl(var(--primary))"
                    strokeDasharray={circumference}
                    strokeDashoffset={loading ? circumference : taskOffset}
                    strokeLinecap="round"
                    className="animate-arc-draw"
                    style={{
                        filter: percentage > 0 ? 'drop-shadow(0 0 4px hsl(var(--primary) / 0.35))' : 'none',
                    }}
                />
            </svg>

            {/* Center label */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="font-display text-[1rem] font-light leading-none tracking-tight text-foreground">
                    {loading ? '—' : `${percentage}%`}
                </span>
            </div>
        </div>
    )
}
