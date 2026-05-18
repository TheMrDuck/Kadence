'use client'

import { useState, useEffect } from 'react'
import { ExamWithCountdown } from '@/types'
import EmptyState from './EmptyState'
import { GridSkeleton } from './Skeleton'
import { toast } from 'sonner'

interface ExamCountdownSectionProps {
    initialData: {
        exams: ExamWithCountdown[]
        hideSection: boolean
    } | null
    isLoading?: boolean
}

export default function ExamCountdownSection({ initialData, isLoading = false }: ExamCountdownSectionProps) {
    const [exams, setExams] = useState<ExamWithCountdown[]>(initialData?.exams || [])
    const [hideSection, setHideSection] = useState(initialData?.hideSection || false)
    const [manuallyShown, setManuallyShown] = useState(false)
    const [loading, setLoading] = useState(true) // Start loading until we fetch latest from DB

    // Form state
    const [showForm, setShowForm] = useState(false)
    const [newExamSubject, setNewExamSubject] = useState('')
    const [newExamDate, setNewExamDate] = useState('')
    const [newExamTime, setNewExamTime] = useState('')
    const [newExamType, setNewExamType] = useState<'mid' | 'final'>('mid')
    
    // Edit state
    const [editingExam, setEditingExam] = useState<ExamWithCountdown | null>(null)
    const [editSubject, setEditSubject] = useState('')
    const [editDate, setEditDate] = useState('')
    const [editTime, setEditTime] = useState('')
    const [editType, setEditType] = useState<'mid' | 'final'>('mid')

    // Fetch latest exams on mount to ensure sync with DB
    useEffect(() => {
        fetchExams()
    }, [])

    const fetchExams = async () => {
        try {
            const response = await fetch('/api/exams')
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

        setLoading(true)
        try {
            // Combine date and time if time is provided
            let examDateTime = newExamDate
            if (newExamTime) {
                examDateTime = `${newExamDate}T${newExamTime}:00`
            }
            
            const response = await fetch('/api/exams', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    subject: newExamSubject,
                    examDate: examDateTime,
                    examType: newExamType,
                }),
            })
            const data = await response.json()
            
            if (data.success) {
                setNewExamSubject('')
                setNewExamDate('')
                setNewExamTime('')
                setNewExamType('mid')
                setShowForm(false)
                fetchExams()
            } else {
                console.error('Failed to add exam:', data.error)
                alert('Failed to add exam: ' + (data.error || 'Unknown error'))
            }
        } catch (error) {
            console.error('Error adding exam:', error)
            alert('Failed to add exam. Please try again.')
        } finally {
            setLoading(false)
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

    const startEditExam = (exam: ExamWithCountdown) => {
        const examDate = new Date(exam.examDate)
        const dateStr = examDate.toISOString().split('T')[0]
        const timeStr = examDate.toTimeString().slice(0, 5)
        setEditingExam(exam)
        setEditSubject(exam.subject)
        setEditDate(dateStr)
        setEditTime(timeStr)
        setEditType((exam.examType as 'mid' | 'final') || 'mid')
    }

    const handleEditExam = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!editingExam || !editSubject || !editDate) return

        setLoading(true)
        try {
            let examDateTime = editDate
            if (editTime) {
                examDateTime = `${editDate}T${editTime}:00`
            }

            const response = await fetch('/api/exams', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    examId: editingExam.id,
                    subject: editSubject,
                    examDate: examDateTime,
                    examType: editType,
                }),
            })
            const data = await response.json()
            if (data.success) {
                setEditingExam(null)
                fetchExams()
                toast.success('Exam updated!')
            } else {
                toast.error(data.error || 'Failed to update')
            }
        } catch (error) {
            console.error('Error updating exam:', error)
            toast.error('Failed to update')
        } finally {
            setLoading(false)
        }
    }

    const getExamTypeColor = (examType: string) => {
        return examType === 'final'
            ? 'from-red-500/20 to-pink-500/20 border-red-400'
            : 'from-orange-500/20 to-yellow-500/20 border-orange-400'
    }

    const getExamTypeBadge = (examType: string) => {
        return examType === 'final'
            ? { text: 'Final', color: 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800' }
            : { text: 'Mid-Term', color: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800' }
    }

    // Show compact "Show Exams" button when hidden (unless manually shown)
    if (hideSection && !manuallyShown) {
        return (
            <div className="bg-card cursor-pointer hover:shadow-lg transition-all duration-300 rounded-2xl p-4 shadow-md border border-border animate-slide-up">
                <button
                    onClick={() => setManuallyShown(true)}
                    className="w-full py-3 bg-secondary text-secondary-foreground rounded-lg transition-all duration-300 hover:scale-[1.02] font-semibold flex items-center justify-center gap-2"
                >
                    <span className="text-2xl">📝</span>
                    Show Exam Section
                </button>
            </div>
        )
    }

    return (
        <div className="glass-card rounded-xl p-6 animate-slide-up">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                    <span className="text-3xl">📝</span>
                    Exam Countdown
                </h2>
                <button
                    onClick={() => setShowForm(!showForm)}
                    className="px-4 py-2 bg-primary text-primary-foreground rounded-lg transition-all duration-300 hover:bg-primary/90 font-semibold"
                >
                    {showForm ? '✕ Cancel' : '+ Add Exam'}
                </button>
            </div>

            {/* Add Exam Form */}
            {showForm && (
                <form onSubmit={handleAddExam} className="mb-6 p-4 bg-muted/50 rounded-xl border border-border">
                    <div className="space-y-3">
                        <input
                            type="text"
                            value={newExamSubject}
                            onChange={(e) => setNewExamSubject(e.target.value)}
                            placeholder="Exam subject (e.g., Machine Learning)"
                            className="w-full px-4 py-2 bg-input text-foreground border border-input rounded-lg placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                            required
                        />
                        <div className="grid grid-cols-2 gap-3">
                            <input
                                type="date"
                                value={newExamDate}
                                onChange={(e) => setNewExamDate(e.target.value)}
                                className="w-full px-4 py-2 bg-input text-foreground border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
                                required
                            />
                            <input
                                type="time"
                                value={newExamTime}
                                onChange={(e) => setNewExamTime(e.target.value)}
                                placeholder="Time (optional)"
                                className="w-full px-4 py-2 bg-input text-foreground border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
                            />
                        </div>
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
                                <span className="text-foreground">Mid-Term</span>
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
                                <span className="text-foreground">Final</span>
                            </label>
                        </div>
                        <button
                            type="submit"
                            className="w-full py-2 bg-primary text-primary-foreground rounded-lg transition-all duration-300 hover:bg-primary/90 font-semibold"
                        >
                            Add Exam
                        </button>
                    </div>
                </form>
            )}

            {/* Exams Grid */}
            {isLoading ? (
                <GridSkeleton items={3} />
            ) : exams.length === 0 ? (
                <EmptyState
                    icon="📝"
                    title="No exams scheduled"
                    description="Add your first exam to start the countdown!"
                    action={{
                        label: 'Add Exam',
                        onClick: () => setShowForm(true)
                    }}
                />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {exams.map((exam) => {
                        const badge = getExamTypeBadge(exam.examType || 'mid')
                        return (
                            <div
                                key={exam.id}
                                className={`p-5 rounded-xl border transition-all duration-300 overflow-hidden hover:scale-[1.02] ${exam.isCompleted
                                    ? 'bg-muted/50 border-input opacity-70'
                                    : 'bg-card border-border shadow-sm'
                                    } hover:shadow-lg`}
                            >
                                <div className="flex justify-between items-start gap-2 mb-3">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="text-2xl">📝</span>
                                            <h3 className="font-bold text-foreground text-base leading-tight break-words">{exam.subject}</h3>
                                        </div>
                                        <span className={`inline-block mt-2 px-2 py-1 rounded text-xs font-semibold border ${badge.color}`}>
                                            {badge.text}
                                        </span>
                                    </div>
                                </div>
                                
                                {/* Action buttons - moved below title */}
                                <div className="flex gap-2 mt-2">
                                    <button
                                        onClick={() => handleToggleComplete(exam.id, exam.isCompleted)}
                                        className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                                            exam.isCompleted 
                                                ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30' 
                                                : 'bg-blue-500/20 text-blue-400 hover:bg-blue-500/30'
                                        }`}
                                    >
                                        {exam.isCompleted ? '✓ Completed' : '○ Mark Done'}
                                    </button>
                                    <button
                                        onClick={() => startEditExam(exam)}
                                        className="py-2 px-3 rounded-lg text-sm font-medium bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30 transition-all"
                                        title="Edit exam"
                                    >
                                        ✏️ Edit
                                    </button>
                                    <button
                                        onClick={() => handleDeleteExam(exam.id)}
                                        className="py-2 px-3 rounded-lg text-sm font-medium bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-all"
                                        title="Delete exam"
                                    >
                                        🗑️
                                    </button>
                                </div>
                                <p className="text-gray-300 text-sm mb-2">
                                    <span suppressHydrationWarning>
                                        {new Date(exam.examDate).toLocaleDateString('en-US', {
                                            month: 'long',
                                            day: 'numeric',
                                            year: 'numeric',
                                        })}
                                    </span>
                                </p>
                                {!exam.isCompleted && (
                                    <div className="mt-3 pt-3 border-t border-border">
                                        <p className="text-center">
                                            <span className={`text-3xl font-bold ${exam.examType === 'final' ? 'text-destructive' : 'text-orange-500'}`}>
                                                {exam.daysUntil}
                                            </span>
                                            <span className="text-muted-foreground text-sm ml-2">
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

            {/* Edit Exam Modal */}
            {editingExam && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md shadow-2xl animate-scale-up">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-bold text-foreground">Edit Exam</h3>
                            <button
                                onClick={() => setEditingExam(null)}
                                className="text-muted-foreground hover:text-foreground text-2xl"
                            >
                                ×
                            </button>
                        </div>
                        <form onSubmit={handleEditExam} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Subject</label>
                                <input
                                    type="text"
                                    value={editSubject}
                                    onChange={(e) => setEditSubject(e.target.value)}
                                    className="w-full px-4 py-2 bg-input text-foreground border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Date</label>
                                    <input
                                        type="date"
                                        value={editDate}
                                        onChange={(e) => setEditDate(e.target.value)}
                                        className="w-full px-4 py-2 bg-input text-foreground border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Time (optional)</label>
                                    <input
                                        type="time"
                                        value={editTime}
                                        onChange={(e) => setEditTime(e.target.value)}
                                        className="w-full px-4 py-2 bg-input text-foreground border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-2">Exam Type</label>
                                <div className="flex gap-4">
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="editExamType"
                                            value="mid"
                                            checked={editType === 'mid'}
                                            onChange={() => setEditType('mid')}
                                            className="w-4 h-4"
                                        />
                                        <span className="text-foreground">Mid-Term</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="editExamType"
                                            value="final"
                                            checked={editType === 'final'}
                                            onChange={() => setEditType('final')}
                                            className="w-4 h-4"
                                        />
                                        <span className="text-foreground">Final</span>
                                    </label>
                                </div>
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingExam(null)}
                                    className="flex-1 py-2 bg-muted text-muted-foreground rounded-lg hover:bg-muted/80 transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex-1 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-all disabled:opacity-50"
                                >
                                    {loading ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
