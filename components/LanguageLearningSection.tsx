'use client'

import { useState, useEffect } from 'react'
import { LearningPathWithStreak } from '@/types'
import { isCompletedToday } from '@/lib/streak-calculator'
import EmptyState from './EmptyState'
import { ListItemSkeleton } from './Skeleton'

interface LanguageLearningSectionProps {
    initialData: LearningPathWithStreak[]
    isLoading?: boolean
}

export default function LanguageLearningSection({ initialData, isLoading = false }: LanguageLearningSectionProps) {
    const [learningPaths, setLearningPaths] = useState<LearningPathWithStreak[]>(initialData || [])
    const [loading, setLoading] = useState(true)

    // Fetch latest on mount to ensure sync with DB
    useEffect(() => {
        fetchLearningPaths()
    }, [])

    const fetchLearningPaths = async () => {
        try {
            const response = await fetch('/api/learning-paths')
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
                    learningPathId: pathId,
                    progress: Math.min(currentProgress + 2, 100),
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

    const getLanguageIcon = (language: string) => {
        const icons: { [key: string]: string } = {
            Chinese: '🇨🇳',
            Italian: '🇮🇹',
            Japanese: '🇯🇵',
        }
        return icons[language] || '🌐'
    }

    return (
        <div className="glass-card rounded-xl p-6 animate-slide-up">
            <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-2">
                <span className="text-3xl">🌍</span>
                Language Learning
            </h2>
            {isLoading ? (
                <div className="space-y-3">
                    <ListItemSkeleton />
                    <ListItemSkeleton />
                </div>
            ) : learningPaths.length === 0 ? (
                <EmptyState
                    icon="🌍"
                    title="No language learning paths"
                    description="Add Chinese, Italian, or Japanese to track your progress"
                    action={{
                        label: 'Go to Settings',
                        onClick: () => window.location.href = '/settings'
                    }}
                />
            ) : (
                <div className="space-y-3">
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
            )}
        </div>
    )
}
