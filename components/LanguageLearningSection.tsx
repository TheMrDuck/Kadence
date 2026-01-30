'use client'

import { useState } from 'react'
import { LearningPathWithStreak } from '@/types'

interface LanguageLearningSectionProps {
    initialData: LearningPathWithStreak[]
}

export default function LanguageLearningSection({ initialData }: LanguageLearningSectionProps) {
    const [learningPaths, setLearningPaths] = useState<LearningPathWithStreak[]>(initialData || [])

    const fetchLearningPaths = async () => {
        try {
            const response = await fetch('/api/learning-paths?userId=default-user')
            const data = await response.json()
            if (data.success) {
                setLearningPaths(data.data)
            }
        } catch (error) {
            console.error('Error fetching learning paths:', error)
        }
    }

    const handleComplete = async (pathId: string, currentProgress: number) => {
        try {
            const response = await fetch('/api/learning-paths', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    userId: 'default-user',
                    learningPathId: pathId,
                    progress: Math.min(currentProgress + 2, 100), // Increment by 2%
                }),
            })
            const data = await response.json()
            if (data.success) {
                fetchLearningPaths()
            }
        } catch (error) {
            console.error('Error completing learning path:', error)
        }
    }

    const isCompletedToday = (lastCompletedAt: Date | null | undefined): boolean => {
        if (!lastCompletedAt) return false
        const now = new Date()
        const lastCompleted = new Date(lastCompletedAt)
        return now.toDateString() === lastCompleted.toDateString()
    }

    const getLanguageIcon = (language: string) => {
        const icons: { [key: string]: string } = {
            Chinese: '🇨🇳',
            Italian: '🇮🇹',
            Japanese: '🇯🇵',
        }
        return icons[language] || '🌐'
    }

    return (
        <div className="bg-card text-card-foreground rounded-2xl p-6 shadow-md border border-border animate-slide-up">
            <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-2">
                <span className="text-3xl">🌍</span>
                Language Learning
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {learningPaths.map((path) => {
                    const streak = path.streaks?.[0]
                    return (
                        <div
                            key={path.id}
                            className="bg-secondary p-5 rounded-xl border border-border hover:scale-[1.02] transition-all duration-300 hover:shadow-md"
                        >
                            <div className="flex justify-between items-start mb-3">
                                <div>
                                    <h3 className="font-semibold text-foreground text-lg flex items-center gap-2">
                                        {getLanguageIcon(path.language)} {path.name}
                                    </h3>
                                    <p className="text-muted-foreground text-sm">{path.platform}</p>
                                </div>
                                {streak && (
                                    <div className="text-center bg-background px-3 py-1 rounded-lg border border-border">
                                        <p className="text-primary font-bold text-xl">
                                            {streak.currentStreak}
                                        </p>
                                        <p className="text-muted-foreground text-xs">🔥 streak</p>
                                    </div>
                                )}
                            </div>

                            {/* Complete Button */}
                            <button
                                onClick={() => handleComplete(path.id, path.progress)}
                                disabled={streak && isCompletedToday(streak.lastCompletedAt)}
                                className={`w-full py-2 rounded-lg transition-all duration-300 border font-semibold ${streak && isCompletedToday(streak.lastCompletedAt)
                                    ? 'bg-muted text-muted-foreground border-border cursor-not-allowed'
                                    : 'bg-primary text-primary-foreground hover:bg-primary/90 border-primary hover:scale-105'
                                    }`}
                            >
                                {streak && isCompletedToday(streak.lastCompletedAt) ? '✓ Completed' : '✓ Complete for Today'}
                            </button>

                            {streak && streak.lastCompletedAt && (
                                <p className="text-muted-foreground text-xs mt-2 text-center">
                                    Last: {new Date(streak.lastCompletedAt).toLocaleDateString()}
                                </p>
                            )}
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
