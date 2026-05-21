'use client'

import { useState, useEffect, useCallback } from 'react'
import confetti from 'canvas-confetti'

const XP_STORAGE_KEY = 'userXP'
const LEVEL_STORAGE_KEY = 'userLevel'
const STREAK_FREEZE_KEY = 'streakFreeze'
const DAILY_XP_KEY = 'dailyXP'
const LAST_RESET_KEY = 'lastDailyReset'

interface XPState {
    totalXP: number
    currentLevel: number
    xpToNextLevel: number
    xpInCurrentLevel: number
    dailyXP: number
    streakFreezeAvailable: number
}

interface LevelConfig {
    level: number
    xpRequired: number
    title: string
}

const LEVELS: LevelConfig[] = [
    { level: 1, xpRequired: 0, title: 'Beginner' },
    { level: 2, xpRequired: 100, title: 'Novice' },
    { level: 3, xpRequired: 250, title: 'Learner' },
    { level: 4, xpRequired: 500, title: 'Student' },
    { level: 5, xpRequired: 850, title: 'Scholar' },
    { level: 6, xpRequired: 1300, title: 'Academic' },
    { level: 7, xpRequired: 1850, title: 'Scholar' },
    { level: 8, xpRequired: 2500, title: 'Expert' },
    { level: 9, xpRequired: 3250, title: 'Master' },
    { level: 10, xpRequired: 4100, title: 'Grandmaster' },
    { level: 11, xpRequired: 5050, title: 'Virtuoso' },
    { level: 12, xpRequired: 6100, title: 'Sage' },
    { level: 13, xpRequired: 7250, title: 'Genius' },
    { level: 14, xpRequired: 8500, title: 'Polymath' },
    { level: 15, xpRequired: 9850, title: 'Legend' },
    { level: 16, xpRequired: 11300, title: 'Mythic' },
    { level: 17, xpRequired: 12850, title: 'Immortal' },
    { level: 18, xpRequired: 14500, title: 'Divine' },
    { level: 19, xpRequired: 16250, title: 'Cosmic' },
    { level: 20, xpRequired: 18100, title: 'Ultimate' },
]

const XP_REWARDS = {
    COMPLETE_TASK: 10,
    COMPLETE_FOCUS_SESSION: 25,
    MAINTAIN_STREAK_DAY: 15,
    REACH_STREAK_MILESTONE: 50,
    COMPLETE_GOAL: 100,
    DAILY_CHECK_IN: 5,
    USE_STREAK_FREEZE: -25,
}

function getLevelInfo(totalXP: number): { level: number; title: string; xpRequired: number; xpToNext: number; progress: number } {
    let currentLevel = LEVELS[0]
    
    for (let i = LEVELS.length - 1; i >= 0; i--) {
        if (totalXP >= LEVELS[i].xpRequired) {
            currentLevel = LEVELS[i]
            break
        }
    }

    const nextLevel = LEVELS.find(l => l.level === currentLevel.level + 1)
    const xpRequired = currentLevel.xpRequired
    const xpToNext = nextLevel ? nextLevel.xpRequired - totalXP : 0
    const xpInLevel = totalXP - xpRequired
    const xpForLevel = nextLevel ? nextLevel.xpRequired - xpRequired : 1
    const progress = nextLevel ? (xpInLevel / xpForLevel) * 100 : 100

    return {
        level: currentLevel.level,
        title: currentLevel.title,
        xpRequired,
        xpToNext,
        progress,
    }
}

