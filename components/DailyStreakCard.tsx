'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

interface DailyStreakData {
    currentStreak: number
    longestStreak: number
    lastActiveDate: string | null
    streakActiveToday: boolean
}

interface TodayProgress {
    tasksCompleted: number
    totalTasks: number
    completionRate: number
}

interface DailyStreakCardProps {
    userId?: string
}

function LivingJournalFlame({ streak, active }: { streak: number; active: boolean }) {
    let level = 0
    if (active && streak > 0) {
        level = 1
        if (streak >= 7) level = 2
        if (streak >= 30) level = 3
        if (streak >= 100) level = 4
    }

    const colorMap = {
        0: { outer: 'var(--muted-foreground)', inner: 'var(--muted)', core: 'var(--muted)', glow: 'transparent' },
        1: { outer: '#f97316', inner: '#f59e0b', core: '#fef08a', glow: 'rgba(249, 115, 22, 0.2)' },
        2: { outer: '#ef4444', inner: '#f97316', core: '#fef08a', glow: 'rgba(239, 68, 68, 0.35)' },
        3: { outer: '#ec4899', inner: '#f43f5e', core: '#ffedd5', glow: 'rgba(236, 72, 153, 0.45)' },
        4: { outer: '#fbbf24', inner: '#f59e0b', core: '#ffffff', glow: 'rgba(251, 191, 36, 0.6)' },
    }
    const flameColors = colorMap[level as keyof typeof colorMap] || colorMap[0]

    return (
        <div className="relative group cursor-pointer flex items-center justify-center">
            {/* Ambient Aura Glow */}
            {active && (
                <div 
                    className="absolute inset-0 rounded-full blur-xl transition-all duration-1000 group-hover:scale-125"
                    style={{ 
                        backgroundColor: flameColors.glow,
                        width: level >= 3 ? '52px' : '40px',
                        height: level >= 3 ? '52px' : '40px',
                    }}
                />
            )}
            <svg 
                width={level >= 3 ? '60' : '48'} 
                height={level >= 3 ? '60' : '48'} 
                viewBox="0 0 100 100" 
                fill="none" 
                className={`relative z-10 transition-transform duration-500 hover:scale-110 active:scale-95 ${active ? 'animate-pulse' : ''}`}
            >
                {/* Outer Flame Lick */}
                <path 
                    d="M50,15 C55,30 70,45 70,62 C70,77.5 58.8,85 50,85 C41.2,85 30,77.5 30,62 C30,45 45,30 50,15 Z" 
                    fill={flameColors.outer}
                    opacity="0.85"
                    className="origin-bottom transition-all duration-700"
                    style={{ transformOrigin: '50px 85px' }}
                />
                
                {/* Middle Flame Lick */}
                {level >= 1 && (
                    <path 
                        d="M50,32 C53,42 62,52 62,65 C62,74.5 56.6,79 50,79 C43.4,79 38,74.5 38,65 C38,52 47,42 50,32 Z" 
                        fill={flameColors.inner}
                        opacity="0.9"
                        className="origin-bottom transition-all duration-500 animate-wiggle"
                        style={{ transformOrigin: '50px 79px' }}
                    />
                )}

                {/* Core/Hotcenter */}
                {level >= 2 && (
                    <path 
                        d="M50,48 C52,55 56,61 56,68 C56,73.5 53.4,75 50,75 C46.6,75 44,73.5 44,68 C44,61 48,55 50,48 Z" 
                        fill={flameColors.core}
                        className="origin-bottom transition-all duration-300"
                        style={{ transformOrigin: '50px 75px' }}
                    />
                )}

                {/* Sparkling Embers */}
                {level >= 3 && (
                    <>
                        <circle cx="28" cy="48" r="2" fill={flameColors.inner} className="animate-bounce" style={{ animationDelay: '0.2s', animationDuration: '2s' }} />
                        <circle cx="72" cy="52" r="1.5" fill={flameColors.outer} className="animate-bounce" style={{ animationDelay: '0.5s', animationDuration: '2.5s' }} />
                        <circle cx="50" cy="22" r="1" fill={flameColors.core} className="animate-bounce" style={{ animationDelay: '0.8s', animationDuration: '1.8s' }} />
                    </>
                )}
            </svg>
        </div>
    )
}

