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
        
        for (const quest of quests) {
            if (quest.isComplete || quest.todayCompletions >= quest.targetCount) continue
            
            let shouldAutoComplete = false
            
            // Early bird - check in before 9am
            if (quest.requirement === 'early_checkin' && currentHour < 9) {
                // Check if user has checked in today
                const checkIns = localStorage.getItem('dailyCheckIns')
                if (checkIns) {
                    const checkInData = JSON.parse(checkIns)
                    const today = new Date().toISOString().split('T')[0]
                    const hasCheckedIn = checkInData.some((c: { date: string; checked: boolean }) => 
                        c.date === today && c.checked
                    )
                    if (hasCheckedIn) shouldAutoComplete = true
                }
            }
            
            // Streak keeper - check if user has any check-in
            if (quest.requirement === 'check_in') {
                const checkIns = localStorage.getItem('dailyCheckIns')
                if (checkIns) {
                    const checkInData = JSON.parse(checkIns)
                    const today = new Date().toISOString().split('T')[0]
                    const hasCheckedIn = checkInData.some((c: { date: string; checked: boolean }) => 
                        c.date === today && c.checked
                    )
                    if (hasCheckedIn) shouldAutoComplete = true
                }
            }
            
            // Mood tracker
            if (quest.requirement === 'log_mood') {
                try {
                    const moodRes = await fetch('/api/moods?days=1')
                    const moodData = await moodRes.json()
                    if (moodData.success && moodData.data.entries.length > 0) {
                        shouldAutoComplete = true
                    }
                } catch {}
            }
            
            // Auto-complete the quest
            if (shouldAutoComplete) {
                try {
                    await fetch('/api/quests', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'complete', questId: quest.id }),
                    })
                } catch (e) {
                    console.error('Auto-complete failed:', e)
                }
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
                
                // Check for auto-completion
                await checkAndAutoCompleteQuests(daily)
                await checkAndAutoCompleteQuests(mastery)
                
                // Reload after auto-complete check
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
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        loadQuests()
    }, [loadQuests])

    const generateQuests = async () => {
        try {
            const response = await fetch('/api/quests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'generate' }),
            })

            if (response.ok) {
                loadQuests()
            }
        } catch (error) {
            console.error('Error generating quests:', error)
        }
    }

    const handleQuestComplete = (questId: string, xpEarned: number) => {
        setTodayXP(prev => prev + xpEarned)
        
        // Update local state
        const updateQuest = (quests: Quest[]) =>
            quests.map(q => {
                if (q.id === questId) {
                    const newCompletions = q.todayCompletions + 1
                    return {
                        ...q,
                        todayCompletions: newCompletions,
                        progress: newCompletions,
                        isComplete: newCompletions >= q.targetCount,
                    }
                }
                return q
            })

        if (activeTab === 'daily') {
            setDailyQuests(updateQuest(dailyQuests))
        } else {
            setMasteryQuests(updateQuest(masteryQuests))
        }
    }

    const handleQuestDismiss = (questId: string) => {
        if (activeTab === 'daily') {
            setDailyQuests(dailyQuests.filter(q => q.id !== questId))
        } else {
            setMasteryQuests(masteryQuests.filter(q => q.id !== questId))
        }
    }

    if (loading) {
        return (
            <div className="bg-card rounded-2xl p-5 border border-border">
                <div className="animate-pulse space-y-3">
                    <div className="h-6 bg-secondary rounded w-1/3"></div>
                    <div className="h-24 bg-secondary rounded"></div>
                </div>
            </div>
        )
    }

    const currentQuests = activeTab === 'daily' ? dailyQuests : masteryQuests
    const completedCount = currentQuests.filter(q => q.isComplete).length
    const totalXP = currentQuests.reduce((sum, q) => sum + q.xpReward, 0)
    const potentialXP = currentQuests.filter(q => !q.isComplete).reduce((sum, q) => sum + q.xpReward, 0)

    return (
        <div className="bg-card rounded-2xl p-5 border border-border">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <h3 className="font-bold text-lg flex items-center gap-2">
                        <span>⚔️</span> Quests
                    </h3>
                    {todayXP > 0 && (
                        <span className="bg-amber-500/20 text-amber-500 text-xs px-2 py-0.5 rounded-full font-medium">
                            +{todayXP} XP today
                        </span>
                    )}
                </div>
                <button
                    onClick={generateQuests}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                    🔄
                </button>
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-2 mb-4">
                <button
                    onClick={() => setActiveTab('daily')}
                    className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                        activeTab === 'daily'
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-secondary text-muted-foreground hover:text-foreground'
                    }`}
                >
                    📅 Daily ({dailyQuests.filter(q => q.isComplete).length}/{dailyQuests.length})
                </button>
                <button
                    onClick={() => setActiveTab('mastery')}
                    className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                        activeTab === 'mastery'
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-secondary text-muted-foreground hover:text-foreground'
                    }`}
                >
                    🏆 Mastery ({masteryQuests.filter(q => q.isComplete).length}/{masteryQuests.length})
                </button>
            </div>

            {/* Stats */}
            {!compact && (
                <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className="bg-secondary/50 rounded-lg p-3 text-center">
                        <p className="text-2xl font-bold text-green-400">{completedCount}</p>
                        <p className="text-xs text-muted-foreground">Completed</p>
                    </div>
                    <div className="bg-secondary/50 rounded-lg p-3 text-center">
                        <p className="text-2xl font-bold text-amber-400">{potentialXP}</p>
                        <p className="text-xs text-muted-foreground">XP Available</p>
                    </div>
                </div>
            )}

            {/* Quest List */}
            {currentQuests.length === 0 ? (
                <div className="text-center py-8">
                    <span className="text-4xl mb-2 block">🎯</span>
                    <p className="text-muted-foreground mb-3">No {activeTab} quests yet</p>
                    <button
                        onClick={generateQuests}
                        className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
                    >
                        Generate Quests
                    </button>
                </div>
            ) : (
                <div className={`space-y-3 ${compact ? 'max-h-60 overflow-y-auto' : ''}`}>
                    {currentQuests.map(quest => (
                        <QuestCard
                            key={quest.id}
                            quest={quest}
                            onComplete={handleQuestComplete}
                            onDismiss={handleQuestDismiss}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}