export function useXP() {
    const [state, setState] = useState<XPState>({
        totalXP: 0,
        currentLevel: 1,
        xpToNextLevel: 100,
        xpInCurrentLevel: 0,
        dailyXP: 0,
        streakFreezeAvailable: 1,
    })
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        loadXPState()

        const handleXPUpdate = () => {
            loadXPState()
        }

        window.addEventListener('xpUpdated', handleXPUpdate)
        return () => {
            window.removeEventListener('xpUpdated', handleXPUpdate)
        }
    }, [])

    const loadXPState = () => {
        try {
            const savedXP = localStorage.getItem(XP_STORAGE_KEY)
            const savedLevel = localStorage.getItem(LEVEL_STORAGE_KEY)
            const savedFreeze = localStorage.getItem(STREAK_FREEZE_KEY)
            const savedDailyXP = localStorage.getItem(DAILY_XP_KEY)
            const lastReset = localStorage.getItem(LAST_RESET_KEY)

            const today = new Date().toDateString()
            
            let dailyXP = 0
            if (lastReset === today && savedDailyXP) {
                dailyXP = parseInt(savedDailyXP)
            } else {
                localStorage.setItem(DAILY_XP_KEY, '0')
                localStorage.setItem(LAST_RESET_KEY, today)
            }

            const totalXP = savedXP ? parseInt(savedXP) : 0
            const levelInfo = getLevelInfo(totalXP)

            setState({
                totalXP,
                currentLevel: levelInfo.level,
                xpToNextLevel: levelInfo.xpToNext,
                xpInCurrentLevel: levelInfo.xpRequired,
                dailyXP,
                streakFreezeAvailable: savedFreeze ? parseInt(savedFreeze) : 1,
            })
        } catch (error) {
            console.error('Failed to load XP state:', error)
        } finally {
            setLoading(false)
        }
    }

    const addXP = useCallback((amount: number, reason: string): { leveledUp: boolean; newLevel: number } => {
        let newLevelUp = false
        let newLevel = state.currentLevel

        setState(prev => {
            const newTotalXP = prev.totalXP + amount
            const newDailyXP = prev.dailyXP + amount
            
            localStorage.setItem(XP_STORAGE_KEY, newTotalXP.toString())
            localStorage.setItem(DAILY_XP_KEY, newDailyXP.toString())

            const levelInfo = getLevelInfo(newTotalXP)
            
            if (levelInfo.level > prev.currentLevel) {
                newLevelUp = true
                newLevel = levelInfo.level
            }

            return {
                ...prev,
                totalXP: newTotalXP,
                currentLevel: levelInfo.level,
                xpToNextLevel: levelInfo.xpToNext,
                xpInCurrentLevel: levelInfo.xpRequired,
                dailyXP: newDailyXP,
            }
        })

        if (amount > 0) {
            console.log(`🎮 +${amount} XP for: ${reason}`)
        }

        // Synchronize across other instances
        window.dispatchEvent(new Event('xpUpdated'))

        return { leveledUp: newLevelUp, newLevel }
    }, [state.currentLevel])

    const celebrateLevelUp = (level: number) => {
        const levelConfig = LEVELS.find(l => l.level === level)
        
        confetti({
            particleCount: 150,
            spread: 100,
            origin: { y: 0.6 },
            colors: ['#FFD700', '#FFA500', '#FF6347', '#00CED1', '#9370DB'],
        })

        setTimeout(() => {
            confetti({
                particleCount: 75,
                angle: 60,
                spread: 55,
                origin: { x: 0 },
                colors: ['#FFD700', '#FFA500'],
            })
        }, 200)
        
        setTimeout(() => {
            confetti({
                particleCount: 75,
                angle: 120,
                spread: 55,
                origin: { x: 1 },
                colors: ['#FFD700', '#FFA500'],
            })
        }, 400)

        return levelConfig?.title || 'Level Up!'
    }

    const activateStreakFreeze = useCallback((): boolean => {
        if (state.streakFreezeAvailable <= 0) return false

        setState(prev => {
            const newCount = prev.streakFreezeAvailable - 1
            localStorage.setItem(STREAK_FREEZE_KEY, newCount.toString())
            return { ...prev, streakFreezeAvailable: newCount }
        })

        addXP(XP_REWARDS.USE_STREAK_FREEZE, 'Used streak freeze')
        return true
    }, [state.streakFreezeAvailable, addXP])

    const addStreakFreeze = useCallback(() => {
        setState(prev => {
            const newCount = prev.streakFreezeAvailable + 1
            localStorage.setItem(STREAK_FREEZE_KEY, newCount.toString())
            return { ...prev, streakFreezeAvailable: newCount }
        })
        window.dispatchEvent(new Event('xpUpdated'))
    }, [])

    const getRewardForAction = (action: keyof typeof XP_REWARDS) => XP_REWARDS[action]

    return {
        ...state,
        loading,
        addXP,
        activateStreakFreeze,
        addStreakFreeze,
        celebrateLevelUp,
        getRewardForAction,
        XP_REWARDS,
        LEVELS,
        levelInfo: getLevelInfo(state.totalXP),
    }
}

export function XPDisplay() {
    const {
        totalXP,
        currentLevel,
        dailyXP,
        levelInfo,
        loading,
    } = useXP()

    if (loading) return null

    return (
        <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
                <span className="text-lg">⚡</span>
                <div className="flex flex-col">
                    <span className="text-sm font-bold text-amber-400">
                        Lv.{currentLevel} {levelInfo.title}
                    </span>
                    <span className="text-xs text-muted-foreground">
                        {totalXP.toLocaleString()} XP
                    </span>
                </div>
            </div>
            <div className="w-20 h-2 bg-muted rounded-full overflow-hidden">
                <div
                    className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-500"
                    style={{ width: `${levelInfo.progress}%` }}
                />
            </div>
            <div className="text-xs text-muted-foreground">
                {levelInfo.xpToNext} XP
            </div>
        </div>
    )
}

export function DailyXPCounter() {
    const { dailyXP, loading } = useXP()

    if (loading) return null

    return (
        <div className="flex items-center gap-1 text-sm">
            <span className="text-amber-500">⚡</span>
            <span className="font-medium">{dailyXP}</span>
            <span className="text-muted-foreground text-xs">today</span>
        </div>
    )
}

export function StreakFreezeBadge() {
    const { streakFreezeAvailable, activateStreakFreeze } = useXP()

    if (streakFreezeAvailable <= 0) return null

    return (
        <div className="flex items-center gap-1">
            <button
                onClick={activateStreakFreeze}
                className="flex items-center gap-1 px-2 py-1 bg-blue-500/20 text-blue-400 rounded-full text-xs hover:bg-blue-500/30 transition-colors"
                title="Use streak freeze to protect your streak"
            >
                <span>❄️</span>
                <span>{streakFreezeAvailable}</span>
            </button>
        </div>
    )
}
