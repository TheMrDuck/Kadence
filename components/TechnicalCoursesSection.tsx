'use client'

import { useState, useEffect } from 'react'
import { TechnicalCourseWithStreak } from '@/types'
import { isCompletedToday } from '@/lib/streak-calculator'
import EmptyState from './EmptyState'
import { GridSkeleton } from './Skeleton'

interface TechnicalCoursesSectionProps {
    initialData: TechnicalCourseWithStreak[]
    isLoading?: boolean
}

export default function TechnicalCoursesSection({ initialData, isLoading = false }: TechnicalCoursesSectionProps) {
    const [courses, setCourses] = useState<TechnicalCourseWithStreak[]>(initialData || [])
    const [loading, setLoading] = useState(true)

    // Fetch latest on mount to ensure sync with DB
    useEffect(() => {
        fetchCourses()
    }, [])

    const fetchCourses = async () => {
        try {
            const response = await fetch('/api/technical-courses')
            const data = await response.json()
            if (data.success) {
                setCourses(data.data)
            }
        } catch (error) {
            console.error('Error fetching technical courses:', error)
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

    const getCourseIcon = (platform: string) => {
        const icons: { [key: string]: string } = {
            Coursera: '🎓',
            IBM: '💼',
        }
        return icons[platform] || '📚'
    }

    return (
        <div className="glass-card rounded-xl p-6 animate-slide-up">
            <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-2">
                <span className="text-3xl">💻</span>
                Technical Courses
            </h2>
            {isLoading ? (
                <GridSkeleton items={2} />
            ) : courses.length === 0 ? (
                <EmptyState
                    icon="💻"
                    title="No technical courses"
                    description="Add courses from IBM or Coursera to track your progress"
                    action={{
                        label: 'Go to Settings',
                        onClick: () => window.location.href = '/settings'
                    }}
                />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {courses.map((course) => {
                    const streak = course.streaks?.[0]
                    return (
                        <div
                            key={course.id}
                            className="bg-secondary p-5 rounded-xl border border-border hover:scale-[1.02] transition-all duration-300 hover:shadow-md"
                        >
                            <div className="flex justify-between items-start mb-3">
                                <div>
                                    <h3 className="font-semibold text-foreground text-lg flex items-center gap-2">
                                        {getCourseIcon(course.platform)} {course.name}
                                    </h3>
                                    <p className="text-muted-foreground text-sm">{course.platform}</p>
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

                            {/* Progress Bar */}
                            <div className="mb-4">
                                <div className="flex justify-between text-sm text-muted-foreground mb-1">
                                    <span>Progress</span>
                                    <span>{Math.round(course.progress)}%</span>
                                </div>
                                <div className="w-full bg-muted-foreground/20 rounded-full h-3 overflow-hidden">
                                    <div
                                        className="bg-primary h-full rounded-full transition-all duration-500 ease-out"
                                        style={{ width: `${course.progress}%` }}
                                    ></div>
                                </div>
                            </div>

                            {/* Complete Button */}
                            <button
                                onClick={() => handleComplete(course.id, course.progress)}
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
