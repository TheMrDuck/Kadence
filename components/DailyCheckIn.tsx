'use client'

import { useState, useEffect, useRef } from 'react'
import confetti from 'canvas-confetti'
import MoodSelector, { MOODS } from './MoodSelector'
import MoodTrajectoryModal from './MoodTrajectoryModal'
import { Check, Flame, Sparkles } from 'lucide-react'
import Portal from './Portal'

interface CheckInDay {
    date: string
    checked: boolean
}

export default function DailyCheckIn() {
    const [checkIns, setCheckIns] = useState<CheckInDay[]>([])
    const [todayChecked, setTodayChecked] = useState(false)
    const [streak, setStreak] = useState(0)
    const [showReward, setShowReward] = useState(false)
    const [showMoodSelector, setShowMoodSelector] = useState(false)
    const [todayMood, setTodayMood] = useState<number | null>(null)
    const [selectedDate, setSelectedDate] = useState<string | null>(null)

    const fetchedRef = useRef(false)

    useEffect(() => {
        if (!fetchedRef.current) {
            fetchedRef.current = true
            loadCheckIns()
            loadTodayMood()
        }
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    const loadCheckIns = async () => {
        const stored = localStorage.getItem('dailyCheckIns')
        let localCheckIns: CheckInDay[] = stored ? JSON.parse(stored) : []

        try {
            const response = await fetch('/api/lifecycle?checkins=true')
            const data = await response.json()
            if (data.success && data.data?.dates) {
                for (const dateStr of data.data.dates) {
                    if (!localCheckIns.some(c => c.date === dateStr)) {
                        localCheckIns.push({ date: dateStr, checked: true })
                    }
                }
                localStorage.setItem('dailyCheckIns', JSON.stringify(localCheckIns))
            }
        } catch {
            // Use local data
        }

        const todayDate = getDateString(new Date())
        setTodayChecked(!!localCheckIns.find(c => c.date === todayDate)?.checked)
        setCheckIns(localCheckIns)
        calculateStreak(localCheckIns)
    }

    const loadTodayMood = async () => {
        try {
            const response = await fetch('/api/moods?days=1')
            const data = await response.json()
            if (data.success && data.data.entries.length > 0) {
                setTodayMood(data.data.entries[0].mood)
            }
        } catch {
            // Ignore
        }
    }

    const getDateString = (date: Date) => date.toISOString().split('T')[0]

    const calculateStreak = (checkIns: CheckInDay[]) => {
        const sorted = [...checkIns]
            .filter(c => c.checked)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        
        let currentStreak = 0
        const today = getDateString(new Date())
        const yesterday = getDateString(new Date(Date.now() - 86400000))
        
        for (let i = 0; i < sorted.length; i++) {
            if (i === 0 && (sorted[i].date === today || sorted[i].date === yesterday)) {
                currentStreak++
            } else if (i > 0) {
                const diffDays = (new Date(sorted[i - 1].date).getTime() - new Date(sorted[i].date).getTime()) / 86400000
                if (diffDays === 1) currentStreak++
                else break
            }
        }
        setStreak(currentStreak)
    }

    const recordCheckIn = async (todayDateStr: string) => {
        const newCheckIns = [...checkIns]
        const existingIndex = newCheckIns.findIndex(c => c.date === todayDateStr)
        
        if (existingIndex >= 0) newCheckIns[existingIndex].checked = true
        else newCheckIns.push({ date: todayDateStr, checked: true })

        localStorage.setItem('dailyCheckIns', JSON.stringify(newCheckIns))
        setCheckIns(newCheckIns)
        setTodayChecked(true)

        try {
            await fetch('/api/lifecycle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'checkin', date: todayDateStr }),
            })
        } catch {
            // Saved locally
        }

        setStreak(streak + 1)
    }

    const handleCheckIn = async () => {
        if (todayChecked && todayMood !== null) return

        const todayDateStr = getDateString(new Date())

        // If not checked in yet, record check-in
        if (!todayChecked) {
            await recordCheckIn(todayDateStr)
            confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } })

            const lastCelebration = localStorage.getItem('lastCheckInCelebration')
            if (!lastCelebration || lastCelebration !== todayDateStr) {
                localStorage.setItem('lastCheckInCelebration', todayDateStr)
                setTimeout(() => {
                    confetti({ particleCount: 80, spread: 100, origin: { y: 0.6 } })
                }, 500)
            }
        }

        // If no mood yet, show mood selector
        if (!todayMood) {
            setShowMoodSelector(true)
        }
    }

    const handleMoodSelected = async (mood: number) => {
        setTodayMood(mood)
        setShowMoodSelector(false)

        // If not checked in yet, also record check-in with mood
        if (!todayChecked) {
            const todayDateStr = getDateString(new Date())
            await recordCheckIn(todayDateStr)
            confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } })
        }

        setShowReward(true)
    }

    const last7Days = Array.from({ length: 7 }, (_, i) => {
        const date = new Date()
        date.setDate(date.getDate() - (6 - i))
        return {
            date: getDateString(date),
            dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
            dayNum: date.getDate(),
            checked: checkIns.some(c => c.date === getDateString(date) && c.checked),
            isToday: i === 6,
        }
    })

    const isComplete = todayChecked && todayMood !== null

    return (
        <>
            <div>
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <Flame size={16} className={streak > 0 ? 'text-amber-500 fire-glow' : 'text-muted-foreground/40'} />
                        <span className={`font-serif text-2xl tabular-mono ${streak > 0 ? 'fire-glow text-primary' : 'text-muted-foreground/60'}`}>
                            {streak}
                        </span>
                        <span className="text-xs text-muted-foreground/60">
                            {streak === 1 ? 'day' : 'days'}
                        </span>
                    </div>
                    <button
                        onClick={handleCheckIn}
                        disabled={isComplete}
                        className={`touch-target-sm flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            isComplete
                                ? 'bg-primary/10 text-primary border border-primary/20'
                                : todayChecked && !todayMood
                                    ? 'bg-amber-500/10 text-amber-600 border border-amber-500/30 animate-pulse'
                                    : 'bg-primary text-primary-foreground hover:bg-primary/90 border border-primary'
                        }`}
                        aria-label={isComplete ? 'Checked in today' : todayChecked ? 'Log mood to complete check-in' : 'Check in with mood'}
                    >
                        {isComplete ? (
                            <><Check size={14} /> Checked in</>
                        ) : todayChecked ? (
                            <><Check size={14} /> Mood?</>
                        ) : 'Check in'}
                    </button>
                </div>

                <div className="grid grid-cols-7 gap-1.5 mb-4">
                    {last7Days.map((day) => (
                        <button
                            key={day.date}
                            onClick={() => setSelectedDate(day.date)}
                            className={`aspect-square rounded-lg flex flex-col items-center justify-center text-[10px] transition-all cursor-pointer hover:scale-105 active:scale-95
                                ${day.checked
                                    ? 'bg-primary/15 text-primary border border-primary/20 hover:bg-primary/25'
                                    : day.isToday
                                        ? 'bg-primary/5 border border-primary/30 text-primary/70 hover:bg-primary/10'
                                        : 'bg-muted/20 text-muted-foreground/40 border border-border/30 hover:bg-muted/30'
                                }`}
                            aria-label={`${day.dayName} ${day.dayNum} — tap to see mood trajectory`}
                        >
                            <span className="text-[8px] leading-none opacity-60">{day.dayName.charAt(0)}</span>
                            <span className="font-medium leading-none mt-0.5 tabular-mono">{day.dayNum}</span>
                        </button>
                    ))}
                </div>

                <div className="pt-3 border-t border-border/30">
                    {!todayMood ? (
                        <>
                            <button
                                onClick={() => setShowMoodSelector(!showMoodSelector)}
                                className="w-full flex items-center justify-between text-xs text-muted-foreground/60 hover:text-foreground transition-colors"
                                aria-expanded={showMoodSelector}
                                aria-controls="mood-selector"
                            >
                                <span>How are you feeling?</span>
                                <span className="text-muted-foreground/40">{showMoodSelector ? '▲' : '▼'}</span>
                            </button>
                            {showMoodSelector && (
                                <div id="mood-selector" className="mt-3 animate-fade-in">
                                    <MoodSelector
                                        onMoodSelected={handleMoodSelected}
                                    />
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground/60 flex items-center gap-2">
                                <span className="text-sm">{MOODS[todayMood - 1].emoji}</span>
                                <span>{MOODS[todayMood - 1].label}</span>
                            </span>
                            <button
                                onClick={() => { setTodayMood(null); setShowMoodSelector(true) }}
                                className="text-xs text-muted-foreground/40 hover:text-foreground transition-colors py-1"
                                aria-label="Change mood"
                            >
                                Change
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {showReward && (
                <Portal>
                    <div 
                        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in overflow-y-auto py-6"
                        onClick={() => setShowReward(false)}
                    >
                        <div 
                            className="bg-card border border-primary/30 journal-card-sketch journal-paper-shadow relative paper-grain max-h-[90vh] overflow-y-auto my-auto scrollbar-ink p-8 max-w-sm w-full text-center shadow-2xl"
                            onClick={e => e.stopPropagation()}
                        >
                            <div className="text-6xl mb-4 animate-bounce flex items-center justify-center">
                                <Sparkles className="text-primary fire-glow" size={48} />
                            </div>
                            <h2 className="font-serif text-xl text-foreground mb-2 italic">Daily Check-in!</h2>
                            <p className="text-muted-foreground/70 text-sm mb-4">
                                You&apos;ve checked in for today. Keep the streak alive!
                            </p>
                            <div className="flex items-center justify-center gap-2 text-2xl font-bold text-primary mb-6 fire-glow">
                                <Flame size={24} className="text-amber-500" />
                                <span className="tabular-mono">{streak} Day{streak !== 1 ? 's' : ''}</span>
                            </div>
                            <button
                                onClick={() => setShowReward(false)}
                                className="w-full py-3 px-6 bg-primary text-primary-foreground rounded-xl font-medium text-sm hover:bg-primary/90 transition-all"
                            >
                                Continue
                            </button>
                        </div>
                    </div>
                </Portal>
            )}

            {selectedDate && (
                <MoodTrajectoryModal
                    date={selectedDate}
                    onClose={() => setSelectedDate(null)}
                />
            )}
        </>
    )
}
