'use client'

import { useState } from 'react'
import { TranslationTask } from '@/types'

interface TranslationTaskSectionProps {
    initialData: TranslationTask | null
}

export default function TranslationTaskSection({ initialData }: TranslationTaskSectionProps) {
    const [translationTask, setTranslationTask] = useState<TranslationTask | null>(initialData)

    const fetchTranslationTask = async () => {
        try {
            const response = await fetch('/api/translation-task?userId=default-user')
            const data = await response.json()
            if (data.success) {
                setTranslationTask(data.data)
            }
        } catch (error) {
            console.error('Error fetching translation task:', error)
        }
    }

    const handleComplete = async () => {
        if (!translationTask) return

        try {
            const response = await fetch('/api/translation-task', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    userId: 'default-user',
                    taskId: translationTask.id,
                }),
            })
            const data = await response.json()
            if (data.success) {
                fetchTranslationTask()
            }
        } catch (error) {
            console.error('Error completing translation task:', error)
        }
    }

    if (!translationTask) {
        return null
    }

    return (
        <div className="bg-card text-card-foreground rounded-2xl p-6 shadow-md border border-border animate-slide-up">
            <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-2">
                <span className="text-3xl">🔤</span>
                Translation Task
            </h2>
            <div className="bg-secondary p-5 rounded-xl border border-border">
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <h3 className="font-semibold text-foreground text-lg">
                            Translate {translationTask.targetCount} UI Sentences
                        </h3>
                        <p className="text-muted-foreground text-sm mt-1">
                            {translationTask.isCompleted ? '✅ Completed today!' : '⭕ Not completed yet'}
                        </p>
                    </div>
                    <div className="text-center bg-background px-3 py-1 rounded-lg border border-border">
                        <p className="text-primary font-bold text-xl">
                            {translationTask.currentStreak}
                        </p>
                        <p className="text-muted-foreground text-xs">🔥 streak</p>
                    </div>
                </div>

                <button
                    onClick={handleComplete}
                    disabled={translationTask.isCompleted}
                    className={`w-full py-3 rounded-lg transition-all duration-300 font-semibold ${translationTask.isCompleted
                        ? 'bg-muted text-muted-foreground border border-border cursor-not-allowed'
                        : 'bg-primary text-primary-foreground hover:bg-primary/90 border border-primary hover:scale-105'
                        }`}
                >
                    {translationTask.isCompleted ? '✓ Completed' : '✓ Mark as Complete'}
                </button>

                {translationTask.lastCompletedAt && (
                    <p className="text-muted-foreground text-xs mt-3 text-center">
                        Last completed: {new Date(translationTask.lastCompletedAt).toLocaleDateString()}
                    </p>
                )}

                <div className="mt-4 pt-4 border-t border-border">
                    <p className="text-muted-foreground text-sm text-center">
                        Longest streak: <span className="font-bold text-foreground">{translationTask.longestStreak}</span> days
                    </p>
                </div>
            </div>
        </div>
    )
}
