'use client'

import { useEffect, useState } from 'react'
import { TranslationTask } from '@/types'

export default function TranslationTaskSection() {
    const [translationTask, setTranslationTask] = useState<TranslationTask | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchTranslationTask()
    }, [])

    const fetchTranslationTask = async () => {
        try {
            const response = await fetch('/api/translation-task?userId=default-user')
            const data = await response.json()
            if (data.success) {
                setTranslationTask(data.data)
            }
        } catch (error) {
            console.error('Error fetching translation task:', error)
        } finally {
            setLoading(false)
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

    if (loading) {
        return (
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20 animate-pulse">
                <div className="h-8 bg-white/20 rounded w-2/3 mb-4"></div>
                <div className="h-32 bg-white/20 rounded-xl"></div>
            </div>
        )
    }

    if (!translationTask) {
        return null
    }

    return (
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20 animate-slide-up">
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-3xl">🔤</span>
                Translation Task
            </h2>
            <div className="bg-gradient-to-br from-teal-500/20 to-cyan-500/20 p-5 rounded-xl border border-teal-400/30">
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <h3 className="font-semibold text-white text-lg">
                            Translate {translationTask.targetCount} UI Sentences
                        </h3>
                        <p className="text-gray-300 text-sm mt-1">
                            {translationTask.isCompleted ? '✅ Completed today!' : '⭕ Not completed yet'}
                        </p>
                    </div>
                    <div className="text-center bg-orange-500/30 px-3 py-1 rounded-lg border border-orange-400/50">
                        <p className="text-orange-300 font-bold text-xl">
                            {translationTask.currentStreak}
                        </p>
                        <p className="text-orange-200 text-xs">🔥 streak</p>
                    </div>
                </div>

                <button
                    onClick={handleComplete}
                    disabled={translationTask.isCompleted}
                    className={`w-full py-3 rounded-lg transition-all duration-300 font-semibold ${translationTask.isCompleted
                            ? 'bg-green-500/30 text-green-300 border border-green-400/50 cursor-not-allowed'
                            : 'bg-teal-500/30 hover:bg-teal-500/50 text-teal-200 border border-teal-400/50 hover:scale-105'
                        }`}
                >
                    {translationTask.isCompleted ? '✓ Completed' : '✓ Mark as Complete'}
                </button>

                {translationTask.lastCompletedAt && (
                    <p className="text-gray-400 text-xs mt-3 text-center">
                        Last completed: {new Date(translationTask.lastCompletedAt).toLocaleDateString()}
                    </p>
                )}

                <div className="mt-4 pt-4 border-t border-white/20">
                    <p className="text-gray-300 text-sm text-center">
                        Longest streak: <span className="font-bold text-white">{translationTask.longestStreak}</span> days
                    </p>
                </div>
            </div>
        </div>
    )
}
