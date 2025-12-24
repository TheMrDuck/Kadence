'use client'

import { useEffect, useState } from 'react'
import { ExamWithCountdown } from '@/types'

export default function ExamCountdownSection() {
    const [exams, setExams] = useState<ExamWithCountdown[]>([])
    const [hideSection, setHideSection] = useState(false)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchExams()
    }, [])

    const fetchExams = async () => {
        try {
            const response = await fetch('/api/exams?userId=default-user')
            const data = await response.json()
            if (data.success) {
                setExams(data.data.exams || [])
                setHideSection(data.data.hideSection || false)
            }
        } catch (error) {
            console.error('Error fetching exams:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleToggleComplete = async (examId: string, isCompleted: boolean) => {
        try {
            const response = await fetch('/api/exams', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    examId,
                    isCompleted: !isCompleted,
                }),
            })
            const data = await response.json()
            if (data.success) {
                fetchExams()
            }
        } catch (error) {
            console.error('Error updating exam:', error)
        }
    }

    if (loading) {
        return (
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20 animate-pulse">
                <div className="h-8 bg-white/20 rounded w-1/3 mb-4"></div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[...Array(5)].map((_, i) => (
                        <div key={i} className="h-32 bg-white/20 rounded-xl"></div>
                    ))}
                </div>
            </div>
        )
    }

    if (hideSection) {
        return null
    }

    return (
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20 animate-slide-up">
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-3xl">📝</span>
                Mid-Term Exam Countdown
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {exams.map((exam) => (
                    <div
                        key={exam.id}
                        className={`p-5 rounded-xl border-2 transition-all duration-300 hover:scale-[1.02] ${exam.isCompleted
                                ? 'bg-green-500/20 border-green-400 opacity-75'
                                : 'bg-orange-500/20 border-orange-400 hover:shadow-lg hover:shadow-orange-500/20'
                            }`}
                    >
                        <div className="flex justify-between items-start mb-3">
                            <h3 className="font-semibold text-white text-lg">{exam.subject}</h3>
                            <button
                                onClick={() => handleToggleComplete(exam.id, exam.isCompleted)}
                                className="text-2xl hover:scale-125 transition-transform"
                            >
                                {exam.isCompleted ? '✅' : '⭕'}
                            </button>
                        </div>
                        <p className="text-gray-300 text-sm mb-2">
                            {new Date(exam.examDate).toLocaleDateString('en-US', {
                                month: 'long',
                                day: 'numeric',
                            })}
                        </p>
                        {!exam.isCompleted && (
                            <div className="mt-3 pt-3 border-t border-white/20">
                                <p className="text-center">
                                    <span className="text-3xl font-bold text-orange-300">
                                        {exam.daysUntil}
                                    </span>
                                    <span className="text-gray-300 text-sm ml-2">
                                        {exam.daysUntil === 1 ? 'day' : 'days'} left
                                    </span>
                                </p>
                            </div>
                        )}
                        {exam.isCompleted && (
                            <div className="mt-3 pt-3 border-t border-white/20">
                                <p className="text-center text-green-300 font-semibold">
                                    ✨ Completed!
                                </p>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    )
}
