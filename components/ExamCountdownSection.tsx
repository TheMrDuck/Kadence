'use client'

import { useEffect, useState } from 'react'
import { ExamWithCountdown } from '@/types'

export default function ExamCountdownSection() {
    const [exams, setExams] = useState<ExamWithCountdown[]>([])
    const [hideSection, setHideSection] = useState(false)
    const [manuallyShown, setManuallyShown] = useState(false)
    const [loading, setLoading] = useState(true)

    // Form state
    const [showForm, setShowForm] = useState(false)
    const [newExamSubject, setNewExamSubject] = useState('')
    const [newExamDate, setNewExamDate] = useState('')
    const [newExamType, setNewExamType] = useState<'mid' | 'final'>('mid')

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

    const handleAddExam = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newExamSubject.trim() || !newExamDate) return

        try {
            const response = await fetch('/api/exams', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    userId: 'default-user',
                    subject: newExamSubject,
                    examDate: newExamDate,
                    examType: newExamType,
                }),
            })
            const data = await response.json()
            if (data.success) {
                setNewExamSubject('')
                setNewExamDate('')
                setNewExamType('mid')
                setShowForm(false)
                fetchExams()
            }
        } catch (error) {
            console.error('Error adding exam:', error)
        }
    }

    const handleDeleteExam = async (examId: string) => {
        if (!confirm('Are you sure you want to delete this exam?')) return

        try {
            const response = await fetch(`/api/exams?examId=${examId}`, {
                method: 'DELETE',
            })
            const data = await response.json()
            if (data.success) {
                fetchExams()
            }
        } catch (error) {
            console.error('Error deleting exam:', error)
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

    const getExamTypeColor = (examType: string) => {
        return examType === 'final'
            ? 'from-red-500/20 to-pink-500/20 border-red-400'
            : 'from-orange-500/20 to-yellow-500/20 border-orange-400'
    }

    const getExamTypeBadge = (examType: string) => {
        return examType === 'final'
            ? { text: 'Final', color: 'bg-red-500/30 text-red-200 border-red-400/50' }
            : { text: 'Mid-Term', color: 'bg-orange-500/30 text-orange-200 border-orange-400/50' }
    }

    if (loading) {
        return (
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20 animate-pulse">
                <div className="h-8 bg-white/20 rounded w-1/3 mb-4"></div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[...Array(3)].map((_, i) => (
                        <div key={i} className="h-32 bg-white/20 rounded-xl"></div>
                    ))}
                </div>
            </div>
        )
    }

    // Show compact "Show Exams" button when hidden (unless manually shown)
    if (hideSection && !manuallyShown) {
        return (
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-4 shadow-2xl border border-white/20 animate-slide-up">
                <button
                    onClick={() => setManuallyShown(true)}
                    className="w-full py-3 bg-purple-500/30 hover:bg-purple-500/50 text-purple-200 rounded-lg transition-all duration-300 hover:scale-[1.02] border border-purple-400/50 font-semibold flex items-center justify-center gap-2"
                >
                    <span className="text-2xl">📝</span>
                    Show Exam Section
                </button>
            </div>
        )
    }

    return (
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20 animate-slide-up">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                    <span className="text-3xl">📝</span>
                    Exam Countdown
                </h2>
                <button
                    onClick={() => setShowForm(!showForm)}
                    className="px-4 py-2 bg-blue-500/30 hover:bg-blue-500/50 text-blue-200 rounded-lg transition-all duration-300 hover:scale-105 border border-blue-400/50 font-semibold"
                >
                    {showForm ? '✕ Cancel' : '+ Add Exam'}
                </button>
            </div>

            {/* Add Exam Form */}
            {showForm && (
                <form onSubmit={handleAddExam} className="mb-6 p-4 bg-white/5 rounded-xl border border-white/10">
                    <div className="space-y-3">
                        <input
                            type="text"
                            value={newExamSubject}
                            onChange={(e) => setNewExamSubject(e.target.value)}
                            placeholder="Exam subject (e.g., Machine Learning)"
                            className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                            required
                        />
                        <input
                            type="date"
                            value={newExamDate}
                            onChange={(e) => setNewExamDate(e.target.value)}
                            className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                            required
                        />
                        <div className="flex gap-4">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="examType"
                                    value="mid"
                                    checked={newExamType === 'mid'}
                                    onChange={(e) => setNewExamType('mid')}
                                    className="w-4 h-4"
                                />
                                <span className="text-white">Mid-Term</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="examType"
                                    value="final"
                                    checked={newExamType === 'final'}
                                    onChange={(e) => setNewExamType('final')}
                                    className="w-4 h-4"
                                />
                                <span className="text-white">Final</span>
                            </label>
                        </div>
                        <button
                            type="submit"
                            className="w-full py-2 bg-green-500/30 hover:bg-green-500/50 text-green-200 rounded-lg transition-all duration-300 hover:scale-105 border border-green-400/50 font-semibold"
                        >
                            Add Exam
                        </button>
                    </div>
                </form>
            )}

            {/* Exams Grid */}
            {exams.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                    No exams scheduled. Add one above!
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {exams.map((exam) => {
                        const badge = getExamTypeBadge(exam.examType || 'mid')
                        return (
                            <div
                                key={exam.id}
                                className={`p-5 rounded-xl border-2 transition-all duration-300 hover:scale-[1.02] bg-gradient-to-br ${exam.isCompleted
                                        ? 'from-green-500/20 to-emerald-500/20 border-green-400 opacity-75'
                                        : getExamTypeColor(exam.examType || 'mid')
                                    } hover:shadow-lg`}
                            >
                                <div className="flex justify-between items-start mb-3">
                                    <div className="flex-1">
                                        <h3 className="font-semibold text-white text-lg">{exam.subject}</h3>
                                        <span className={`inline-block mt-1 px-2 py-1 rounded text-xs font-semibold border ${badge.color}`}>
                                            {badge.text}
                                        </span>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleToggleComplete(exam.id, exam.isCompleted)}
                                            className="text-2xl hover:scale-125 transition-transform"
                                        >
                                            {exam.isCompleted ? '✅' : '⭕'}
                                        </button>
                                        <button
                                            onClick={() => handleDeleteExam(exam.id)}
                                            className="text-xl hover:scale-125 transition-transform text-red-400 hover:text-red-300"
                                            title="Delete exam"
                                        >
                                            🗑️
                                        </button>
                                    </div>
                                </div>
                                <p className="text-gray-300 text-sm mb-2">
                                    {new Date(exam.examDate).toLocaleDateString('en-US', {
                                        month: 'long',
                                        day: 'numeric',
                                        year: 'numeric',
                                    })}
                                </p>
                                {!exam.isCompleted && (
                                    <div className="mt-3 pt-3 border-t border-white/20">
                                        <p className="text-center">
                                            <span className={`text-3xl font-bold ${exam.examType === 'final' ? 'text-red-300' : 'text-orange-300'}`}>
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
                        )
                    })}
                </div>
            )}
        </div>
    )
}