export function DailyStreakCard({ userId }: DailyStreakCardProps) {
    const [streak, setStreak] = useState<DailyStreakData | null>(null)
    const [todayProgress, setTodayProgress] = useState<TodayProgress | null>(null)
    const [recentCompletions, setRecentCompletions] = useState<any[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchStreak() {
            try {
                const res = await fetch(`/api/daily-streak?type=status`)
                if (res.ok) {
                    const data = await res.json()
                    setStreak(data.dailyStreak)
                    setTodayProgress(data.todayProgress)
                    setRecentCompletions(data.recentCompletions || [])
                }
            } catch (error) {
                console.error('Failed to fetch streak:', error)
            } finally {
                setLoading(false)
            }
        }

        fetchStreak()

        const handleRefresh = () => fetchStreak()
        window.addEventListener('blockCompleted', handleRefresh)
        window.addEventListener('streakRefresh', handleRefresh)
        return () => {
            window.removeEventListener('blockCompleted', handleRefresh)
            window.removeEventListener('streakRefresh', handleRefresh)
        }
    }, [userId])

    if (loading) {
        return (
            <div className="animate-pulse space-y-4">
                <div className="flex gap-4 items-center">
                    <div className="w-12 h-12 bg-muted/50 rounded-full"></div>
                    <div className="flex-1 space-y-2">
                        <div className="h-4 bg-muted/50 rounded w-1/3"></div>
                        <div className="h-2 bg-muted/50 rounded w-full"></div>
                    </div>
                </div>
            </div>
        )
    }

    const progress = todayProgress?.totalTasks && todayProgress.totalTasks > 0
        ? todayProgress.completionRate
        : 0
    const isComplete = progress >= 0.99
    const currentStreak = streak?.currentStreak || 0
    const longestStreak = streak?.longestStreak || 0
    const displayPercentage = todayProgress?.totalTasks && todayProgress.totalTasks > 0
        ? Math.round(progress * 100)
        : 0

    // Construct the 7-day mini heatmap from completion records
    const last7Days = Array.from({ length: 7 }, (_, i) => {
        const date = new Date()
        date.setDate(date.getDate() - (6 - i))
        const dateStr = date.toISOString().split('T')[0]
        const completion = recentCompletions.find(c => c.date === dateStr)
        return {
            date: dateStr,
            dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
            dayNum: date.getDate(),
            rate: completion ? completion.completionRate : 0,
            tasksCompleted: completion ? completion.tasksCompleted : 0,
            totalTasks: completion ? completion.totalTasks : 0,
            isToday: i === 6,
        }
    })

    return (
        <div className="space-y-4">
            {/* Top Row: SVG Flame & Progress */}
            <div className="flex items-center gap-5">
                {/* Flame Illustration */}
                <div className="flex-shrink-0 flex flex-col items-center justify-center">
                    <LivingJournalFlame streak={currentStreak} active={currentStreak > 0} />
                    <div className="text-center mt-1">
                        <span className={`font-serif text-3xl font-bold tracking-tight tabular-mono leading-none ${currentStreak > 0 ? 'text-primary' : 'text-muted-foreground/60'}`}>
                            {currentStreak}
                        </span>
                        <p className="text-[10px] text-muted-foreground/50 font-medium uppercase tracking-wider mt-0.5 leading-none">
                            {currentStreak === 1 ? 'day' : 'days'}
                        </p>
                    </div>
                </div>

                {/* Custom Serif Divider */}
                <div className="w-px h-16 bg-border/40" />

                {/* Progress */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between mb-1.5">
                        <span className="text-xs font-serif italic text-muted-foreground">Today&apos;s Entry</span>
                        <span className="font-mono text-[11px] tabular-mono text-foreground/80">
                            {todayProgress?.tasksCompleted || 0}<span className="text-muted-foreground/45">/{todayProgress?.totalTasks || 0}</span>
                        </span>
                    </div>

                    {/* Progress bar — ink fill style */}
                    <div className="h-2 bg-muted/30 rounded-full overflow-hidden border border-border/10" role="progressbar" aria-valuenow={displayPercentage} aria-valuemin={0} aria-valuemax={100} aria-label="Today's progress">
                        <motion.div
                            className="h-full rounded-full ink-fill bg-primary"
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(displayPercentage, 100)}%` }}
                            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                        />
                    </div>

                    <div className="flex items-center justify-between mt-2">
                        <p className="text-[10px] text-muted-foreground/60 font-serif italic">
                            {isComplete && todayProgress?.totalTasks
                                ? 'Journal entry complete.'
                                : todayProgress?.totalTasks
                                    ? `${displayPercentage}% inked`
                                    : 'No entries yet'}
                        </p>
                        {longestStreak > 0 && (
                            <p className="text-[10px] text-muted-foreground/50 tabular-mono">
                                Record: {longestStreak}d
                            </p>
                        )}
                    </div>
                </div>

                {/* Spring Complete Badge */}
                {isComplete && (
                    <motion.div
                        initial={{ scale: 0, rotate: -15 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                        className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center"
                    >
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path d="M2 7L5.5 10.5L12 3.5" stroke="hsl(var(--primary))" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                    </motion.div>
                )}
            </div>

            {/* Bottom Row: 7-Day Completion Heatmap */}
            <div className="border-t border-border/20 pt-3">
                <p className="text-[9px] text-muted-foreground/50 font-medium uppercase tracking-wider mb-2">
                    7-Day Completion Heatmap
                </p>
                <div className="grid grid-cols-7 gap-1">
                    {last7Days.map((day) => {
                        const hasActivity = day.totalTasks > 0
                        const rate = day.rate

                        let circleBg = 'bg-muted/10 border border-border/10 text-muted-foreground/30'
                        let dotGlow = ''

                        if (hasActivity) {
                            if (rate >= 0.99) {
                                circleBg = 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                                dotGlow = 'ring-1 ring-primary/40'
                            } else if (rate >= 0.5) {
                                circleBg = 'bg-primary/50 text-primary-foreground border border-primary/20'
                            } else if (rate > 0) {
                                circleBg = 'bg-primary/20 text-primary border border-primary/10'
                            }
                        }

                        return (
                            <div key={day.date} className="flex flex-col items-center gap-1">
                                <span className="text-[8px] text-muted-foreground/40 font-medium uppercase leading-none">
                                    {day.dayName.charAt(0)}
                                </span>
                                <div
                                    className={`w-7 h-7 rounded-full flex flex-col items-center justify-center text-[10px] font-bold transition-all relative ${circleBg} ${dotGlow} ${
                                        day.isToday ? 'ring-2 ring-primary/30 ring-offset-1 ring-offset-background' : ''
                                    }`}
                                    title={hasActivity ? `${day.tasksCompleted}/${day.totalTasks} completed (${Math.round(rate * 100)}%)` : 'No tasks scheduled'}
                                >
                                    <span className="tabular-mono text-[9px]">{day.dayNum}</span>
                                    {day.isToday && (
                                        <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-primary rounded-full ring-1 ring-background" />
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}
