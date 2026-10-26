'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { fireConfetti } from '@/lib/confetti'
import MoodSelector, { MOODS } from './MoodSelector'
import MoodTrajectoryModal from './MoodTrajectoryModal'
import { Flame, Sparkles } from 'lucide-react'
import Portal from './Portal'
import { DrawablyButton } from 'drawably/react'

interface CheckInDay {
    date: string
    checked: boolean
}

export default function DailyCheckIn() {
    const [checkIns, setCheckIns] = useState<CheckInDay[]>([])
    const [todayChecked, setTodayChecked] = useState(false)
    const [streak, setStreak] = useState(0)
    const [showReward, setShowReward] = useState(false)
    const [todayMood, setTodayMood] = useState<number | null>(null)
    const [selectedDate, setSelectedDate] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)

    const fetchedRef = useRef(false)
    const modalRef = useRef<HTMLDivElement>(null)

    const getDateString = useCallback((date: Date) => date.toISOString().split('T')[0], [])

    const calculateStreak = useCallback((checkIns: CheckInDay[]) => {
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
    }, [getDateString, setStreak])

    const loadCheckIns = useCallback(async () => {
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
    }, [setTodayChecked, setCheckIns, calculateStreak, getDateString])

    const loadTodayMood = useCallback(async () => {
        try {
            const todayStr = getDateString(new Date())
            const response = await fetch('/api/moods?days=1')
            const data = await response.json()
            if (data.success && data.data.entries.length > 0) {
                const todayEntry = data.data.entries.findLast(
                    (e: { date: string }) => e.date.split('T')[0] === todayStr
                )
                if (todayEntry) {
                    setTodayMood(todayEntry.mood)
                }
            }
        } catch {
            // Ignore
        }
    }, [setTodayMood, getDateString])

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

    const handleMoodSelected = (mood: number) => {
        setTodayMood(mood)

        if (!todayChecked) {
            const todayDateStr = getDateString(new Date())
            recordCheckIn(todayDateStr)
            fireConfetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } })

            const lastCelebration = localStorage.getItem('lastCheckInCelebration')
            if (!lastCelebration || lastCelebration !== todayDateStr) {
                localStorage.setItem('lastCheckInCelebration', todayDateStr)
                setTimeout(() => {
                    fireConfetti({ particleCount: 80, spread: 100, origin: { y: 0.6 } })
                }, 500)
            }

            setShowReward(true)
        }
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

    useEffect(() => {
        const modal = modalRef.current
        if (!modal) return
        const focusable = modal.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
        focusable?.focus()
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') { setShowReward(false); return }
            if (e.key === 'Tab') {
                const focusables = modal.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
                const first = focusables[0], last = focusables[focusables.length - 1]
                if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
                else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
            }
        }
        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [showReward])

    if (loading) {
        return (
            <div className="journal-card p-4 animate-pulse">
                <div className="h-4 bg-muted rounded w-1/3 mb-3"></div>
                <div className="grid grid-cols-7 gap-1.5">
                    {Array.from({ length: 7 }, (_, i) => (
                        <div key={i} className="aspect-square rounded-lg bg-muted/20"></div>
                    ))}
                </div>
            </div>
        )
    }

    return (
        <>
            <div>
                <div className="flex items-center gap-2 mb-4">
                    <Flame size={16} className={streak > 0 ? 'text-ochre fire-glow' : 'text-muted-foreground/40'} />
                    <span className={`font-display text-2xl tabular-mono ${streak > 0 ? 'fire-glow text-primary' : 'text-muted-foreground/60'}`}>
                        {streak}
                    </span>
                    <span className="text-xs text-muted-foreground/60">
                        {streak === 1 ? 'day' : 'days'}
                    </span>
                </div>

                <div className="grid grid-cols-7 gap-1.5 mb-4">
                    {last7Days.map((day) => (
                        <button
                            key={day.date}
                            onClick={() => setSelectedDate(day.date)}
                            className={`aspect-square rounded-lg flex flex-col items-center justify-center text-xs transition-[colors,transform] cursor-pointer hover:scale-105 active:scale-95
                                ${day.checked
                                    ? 'bg-primary/15 text-primary border border-primary/20 hover:bg-primary/25'
                                    : day.isToday
                                        ? 'bg-primary/5 border border-primary/30 text-primary/70 hover:bg-primary/10'
                                        : 'bg-muted/20 text-muted-foreground/40 border border-border/30 hover:bg-muted/30'
                                }`}
                            aria-label={`${day.dayName} ${day.dayNum}. Tap to see mood trajectory.`}
                        >
                            <span className="text-nano leading-none opacity-60">{day.dayName.charAt(0)}</span>
                            <span className="font-medium leading-none mt-0.5 tabular-mono">{day.dayNum}</span>
                        </button>
                    ))}
                </div>

                <div className="pt-3 border-t border-border/30">
                    {!todayMood ? (
                        <div id="mood-selector" className="animate-fade-in">
                            <p className="text-xs text-muted-foreground/60 mb-2">How are you feeling?</p>
                            <MoodSelector
                                onMoodSelected={handleMoodSelected}
                            />
                        </div>
                    ) : (
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground/60 flex items-center gap-2">
                                <span className="text-sm">{(() => { const Icon = MOODS[todayMood - 1].icon; return <Icon size={16} />; })()}</span>
                                <span>{MOODS[todayMood - 1].label}</span>
                            </span>
                            <DrawablyButton
                                onClick={() => setTodayMood(null)}
                                variant="outline" tone="neutral"

                                aria-label="Change mood"
                            >
                                Change
                            </DrawablyButton>
                        </div>
                    )}
                </div>
            </div>

            {showReward && (
                <Portal>
                    <div
                        ref={modalRef}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Daily check-in reward"
                        className="fixed inset-0 bg-scrim/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in overflow-y-auto py-6"
                        onClick={() => setShowReward(false)}
                    >
                        <div
                            className="bg-card border border-primary/30 journal-card-sketch journal-paper-shadow relative paper-grain max-h-[90vh] overflow-y-auto my-auto scrollbar-ink p-8 max-w-sm w-full text-center shadow-modal"
                            onClick={e => e.stopPropagation()}
                        >
                            <div className="text-6xl mb-4 flex items-center justify-center">
                                <Sparkles className="text-primary fire-glow" size={48} />
                            </div>
                            <h2 className="font-display text-xl text-foreground mb-2 italic">Daily Check-in</h2>
                            <p className="text-muted-foreground/70 text-sm mb-4">
                                You&apos;ve checked in for today. Keep the streak alive!
                            </p>
                            <div className="flex items-center justify-center gap-2 text-2xl font-bold text-primary mb-6 fire-glow">
                                <Flame size={24} className="text-ochre" />
                                <span className="tabular-mono">{streak} Day{streak !== 1 ? 's' : ''}</span>
                            </div>
                            <DrawablyButton
                                onClick={() => setShowReward(false)}
                                variant="solid"
                                className="w-full"
                            >
                                Continue
                            </DrawablyButton>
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
