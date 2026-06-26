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

function LivingJournalFlame({ 
    learningStreak, 
    checkInStreak 
}: { 
    learningStreak: number; 
    checkInStreak: number; 
}) {
    const isLearningActive = learningStreak > 0
    const isCheckInActive = checkInStreak > 0
    const hasHarmony = isLearningActive && isCheckInActive

    // Level calculations for sizes/effects
    let learningLevel = 0
    if (isLearningActive) {
        learningLevel = 1
        if (learningStreak >= 7) learningLevel = 2
        if (learningStreak >= 30) learningLevel = 3
        if (learningStreak >= 100) learningLevel = 4
    }

    let checkInLevel = 0
    if (isCheckInActive) {
        checkInLevel = 1
        if (checkInStreak >= 7) checkInLevel = 2
        if (checkInStreak >= 30) checkInLevel = 3
        if (checkInStreak >= 100) checkInLevel = 4
    }

    // Colors mapping for wabi-sabi aesthetics
    // Learning (Outer Flame): Terracotta & Rust Clay HSL hues
    const learningColorMap = {
        0: '#a8a29e', // stone grey (inactive)
        1: '#c38e70', // soft terracotta clay
        2: '#b05b4b', // deep rust clay
        3: '#993f35', // dark crimson clay
        4: '#802f27', // rich iron oxide
    }

    // Check-in (Inner Core): Warm Amber & Gold HSL hues
    const checkInColorMap = {
        0: 'transparent',
        1: '#fbbf24', // soft warm gold
        2: '#f59e0b', // vibrant amber
        3: '#d97706', // deep bronze amber
        4: '#b45309', // honey amber
    }

    const outerColor = learningColorMap[learningLevel as keyof typeof learningColorMap] || learningColorMap[0]
    const innerColor = checkInColorMap[checkInLevel as keyof typeof checkInColorMap] || checkInColorMap[0]

    return (
        <div className="relative flex items-center justify-center">
            {/* Ambient Harmony Aura Glow (if both streaks are active) */}
            {hasHarmony && (
                <div 
                    className="absolute inset-0 rounded-full blur-xl animate-pulse transition-all duration-1000 bg-gradient-to-br from-amber-400/20 to-orange-500/20"
                    style={{ 
                        width: '54px',
                        height: '54px',
                    }}
                />
            )}
            {/* Outer learning glow if check-in is inactive */}
            {!hasHarmony && isLearningActive && (
                <div 
                    className="absolute inset-0 rounded-full blur-xl opacity-75 bg-[#c38e70]/15"
                    style={{ 
                        width: '44px',
                        height: '44px',
                    }}
                />
            )}

            <svg 
                width="56" 
                height="56" 
                viewBox="0 0 100 100" 
                fill="none" 
                className={`relative z-10 transition-transform duration-500 hover:scale-110 active:scale-95 ${isLearningActive ? 'animate-pulse' : ''}`}
            >
                {/* Outer Flame (Deep Work / Learning Streak) */}
                <path 
                    d="M50,12 C55,28 72,44 72,62 C72,78 59,86 50,86 C41,86 28,78 28,62 C28,44 45,28 50,12 Z" 
                    fill={outerColor}
                    opacity={isLearningActive ? "0.85" : "0.3"}
                    className="origin-bottom transition-all duration-700"
                    style={{ transformOrigin: '50px 86px' }}
                />
                
                {/* Inner Flame (Mindfulness / Check-In Streak) */}
                {isCheckInActive && (
                    <path 
                        d="M50,30 C53,40 64,50 64,65 C64,75 56,79 50,79 C44,79 36,75 36,65 C36,50 47,40 50,30 Z" 
                        fill={innerColor}
                        opacity="0.9"
                        className="origin-bottom transition-all duration-500"
                        style={{ transformOrigin: '50px 79px' }}
                    />
                )}

                {/* Hot Center / Heart Core (Radiant balance element) */}
                {hasHarmony && (
                    <path 
                        d="M50,46 C52,53 56,59 56,66 C56,71 53,73 50,73 C47,73 44,71 44,66 C44,59 48,53 50,46 Z" 
                        fill="#fef08a" // glowing pale yellow core
                        className="origin-bottom transition-all duration-300"
                        style={{ transformOrigin: '50px 73px' }}
                    />
                )}

                {/* Sparkling Harmony Embers */}
                {hasHarmony && (
                    <>
                        <circle cx="24" cy="46" r="2" fill="#fbbf24" className="animate-bounce" style={{ animationDelay: '0.2s', animationDuration: '2s' }} />
                        <circle cx="76" cy="50" r="1.5" fill="#c38e70" className="animate-bounce" style={{ animationDelay: '0.5s', animationDuration: '2.5s' }} />
                        <circle cx="50" cy="20" r="1" fill="#fef08a" className="animate-bounce" style={{ animationDelay: '0.8s', animationDuration: '1.8s' }} />
                    </>
                )}
            </svg>
        </div>
    )
}

