'use client'

import { useState, useEffect } from 'react'
import confetti from 'canvas-confetti'

interface Milestone {
    id: string
    type: 'course' | 'goal' | 'habit' | 'exam'
    name: string
    milestone: number
    title: string
    icon: string
    reachedAt?: string
}

interface ProgressMilestonesProps {
    courses?: Array<{ name: string; progress: number }>
    goals?: Array<{ name: string; progress: number }>
}

export default function ProgressMilestones({ courses = [], goals = [] }: ProgressMilestonesProps) {
    const [milestones, setMilestones] = useState<Milestone[]>([])
    const [recentlyReached, setRecentlyReached] = useState<Milestone | null>(null)
    const [showCelebration, setShowCelebration] = useState(false)

    useEffect(() => {
        const stored = localStorage.getItem('progressMilestones')
        const reached: Record<string, string> = stored ? JSON.parse(stored) : {}

        const newMilestones: Milestone[] = []

        // Check course milestones
        courses.forEach((course, idx) => {
            const courseMilestones = [25, 50, 75, 100]
            courseMilestones.forEach(milestone => {
                if (course.progress >= milestone) {
                    const id = `course_${idx}_${milestone}`
                    newMilestones.push({
                        id,
                        type: 'course',
                        name: course.name,
                        milestone,
                        title: `${course.name} - ${milestone}% Complete`,
                        icon: '📚',
                        reachedAt: reached[id],
                    })
                }
            })
        })

        // Check goal milestones
        goals.forEach((goal, idx) => {
            const goalMilestones = [25, 50, 75, 100]
            goalMilestones.forEach(milestone => {
                if (goal.progress >= milestone) {
                    const id = `goal_${idx}_${milestone}`
                    newMilestones.push({
                        id,
                        type: 'goal',
                        name: goal.name,
                        milestone,
                        title: `${goal.name} - ${milestone}% Complete`,
                        icon: '🎯',
                        reachedAt: reached[id],
                    })
                }
            })
        })

        setMilestones(newMilestones)
    }, [courses, goals])

    const triggerCelebration = (milestone: Milestone) => {
        setRecentlyReached(milestone)
        setShowCelebration(true)

        confetti({
            particleCount: 100,
            spread: 100,
            origin: { y: 0.5 },
            colors: ['#6366f1', '#8b5cf6', '#a855f7', '#d946ef'],
        })

        // Save to localStorage
        const stored = localStorage.getItem('progressMilestones')
        const reached: Record<string, string> = stored ? JSON.parse(stored) : {}
        reached[milestone.id] = new Date().toISOString()
        localStorage.setItem('progressMilestones', JSON.stringify(reached))
    }

    const closeCelebration = () => {
        setShowCelebration(false)
        setRecentlyReached(null)
    }

    const completedCount = milestones.filter(m => m.reachedAt).length

    if (milestones.length === 0) {
        return (
            <div className="bg-card rounded-2xl p-5 border border-border">
                <div className="flex items-center gap-2 mb-3">
                    <span className="text-xl">🎯</span>
                    <h3 className="font-bold">Progress Milestones</h3>
                </div>
                <p className="text-muted-foreground text-sm">
                    Make progress on courses and goals to unlock milestones!
                </p>
            </div>
        )
    }

    return (
        <>
            <div className="bg-card rounded-2xl p-5 border border-border">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-lg flex items-center gap-2">
                        <span>🎯</span> Progress Milestones
                    </h3>
                    <div className="text-sm text-muted-foreground">
                        {completedCount}/{milestones.length}
                    </div>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto">
                    {milestones.map((milestone) => (
                        <div
                            key={milestone.id}
                            className={`flex items-center gap-3 p-3 rounded-xl transition-all ${
                                milestone.reachedAt
                                    ? 'bg-gradient-to-r from-primary/10 to-transparent border border-primary/20'
                                    : 'bg-secondary/30 border border-border'
                            }`}
                        >
                            <div className={`text-xl ${milestone.reachedAt ? '' : 'grayscale opacity-50'}`}>
                                {milestone.icon}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className={`text-sm font-medium truncate ${milestone.reachedAt ? '' : 'text-muted-foreground'}`}>
                                    {milestone.title}
                                </div>
                                {milestone.reachedAt && (
                                    <div className="text-xs text-muted-foreground">
                                        {new Date(milestone.reachedAt).toLocaleDateString()}
                                    </div>
                                )}
                            </div>
                            {milestone.reachedAt ? (
                                <span className="text-green-500 text-lg">✓</span>
                            ) : (
                                <span className="text-muted-foreground text-xs">
                                    {milestone.milestone}%
                                </span>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* Progress celebration modal */}
            {showCelebration && recentlyReached && (
                <div 
                    className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
                    onClick={closeCelebration}
                >
                    <div 
                        className="bg-card border border-primary/50 rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl animate-scale-in"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="text-7xl mb-4 animate-bounce">{recentlyReached.icon}</div>
                        <div className="inline-block px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm font-medium mb-3">
                            🎉 Milestone Reached!
                        </div>
                        <h2 className="text-2xl font-bold mb-2">{recentlyReached.title}</h2>
                        <p className="text-muted-foreground mb-6">
                            You&apos;re making incredible progress!
                        </p>
                        <button
                            onClick={closeCelebration}
                            className="w-full py-3 px-6 bg-gradient-to-r from-primary to-violet-500 text-white rounded-xl 
                                font-bold text-lg hover:scale-105 transition-transform shadow-lg"
                        >
                            Keep Going! 🚀
                        </button>
                    </div>
                </div>
            )}
        </>
    )
}
