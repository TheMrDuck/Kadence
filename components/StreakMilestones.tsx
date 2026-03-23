'use client'

import { useState, useEffect, useCallback } from 'react'
import confetti from 'canvas-confetti'

interface Milestone {
    days: number
    title: string
    description: string
    icon: string
    color: string
    unlocked?: boolean
}

const MILESTONES: Milestone[] = [
    { days: 3, title: 'Getting Started', description: '3-day streak! You\'re building momentum.', icon: '🌱', color: 'bg-green-500' },
    { days: 7, title: 'First Week', description: 'One full week! Habits are forming.', icon: '📅', color: 'bg-blue-500' },
    { days: 14, title: 'Two Weeks Strong', description: 'Two weeks of consistency!', icon: '💪', color: 'bg-indigo-500' },
    { days: 21, title: 'Habit Formed', description: '21 days! Science says it\'s a habit now.', icon: '🧠', color: 'bg-purple-500' },
    { days: 30, title: 'Monthly Master', description: 'A full month! Incredible dedication.', icon: '🏆', color: 'bg-amber-500' },
    { days: 60, title: 'Unstoppable', description: '60 days! You\'re unstoppable.', icon: '⚡', color: 'bg-orange-500' },
    { days: 100, title: 'Century Club', description: '100 days! You\'re legendary.', icon: '👑', color: 'bg-yellow-500' },
    { days: 180, title: 'Half Year Hero', description: '6 months! Extraordinary.', icon: '🌟', color: 'bg-pink-500' },
    { days: 365, title: 'Year Champion', description: 'One full year! You\'re unstoppable.', icon: '🎉', color: 'bg-rainbow' },
]

interface StreakMilestonesProps {
    currentStreak: number
    type?: 'habit' | 'checkin' | 'course'
}

export default function StreakMilestones({ currentStreak, type = 'habit' }: StreakMilestonesProps) {
    const [milestoneData, setMilestoneData] = useState<Milestone[]>([])
    const [showCelebration, setShowCelebration] = useState(false)
    const [newMilestone, setNewMilestone] = useState<Milestone | null>(null)

    useEffect(() => {
        const data = MILESTONES.map(m => ({
            ...m,
            unlocked: currentStreak >= m.days
        }))
        setMilestoneData(data)

        // Check for new milestone
        const lastMilestone = MILESTONES.filter(m => currentStreak >= m.days).pop()
        if (lastMilestone) {
            const stored = localStorage.getItem(`milestone_${type}_${lastMilestone.days}`)
            if (!stored) {
                setNewMilestone(lastMilestone)
                setShowCelebration(true)
                localStorage.setItem(`milestone_${type}_${lastMilestone.days}`, 'true')
            }
        }
    }, [currentStreak, type])

    const triggerConfetti = useCallback(() => {
        const colors = ['#FFD700', '#FFA500', '#FF6347', '#00CED1', '#9370DB']
        
        confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors,
        })
        
        setTimeout(() => {
            confetti({
                particleCount: 50,
                angle: 60,
                spread: 55,
                origin: { x: 0 },
                colors,
            })
        }, 200)
        
        setTimeout(() => {
            confetti({
                particleCount: 50,
                angle: 120,
                spread: 55,
                origin: { x: 1 },
                colors,
            })
        }, 400)
    }, [])

    const handleCelebrate = () => {
        triggerConfetti()
        setShowCelebration(false)
    }

    const nextMilestone = MILESTONES.find(m => m.days > currentStreak)
    const progressToNext = nextMilestone 
        ? (currentStreak / nextMilestone.days) * 100 
        : 100

    return (
        <>
            <div className="bg-card rounded-2xl p-5 border border-border">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-lg flex items-center gap-2">
                        <span>🔥</span> Streak Milestones
                    </h3>
                    <div className="text-sm text-muted-foreground">
                        {currentStreak} {currentStreak === 1 ? 'day' : 'days'} streak
                    </div>
                </div>

                {/* Progress to next milestone */}
                {nextMilestone && (
                    <div className="mb-4 p-3 bg-secondary/50 rounded-xl">
                        <div className="flex justify-between text-sm mb-2">
                            <span>Progress to {nextMilestone.title}</span>
                            <span className="text-muted-foreground">{currentStreak}/{nextMilestone.days}</span>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                            <div 
                                className="h-full bg-gradient-to-r from-orange-500 to-red-500 rounded-full transition-all duration-500"
                                style={{ width: `${Math.min(progressToNext, 100)}%` }}
                            />
                        </div>
                    </div>
                )}

                {/* Streak Display */}
                {currentStreak >= 7 && (
                    <div className="mb-4 text-center">
                        <span className="text-4xl fire-glow inline-block">
                            🔥
                        </span>
                        <p className="text-amber-400 font-bold mt-1">
                            {currentStreak} Day Streak!
                        </p>
                    </div>
                )}

                {/* Milestone badges */}
                <div className="grid grid-cols-3 gap-3">
                    {milestoneData.map((milestone) => (
                        <div
                            key={milestone.days}
                            className={`relative p-3 rounded-xl text-center transition-all duration-300 hover-lift cursor-pointer ${
                                milestone.unlocked 
                                    ? 'bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/30' 
                                    : 'bg-secondary/30 border border-border opacity-50'
                            }`}
                        >
                            <div className={`text-3xl mb-1 transition-transform ${milestone.unlocked ? 'hover:scale-110' : 'grayscale opacity-50'}`}>
                                {milestone.icon}
                            </div>
                            <div className={`text-xs font-medium ${milestone.unlocked ? 'text-amber-400' : 'text-muted-foreground'}`}>
                                {milestone.days} days
                            </div>
                            {milestone.unlocked && (
                                <div className="absolute -top-1 -right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center text-xs bounce-in">
                                    ✓
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* Milestone celebration modal */}
            {showCelebration && newMilestone && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-card border border-amber-500/50 rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl animate-scale-in">
                        <div className="text-7xl mb-4 animate-bounce">{newMilestone.icon}</div>
                        <div className="inline-block px-3 py-1 bg-amber-500/20 text-amber-400 rounded-full text-sm font-medium mb-3">
                            🎉 Milestone Reached!
                        </div>
                        <h2 className="text-2xl font-bold mb-2">{newMilestone.title}</h2>
                        <p className="text-muted-foreground mb-6">{newMilestone.description}</p>
                        <div className="text-4xl font-bold text-amber-400 mb-6">
                            {currentStreak} Day Streak!
                        </div>
                        <button
                            onClick={handleCelebrate}
                            className="w-full py-3 px-6 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl 
                                font-bold text-lg hover:scale-105 transition-transform shadow-lg"
                        >
                            🎊 Celebrate!
                        </button>
                    </div>
                </div>
            )}
        </>
    )
}
