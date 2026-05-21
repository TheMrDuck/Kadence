'use client'

import { useState, useEffect } from 'react'
import confetti from 'canvas-confetti'
import MoodSelector, { MOODS } from './MoodSelector'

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
    const [showMoodSaved, setShowMoodSaved] = useState(false)

    useEffect(() => {
        loadCheckIns()
        loadTodayMood()
    }, [])

    const loadCheckIns = async () => {
        // Load from localStorage first (instant)
        const stored = localStorage.getItem('dailyCheckIns')
        let localCheckIns: CheckInDay[] = stored ? JSON.parse(stored) : []

        // Fetch from database for cross-device sync
        try {
            const response = await fetch('/api/lifecycle?checkins=true')
            const data = await response.json()
            if (data.success && data.data?.dates) {
                const dbDates: string[] = data.data.dates
                // Merge DB dates into local check-ins (union by date)
                for (const dateStr of dbDates) {
                    if (!localCheckIns.some(c => c.date === dateStr)) {
                        localCheckIns.push({ date: dateStr, checked: true })
                    } else {
                        // Ensure existing entry is marked as checked
                        const existing = localCheckIns.find(c => c.date === dateStr)
                        if (existing) existing.checked = true
                    }
                }
                // Save merged result back to localStorage
                localStorage.setItem('dailyCheckIns', JSON.stringify(localCheckIns))
            }
        } catch (error) {
            console.log('Check-in sync fetch failed, using local data')
        }

        const todayDate = getDateString(new Date())
        const todayCheckIn = localCheckIns.find(c => c.date === todayDate)
        setTodayChecked(!!todayCheckIn?.checked)
        setCheckIns(localCheckIns)
        
        // Calculate streak
        calculateStreak(localCheckIns)
    }

    const loadTodayMood = async () => {
        try {
            const response = await fetch('/api/moods?days=1')
            const data = await response.json()
            if (data.success && data.data.entries.length > 0) {
                setTodayMood(data.data.entries[0].mood)
            }
        } catch (error) {
            console.error('Error loading today mood:', error)
        }
    }

    const getDateString = (date: Date) => {
        return date.toISOString().split('T')[0]
    }

    const calculateStreak = (checkIns: CheckInDay[]) => {
        const sorted = [...checkIns]
            .filter(c => c.checked)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        
        let currentStreak = 0
        const today = getDateString(new Date())
        const yesterday = getDateString(new Date(Date.now() - 86400000))
        
        for (let i = 0; i < sorted.length; i++) {
            const checkDate = sorted[i].date
            if (i === 0 && (checkDate === today || checkDate === yesterday)) {
                currentStreak++
            } else if (i > 0) {
                const prevDate = new Date(sorted[i - 1].date)
                const currDate = new Date(checkDate)
                const diffDays = (prevDate.getTime() - currDate.getTime()) / 86400000
                
                if (diffDays === 1) {
                    currentStreak++
                } else {
                    break
                }
            }
        }
        
        setStreak(currentStreak)
    }

    const handleCheckIn = async () => {
        if (todayChecked) return

        const todayDateStr = getDateString(new Date())
        const newCheckIns = [...checkIns]
        const existingIndex = newCheckIns.findIndex(c => c.date === todayDateStr)
        
        if (existingIndex >= 0) {
            newCheckIns[existingIndex].checked = true
        } else {
            newCheckIns.push({ date: todayDateStr, checked: true })
        }

        localStorage.setItem('dailyCheckIns', JSON.stringify(newCheckIns))
        setCheckIns(newCheckIns)
        setTodayChecked(true)

        // Try to sync check-in to database
        try {
            await fetch('/api/lifecycle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'checkin', date: todayDateStr }),
            })
        } catch (e) {
            console.log('Check-in sync failed, saved locally')
        }

        // Check if this extends the streak
        const newStreak = streak + 1
        setStreak(newStreak)
        setShowReward(true)

        // Mini celebration
        confetti({
            particleCount: 50,
            spread: 60,
            origin: { y: 0.7 },
        })

        // Save check-in celebration
        const lastCelebration = localStorage.getItem('lastCheckInCelebration')
        
        if (!lastCelebration || lastCelebration !== todayDateStr) {
            localStorage.setItem('lastCheckInCelebration', todayDateStr)
            
            setTimeout(() => {
                confetti({
                    particleCount: 80,
                    spread: 100,
                    origin: { y: 0.6 },
                })
            }, 500)
        }
    }

    const closeReward = () => {
        setShowReward(false)
    }

    // Get last 7 days for display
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

    const getMotivationalMessage = () => {
        if (streak === 0) return "Start your daily check-in streak today!"
        if (streak === 1) return "Great start! Keep it going tomorrow!"
        if (streak < 7) return `${streak} days strong! You're building a habit!`
        if (streak < 30) return `Amazing! ${streak} days of consistency!`
        return `Incredible ${streak}-day streak! You're unstoppable!`
    }

    return (
        <>
            <div>
                <div className="flex items-center justify-between mb-3">
                    <span className="text-xs text-muted-foreground">Check-in</span>
                    <span className={`text-sm tabular-mono ${streak > 0 ? 'text-amber-500 fire-glow' : 'text-muted-foreground'}`}>
                        {streak}d
                    </span>
                </div>

                {/* 7-day calendar */}
                <div className="grid grid-cols-7 gap-1 mb-3">
                    {last7Days.map((day) => (
                        <div
                            key={day.date}
                            className={`aspect-square rounded-sm flex flex-col items-center justify-center text-[10px]
                                ${day.checked
                                    ? 'bg-primary text-primary-foreground'
                                    : day.isToday
                                        ? 'bg-primary/10 border border-primary/30'
                                        : 'bg-muted/30 text-muted-foreground/50'
                                }`}
                        >
                            <span className="text-[8px] leading-none">{day.dayName.charAt(0)}</span>
                            <span className="font-medium leading-none mt-0.5">{day.dayNum}</span>
                        </div>
                    ))}
                </div>

                {/* Check-in button */}
                <button
                    onClick={handleCheckIn}
                    disabled={todayChecked}
                    className={`w-full py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                        todayChecked
                            ? 'bg-primary/10 text-primary cursor-default'
                            : 'bg-primary text-primary-foreground hover:bg-primary/90'
                    }`}
                >
                    {todayChecked ? 'Checked in' : 'Check in'}
                </button>

                {/* Mood Selector */}
                <div className="mt-3 pt-3 border-t border-border/30">
                    {!todayMood ? (
                        <>
                            <button
                                onClick={() => setShowMoodSelector(!showMoodSelector)}
                                className="w-full flex items-center justify-between text-xs text-muted-foreground hover:text-foreground transition-colors"
                            >
                                <span>How are you feeling?</span>
                                <span>{showMoodSelector ? '▲' : '▼'}</span>
                            </button>

                            {showMoodSelector && (
                                <div className="mt-2 animate-fade-in">
                                    <MoodSelector
                                        onMoodSelected={(mood) => {
                                            setTodayMood(mood)
                                            setShowMoodSelector(false)
                                            setShowMoodSaved(true)
                                        }}
                                    />
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                                <span>{MOODS[todayMood - 1].emoji}</span>
                                <span>{MOODS[todayMood - 1].label}</span>
                            </span>
                            <button
                                onClick={() => { setTodayMood(null); setShowMoodSelector(true) }}
                                className="text-[10px] text-muted-foreground hover:text-foreground"
                            >
                                Change
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Check-in celebration */}
            {showReward && (
                <div 
                    className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
                    onClick={closeReward}
                >
                    <div 
                        className="bg-card border border-green-500/50 rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl animate-scale-in"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="text-7xl mb-4 animate-bounce">🎉</div>
                        <h2 className="text-2xl font-bold mb-2">Daily Check-in!</h2>
                        <p className="text-muted-foreground mb-4">
                            You&apos;ve checked in for today. Keep the streak alive!
                        </p>
                        <div className="flex items-center justify-center gap-2 text-3xl font-bold text-green-400 mb-6">
                            <span>🔥</span>
                            <span>{streak} Day{streak !== 1 ? 's' : ''}</span>
                        </div>
                        <button
                            onClick={closeReward}
                            className="w-full py-3 px-6 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl 
                                font-bold text-lg hover:scale-105 transition-transform shadow-lg"
                        >
                            Thanks! 💪
                        </button>
                    </div>
                </div>
            )}
        </>
    )
}
