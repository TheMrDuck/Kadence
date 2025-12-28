'use client'

import { useEffect, useState } from 'react'
import { TechnicalCourseWithStreak } from '@/types'

export default function TechnicalCoursesSection() {
    const [courses, setCourses] = useState<TechnicalCourseWithStreak[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchCourses()
    }, [])

    const fetchCourses = async () => {
        try {
            const response = await fetch('/api/technical-courses?userId=default-user')
            const data = await response.json()
            if (data.success) {
                setCourses(data.data)
            }
        } catch (error) {
            console.error('Error fetching technical courses:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleComplete = async (courseId: string, currentProgress: number) => {
        try {
            const response = await fetch('/api/technical-courses', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    userId: 'default-user',
                    technicalCourseId: courseId,
                    progress: Math.min(currentProgress + 3, 100), // Increment by 3%
                }),
            })
            const data = await response.json()
            if (data.success) {
                fetchCourses()
            }
        } catch (error) {
            console.error('Error completing technical course:', error)
        }
    }

    const isCompletedToday = (lastCompletedAt: Date | null | undefined): boolean => {
        if (!lastCompletedAt) return false
        const now = new Date()
        const lastCompleted = new Date(lastCompletedAt)
        return now.toDateString() === lastCompleted.toDateString()
    }

    const getCourseIcon = (platform: string) => {
        const icons: { [key: string]: string } = {
            Coursera: '🎓',
            IBM: '💼',
        }
        return icons[platform] || '📚'
    }

    if (loading) {
        return (
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20 animate-pulse">
                <div className="h-8 bg-white/20 rounded w-1/3 mb-4"></div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[...Array(2)].map((_, i) => (
                        <div key={i} className="h-40 bg-white/20 rounded-xl"></div>
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20 animate-slide-up">
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-3xl">💻</span>
                Technical Courses
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {courses.map((course) => {
                    const streak = course.streaks?.[0]
                    return (
                        <div
                            key={course.id}
                            className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 p-5 rounded-xl border border-purple-400/30 hover:scale-[1.02] transition-all duration-300 hover:shadow-lg hover:shadow-purple-500/20"
                        >
                            <div className="flex justify-between items-start mb-3">
                                <div>
                                    <h3 className="font-semibold text-white text-lg flex items-center gap-2">
                                        {getCourseIcon(course.platform)} {course.name}
                                    </h3>
                                    <p className="text-gray-300 text-sm">{course.platform}</p>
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
                                    <span>{Math.round(course.progress)}%</span>
                                </div>
                                <div className="w-full bg-gray-700/50 rounded-full h-3 overflow-hidden">
                                    <div
                                        className="bg-gradient-to-r from-purple-500 to-pink-400 h-full rounded-full transition-all duration-500 ease-out"
                                        style={{ width: `${course.progress}%` }}
                                    ></div>
                                </div>
                            </div>

                            {/* Complete Button */}
                            <button
                                onClick={() => handleComplete(course.id, course.progress)}
                                disabled={streak && isCompletedToday(streak.lastCompletedAt)}
                                className={`w-full py-2 rounded-lg transition-all duration-300 border font-semibold ${streak && isCompletedToday(streak.lastCompletedAt)
                                        ? 'bg-green-500/30 text-green-200 border-green-400/50 cursor-not-allowed'
                                        : 'bg-purple-500/30 hover:bg-purple-500/50 text-purple-200 border-purple-400/50 hover:scale-105'
                                    }`}
                            >
                                {streak && isCompletedToday(streak.lastCompletedAt) ? '✓ Completed' : '✓ Complete for Today'}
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
