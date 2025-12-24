'use client'

import { useEffect, useState } from 'react'
import { LearningPathWithStreak } from '@/types'

export default function LanguageLearningSection() {
    const [learningPaths, setLearningPaths] = useState<LearningPathWithStreak[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchLearningPaths()
    }, [])

    const fetchLearningPaths = async () => {
        try {
            const response = await fetch('/api/learning-paths?userId=default-user')
            const data = await response.json()
            if (data.success) {
                setLearningPaths(data.data)
            }
        } catch (error) {
            console.error('Error fetching learning paths:', error)
        } finally {
            setLoading(false)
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

    const getLanguageIcon = (language: string) => {
        const icons: { [key: string]: string } = {
            Chinese: '🇨🇳',
            Italian: '🇮🇹',
            Japanese: '🇯🇵',
        }
        return icons[language] || '🌐'
    }

    if (loading) {
        return (
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20 animate-pulse">
                <div className="h-8 bg-white/20 rounded w-1/3 mb-4"></div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="h-40 bg-white/20 rounded-xl"></div>
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20 animate-slide-up">
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-3xl">🌍</span>
                Language Learning
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {learningPaths.map((path) => {
                    const streak = path.streaks?.[0]
                    return (
                        <div
                            key={path.id}
                            className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 p-5 rounded-xl border border-blue-400/30 hover:scale-[1.02] transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/20"
                        >
                            <div className="flex justify-between items-start mb-3">
                                <div>
                                    <h3 className="font-semibold text-white text-lg flex items-center gap-2">
                                        {getLanguageIcon(path.language)} {path.name}
                                    </h3>
                                    <p className="text-gray-300 text-sm">{path.platform}</p>
                                </div>
                                {streak && (
                                    <div className="text-center bg-orange-500/30 px-3 py-1 rounded-lg border border-orange-400/50">
                                        <p className="text-orange-300 font-bold text-xl">
                                            {streak.currentStreak}
                                        </p>
                                        <p className="text-orange-200 text-xs">🔥 streak</p>
                                    </div>
                                )}
                            </div>

                            {/* Progress Bar */}
                            <div className="mb-4">
                                <div className="flex justify-between text-sm text-gray-300 mb-1">
                                    <span>Progress</span>
                                    <span>{Math.round(path.progress)}%</span>
                                </div>
                                <div className="w-full bg-gray-700/50 rounded-full h-3 overflow-hidden">
                                    <div
                                        className="bg-gradient-to-r from-blue-500 to-cyan-400 h-full rounded-full transition-all duration-500 ease-out"
                                        style={{ width: `${path.progress}%` }}
                                    ></div>
                                </div>
                            </div>

                            {/* Complete Button */}
                            <button
                                onClick={() => handleComplete(path.id, path.progress)}
                                className="w-full py-2 bg-blue-500/30 hover:bg-blue-500/50 text-blue-200 rounded-lg transition-all duration-300 hover:scale-105 border border-blue-400/50 font-semibold"
                            >
                                ✓ Complete Today
                            </button>

                            {streak && streak.lastCompletedAt && (
                                <p className="text-gray-400 text-xs mt-2 text-center">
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