export function DailyStreakCard({ userId }: DailyStreakCardProps) {
    const [streak, setStreak] = useState<DailyStreakData | null>(null)
    const [checkInStreak, setCheckInStreak] = useState<number>(0)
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
                    setCheckInStreak(data.checkInStreak || 0)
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
            {/* Top Row: SVG Double-Flame & Progress */}
            <div className="flex items-center gap-5">
                {/* Flame Illustration with Hover Parchment Legend */}
                <div className="relative flex-shrink-0 flex flex-col items-center justify-center group/flame">
                    <LivingJournalFlame learningStreak={currentStreak} checkInStreak={checkInStreak} />
                    
                    <div className="text-center mt-1">
                        <span className={`font-serif text-3xl font-bold tracking-tight tabular-mono leading-none ${currentStreak > 0 ? 'text-primary' : 'text-muted-foreground/60'}`}>
                            {currentStreak}
                        </span>
                        <p className="text-[10px] text-muted-foreground/50 font-medium uppercase tracking-wider mt-0.5 leading-none">
                            {currentStreak === 1 ? 'day' : 'days'}
                        </p>
                    </div>

                    {/* Interactive Wabi-Sabi Parchment Legend Popup */}
                    <div className="absolute left-1/2 bottom-full mb-3 z-50 hidden group-hover/flame:block w-64 p-4 bg-[#fdfaf2] text-[#2c2621] border border-[#d2c2ad] rounded-lg shadow-xl font-serif text-xs leading-relaxed transform -translate-x-1/2 border-l-4 border-l-[#c38e70] pointer-events-none">
                        <div className="border-b border-[#ebdcb9] pb-1.5 mb-2 font-bold text-center flex items-center justify-between text-stone-800">
                            <span>Double-Flame Harmony</span>
                            <span className="text-[10px] text-amber-800 bg-[#ebdcb9]/40 px-1.5 py-0.5 rounded">Alignment</span>
                        </div>
                        <div className="space-y-2.5">
                            <div className="flex items-start gap-2">
                                <span className="text-lg leading-none mt-0.5">🔥</span>
                                <div>
                                    <strong className="text-[#a26b4c]">Outer Clay Flame:</strong>
                                    <p className="text-[11px] font-sans mt-0.5 text-stone-600">Deep Work Streak ({currentStreak}d). Fuelled by completing daily scheduled blocks.</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-2">
                                <span className="text-lg leading-none mt-0.5">✨</span>
                                <div>
                                    <strong className="text-amber-700">Inner Gold Core:</strong>
                                    <p className="text-[11px] font-sans mt-0.5 text-stone-600">Mindfulness Streak ({checkInStreak}d). Maintained through consecutive daily check-ins.</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-2 border-t border-[#ebdcb9]/50 pt-2">
                                <span className="text-lg leading-none mt-0.5">🌿</span>
                                <div>
                                    <strong className="text-stone-800">Harmony Aura:</strong>
                                    <p className="text-[11px] font-sans mt-0.5 text-stone-600">Unified gold glow. Ignites when action (Deep Work) and reflection (Check-In) are in absolute balance.</p>
                                </div>
                            </div>
                            <div className="border-t border-[#ebdcb9] pt-2 mt-1 text-[10px] text-stone-500 italic text-center leading-normal">
                                &ldquo;Wabi-sabi wisdom: Speed is nothing without direction; action is empty without reflection.&rdquo;
                            </div>
                        </div>
                        {/* Downward triangle arrow */}
                        <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-8 border-r-8 border-t-8 border-l-transparent border-r-transparent border-t-[#fdfaf2] filter drop-shadow-[0_1px_0_rgba(210,194,173,0.5)]" />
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
