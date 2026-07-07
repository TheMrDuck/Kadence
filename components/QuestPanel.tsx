'use client'

import { useState, useEffect, useCallback } from 'react'
import QuestCard from './QuestCard'

interface Quest {
    id: string
    title: string
    description: string | null
    type: string
    difficulty: string
    xpReward: number
    targetCount: number
    category: string | null
    todayCompletions: number
    progress: number
    isComplete: boolean
    requirement?: string
}

interface QuestPanelProps {
    compact?: boolean
}

export default function QuestPanel({ compact = false }: QuestPanelProps) {
    const [dailyQuests, setDailyQuests] = useState<Quest[]>([])
    const [masteryQuests, setMasteryQuests] = useState<Quest[]>([])
    const [todayXP, setTodayXP] = useState(0)
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState<'daily' | 'mastery'>('daily')

    const checkAndAutoCompleteQuests = async (quests: Quest[]) => {
        const now = new Date()
        const currentHour = now.getHours()
        const today = new Date().toISOString().split('T')[0]

        // Fetch data once for all quests
        let focusSessions: any[] = []
        let habits: any[] = []
        let streakCount = 0

        try {
            const [focusRes, habitsRes, streakRes] = await Promise.all([
                fetch('/api/focus-sessions?limit=100'),
                fetch('/api/habits'),
                fetch('/api/daily-streak'),
            ])
            const focusData = await focusRes.json()
            const habitsData = await habitsRes.json()
            const streakData = await streakRes.json()
            if (focusData.success) focusSessions = focusData.data || []
            if (habitsData.success) habits = habitsData.data || []
            if (streakData?.streak !== undefined) streakCount = streakData.streak
        } catch {}

        // Filter today's completed focus sessions
        const todaySessions = focusSessions.filter((s: any) => {
            const sessionDate = new Date(s.createdAt).toISOString().split('T')[0]
            return sessionDate === today && s.completed
        })
        const todaySessionCount = todaySessions.length
        const todaySessionMinutes = todaySessions.reduce((sum: number, s: any) => sum + (s.durationMinutes || 0), 0)

        // Total stats
        const totalFocusSessions = focusSessions.filter((s: any) => s.completed).length
        const totalFocusMinutes = focusSessions.reduce((sum: number, s: any) => sum + (s.completed ? (s.durationMinutes || 0) : 0), 0)

        // Today's completed habits
        const todayHabits = habits.filter((h: any) => {
            if (!h.completedDates) return false
            return h.completedDates.includes(today)
        })
        const habitNames = todayHabits.map((h: any) => (h.title || '').toLowerCase())

        for (const quest of quests) {
            if (quest.isComplete || quest.todayCompletions >= quest.targetCount) continue
            let shouldAutoComplete = false

            // --- Check-in based ---
            if (quest.requirement === 'early_checkin' && currentHour < 9) {
                const checkIns = localStorage.getItem('dailyCheckIns')
                if (checkIns) {
                    const checkInData = JSON.parse(checkIns)
                    if (checkInData.some((c: { date: string; checked: boolean }) => c.date === today && c.checked)) shouldAutoComplete = true
                }
            }
            if (quest.requirement === 'check_in') {
                const checkIns = localStorage.getItem('dailyCheckIns')
                if (checkIns) {
                    const checkInData = JSON.parse(checkIns)
                    if (checkInData.some((c: { date: string; checked: boolean }) => c.date === today && c.checked)) shouldAutoComplete = true
                }
            }

            // --- Mood ---
            if (quest.requirement === 'log_mood') {
                try {
                    const moodRes = await fetch('/api/moods?days=1')
                    const moodData = await moodRes.json()
                    if (moodData.success && moodData.data.entries.length > 0) shouldAutoComplete = true
                } catch {}
            }

            // --- Focus sessions (today) ---
            if (quest.requirement === 'focus_25min' && todaySessionMinutes >= 25) shouldAutoComplete = true
            if (quest.requirement === 'focus_60min' && todaySessionMinutes >= 60) shouldAutoComplete = true
            if (quest.requirement === 'focus_2sessions' && todaySessionCount >= 2) shouldAutoComplete = true

            // --- Habits (today) ---
            if (quest.requirement === 'habit_water' && habitNames.some(n => n.includes('water'))) shouldAutoComplete = true
            if (quest.requirement === 'exercise_30min' && habitNames.some(n => n.includes('exercise') || n.includes('workout') || n.includes('gym') || n.includes('walk') || n.includes('sport'))) shouldAutoComplete = true

            // --- Mastery / cumulative quests ---
            if (quest.requirement === 'focus_sessions_10' && totalFocusSessions >= 10) shouldAutoComplete = true
            if (quest.requirement === 'focus_300min' && totalFocusMinutes >= 300) shouldAutoComplete = true
            if (quest.requirement === 'check_in_7days' && streakCount >= 7) shouldAutoComplete = true
            if (quest.requirement === 'habits_14days' && streakCount >= 14) shouldAutoComplete = true
            if (quest.requirement === 'streak_30days' && streakCount >= 30) shouldAutoComplete = true

            if (shouldAutoComplete) {
                try { await fetch('/api/quests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'complete', questId: quest.id }) }) } catch {}
            }
        }
    }

    const loadQuests = useCallback(async () => {
        try {
            const response = await fetch('/api/quests')
            const data = await response.json()
            if (data.success) {
                const daily = data.data.quests.filter((q: Quest) => q.type === 'daily')
                const mastery = data.data.quests.filter((q: Quest) => q.type === 'mastery')
                await checkAndAutoCompleteQuests(daily)
                await checkAndAutoCompleteQuests(mastery)
                const reloadRes = await fetch('/api/quests')
                const reloadData = await reloadRes.json()
                if (reloadData.success) {
                    setDailyQuests(reloadData.data.quests.filter((q: Quest) => q.type === 'daily'))
                    setMasteryQuests(reloadData.data.quests.filter((q: Quest) => q.type === 'mastery'))
                    setTodayXP(reloadData.data.todayXP)
                }
            }
        } catch (error) {
            console.error('Error loading quests:', error)
        } finally { setLoading(false) }
    }, [])

    useEffect(() => { loadQuests() }, [loadQuests])

    const generateQuests = async () => {
        try {
            const response = await fetch('/api/quests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'generate' }) })
            if (response.ok) loadQuests()
        } catch (error) { console.error('Error generating quests:', error) }
    }

    const handleQuestComplete = (questId: string, xpEarned: number) => {
        setTodayXP(prev => prev + xpEarned)
        const updateQuest = (quests: Quest[]) => quests.map(q => {
            if (q.id === questId) {
                const newCompletions = q.todayCompletions + 1
                return { ...q, todayCompletions: newCompletions, progress: newCompletions, isComplete: newCompletions >= q.targetCount }
            }
            return q
        })
        if (activeTab === 'daily') setDailyQuests(updateQuest(dailyQuests))
        else setMasteryQuests(updateQuest(masteryQuests))
    }

    const handleQuestDismiss = (questId: string) => {
        if (activeTab === 'daily') setDailyQuests(dailyQuests.filter(q => q.id !== questId))
        else setMasteryQuests(masteryQuests.filter(q => q.id !== questId))
    }

    if (loading) return <div className="animate-pulse h-20 bg-muted/50 rounded-md" />

    const currentQuests = activeTab === 'daily' ? dailyQuests : masteryQuests

    return (
        <div>
            {/* Tab Navigation */}
            <div className="flex gap-1 bg-secondary/50 rounded-md p-0.5 mb-3">
                {(['daily', 'mastery'] as const).map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`flex-1 px-3 py-1.5 rounded text-xs font-medium transition-colors capitalize
                            ${activeTab === tab ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {todayXP > 0 && (
                <p className="text-xs text-amber-500 tabular-mono mb-3">+{todayXP} XP</p>
            )}

            {currentQuests.length === 0 ? (
                <div className="text-center py-4">
                    <p className="text-xs text-muted-foreground mb-2">No {activeTab} quests</p>
                    <button onClick={generateQuests} className="text-xs text-primary hover:underline">Generate</button>
                </div>
            ) : (
                <div className={`space-y-2 ${compact ? 'max-h-60 overflow-y-auto' : ''}`}>
                    {currentQuests.map(quest => (
                        <QuestCard key={quest.id} quest={quest} onComplete={handleQuestComplete} onDismiss={handleQuestDismiss} />
                    ))}
                </div>
            )}
        </div>
    )
}
