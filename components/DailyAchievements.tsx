'use client'

import { useState, useEffect } from 'react'
import confetti from 'canvas-confetti'

interface Achievement {
    id: string
    title: string
    description: string
    icon: string
    requirement: string
    unlockedAt?: string
}

const ACHIEVEMENTS: Achievement[] = [
    // Task completion achievements
    { id: 'first_task', title: 'First Step', description: 'Complete your first task', icon: '🌱', requirement: 'Complete 1 task' },
    { id: 'task_10', title: 'Getting Things Done', description: 'Complete 10 tasks', icon: '✅', requirement: 'Complete 10 tasks' },
    { id: 'task_50', title: 'Productivity Pro', description: 'Complete 50 tasks', icon: '🏃', requirement: 'Complete 50 tasks' },
    { id: 'task_100', title: 'Task Master', description: 'Complete 100 tasks', icon: '🏆', requirement: 'Complete 100 tasks' },
    
    // Focus session achievements
    { id: 'first_focus', title: 'Deep Work Beginner', description: 'Complete your first focus session', icon: '🎯', requirement: '1 focus session' },
    { id: 'focus_10', title: 'Focused Mind', description: 'Complete 10 focus sessions', icon: '🧘', requirement: '10 focus sessions' },
    { id: 'focus_50', title: 'Flow State', description: 'Complete 50 focus sessions', icon: '⚡', requirement: '50 focus sessions' },
    { id: 'focus_100', title: 'Focus Champion', description: 'Complete 100 focus sessions', icon: '👑', requirement: '100 focus sessions' },
    
    // Streak achievements
    { id: 'streak_3', title: 'Consistent', description: 'Maintain a 3-day streak', icon: '🔥', requirement: '3-day streak' },
    { id: 'streak_7', title: 'Week Warrior', description: 'Maintain a 7-day streak', icon: '📅', requirement: '7-day streak' },
    { id: 'streak_30', title: 'Monthly Master', description: 'Maintain a 30-day streak', icon: '🏅', requirement: '30-day streak' },
    
    // Habit achievements
    { id: 'first_habit', title: 'Habit Starter', description: 'Create your first habit', icon: '✨', requirement: 'Create 1 habit' },
    { id: 'habits_5', title: 'Habit Builder', description: 'Track 5 habits daily', icon: '🏗️', requirement: '5 daily habits' },
    { id: 'habits_all', title: 'Habit Hero', description: 'Complete all daily habits', icon: '🦸', requirement: 'Complete all habits' },
    
    // Course achievements
    { id: 'first_course', title: 'Course Starter', description: 'Start your first course', icon: '📚', requirement: 'Start 1 course' },
    { id: 'course_progress', title: 'Learning Machine', description: 'Make progress in 5 courses', icon: '🤖', requirement: '5 course progress' },
    { id: 'course_complete', title: 'Graduate', description: 'Complete a course', icon: '🎓', requirement: 'Complete 1 course' },
    
    // Exam achievements
    { id: 'exam_pass', title: 'Exam Ready', description: 'Complete an exam', icon: '📝', requirement: 'Pass 1 exam' },
    { id: 'exam_perfect', title: 'Straight A Student', description: 'Complete 5 exams', icon: '💯', requirement: 'Pass 5 exams' },
    
    // Special achievements
    { id: 'early_bird', title: 'Early Bird', description: 'Use the app before 8 AM', icon: '🐦', requirement: 'Use app before 8 AM' },
    { id: 'night_owl', title: 'Night Owl', description: 'Use the app after 10 PM', icon: '🦉', requirement: 'Use app after 10 PM' },
    { id: 'all_sections', title: 'Dashboard Explorer', description: 'Visit all dashboard sections', icon: '🗺️', requirement: 'Visit all sections' },
]

export default function DailyAchievements() {
    const [achievements, setAchievements] = useState<Achievement[]>([])
    const [showUnlock, setShowUnlock] = useState(false)
    const [newAchievement, setNewAchievement] = useState<Achievement | null>(null)
    const [showAll, setShowAll] = useState(false)

    useEffect(() => {
        // Load achievements from localStorage
        const stored = localStorage.getItem('achievements')
        const unlocked: Record<string, string> = stored ? JSON.parse(stored) : {}

        const data = ACHIEVEMENTS.map(a => ({
            ...a,
            unlockedAt: unlocked[a.id]
        }))
        setAchievements(data)
    }, [])

    const unlockAchievement = (achievementId: string) => {
        const achievement = ACHIEVEMENTS.find(a => a.id === achievementId)
        if (!achievement) return

        const stored = localStorage.getItem('achievements')
        const unlocked: Record<string, string> = stored ? JSON.parse(stored) : {}

        if (!unlocked[achievementId]) {
            unlocked[achievementId] = new Date().toISOString()
            localStorage.setItem('achievements', JSON.stringify(unlocked))

            setAchievements(prev => prev.map(a => 
                a.id === achievementId ? { ...a, unlockedAt: unlocked[achievementId] } : a
            ))

            setNewAchievement(achievement)
            setShowUnlock(true)

            // Confetti celebration
            confetti({
                particleCount: 80,
                spread: 60,
                origin: { y: 0.7 },
                colors: ['#FFD700', '#FFA500', '#FF6347', '#9370DB'],
            })
        }
    }

    const closeUnlock = () => {
        setShowUnlock(false)
        setNewAchievement(null)
    }

    const unlockedCount = achievements.filter(a => a.unlockedAt).length
    const progress = (unlockedCount / ACHIEVEMENTS.length) * 100

    const displayedAchievements = showAll ? achievements : achievements.slice(0, 6)

    return (
        <>
            <div className="bg-card rounded-2xl p-5 border border-border">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-lg flex items-center gap-2">
                        <span>🏆</span> Achievements
                    </h3>
                    <div className="text-sm text-muted-foreground">
                        {unlockedCount}/{ACHIEVEMENTS.length}
                    </div>
                </div>

                {/* Progress bar */}
                <div className="mb-4">
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                            className="h-full bg-gradient-to-r from-amber-500 to-yellow-500 rounded-full transition-all duration-500"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                        {unlockedCount === ACHIEVEMENTS.length ? 'All achievements unlocked! 🎉' : `${ACHIEVEMENTS.length - unlockedCount} more to go!`}
                    </p>
                </div>

                {/* Achievement grid */}
                <div className="grid grid-cols-3 gap-3">
                    {displayedAchievements.map((achievement) => (
                        <div
                            key={achievement.id}
                            className={`relative p-2 rounded-xl text-center transition-all duration-300 cursor-pointer
                                ${achievement.unlockedAt
                                    ? 'bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/30 hover:scale-105'
                                    : 'bg-secondary/30 border border-border hover:border-muted-foreground/50'
                                }`}
                            title={achievement.unlockedAt ? `${achievement.title}: ${achievement.description}` : `🔒 ${achievement.requirement}`}
                        >
                            <div className={`text-2xl mb-1 ${achievement.unlockedAt ? '' : 'grayscale opacity-40'}`}>
                                {achievement.icon}
                            </div>
                            <div className={`text-[10px] line-clamp-1 ${achievement.unlockedAt ? 'text-amber-400' : 'text-muted-foreground'}`}>
                                {achievement.title}
                            </div>
                            {achievement.unlockedAt && (
                                <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center text-[8px] text-white">
                                    ✓
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {ACHIEVEMENTS.length > 6 && (
                    <button
                        onClick={() => setShowAll(!showAll)}
                        className="mt-3 w-full text-center text-sm text-primary hover:underline"
                    >
                        {showAll ? 'Show less' : `Show all ${ACHIEVEMENTS.length} achievements`}
                    </button>
                )}
            </div>

            {/* Achievement unlock celebration */}
            {showUnlock && newAchievement && (
                <div 
                    className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
                    onClick={closeUnlock}
                >
                    <div 
                        className="bg-card border border-amber-500/50 rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl animate-scale-in"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="relative">
                            <div className="text-7xl mb-4 animate-bounce">{newAchievement.icon}</div>
                            <div className="absolute -top-2 -right-2 w-10 h-10 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center text-xl animate-ping">
                                ✨
                            </div>
                        </div>
                        <div className="inline-block px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm font-medium mb-3">
                            🎉 Achievement Unlocked!
                        </div>
                        <h2 className="text-2xl font-bold mb-2">{newAchievement.title}</h2>
                        <p className="text-muted-foreground mb-6">{newAchievement.description}</p>
                        <button
                            onClick={closeUnlock}
                            className="w-full py-3 px-6 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl 
                                font-bold text-lg hover:scale-105 transition-transform shadow-lg"
                        >
                            Awesome!
                        </button>
                    </div>
                </div>
            )}
        </>
    )
}

// Export helper function to check and unlock achievements
export function checkAndUnlockAchievements(stats: {
    tasksCompleted?: number
    focusSessions?: number
    currentStreak?: number
    habitsCount?: number
    coursesCount?: number
    examsCompleted?: number
}) {
    const { tasksCompleted = 0, focusSessions = 0, currentStreak = 0, habitsCount = 0, coursesCount = 0, examsCompleted = 0 } = stats

    const toUnlock: string[] = []

    // Task achievements
    if (tasksCompleted >= 1) toUnlock.push('first_task')
    if (tasksCompleted >= 10) toUnlock.push('task_10')
    if (tasksCompleted >= 50) toUnlock.push('task_50')
    if (tasksCompleted >= 100) toUnlock.push('task_100')

    // Focus achievements
    if (focusSessions >= 1) toUnlock.push('first_focus')
    if (focusSessions >= 10) toUnlock.push('focus_10')
    if (focusSessions >= 50) toUnlock.push('focus_50')
    if (focusSessions >= 100) toUnlock.push('focus_100')

    // Streak achievements
    if (currentStreak >= 3) toUnlock.push('streak_3')
    if (currentStreak >= 7) toUnlock.push('streak_7')
    if (currentStreak >= 30) toUnlock.push('streak_30')

    // Habit achievements
    if (habitsCount >= 1) toUnlock.push('first_habit')
    if (habitsCount >= 5) toUnlock.push('habits_5')

    // Course achievements
    if (coursesCount >= 1) toUnlock.push('first_course')
    if (coursesCount >= 5) toUnlock.push('course_progress')

    // Time-based achievements
    const hour = new Date().getHours()
    if (hour < 8) toUnlock.push('early_bird')
    if (hour >= 22) toUnlock.push('night_owl')

    return toUnlock
}
