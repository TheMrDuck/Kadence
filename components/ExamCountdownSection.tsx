'use client'

import { useState, useEffect } from 'react'
import { ExamWithCountdown } from '@/types'
import EmptyState from './EmptyState'
import { GridSkeleton } from './Skeleton'
import { toast } from 'sonner'
import { Plus, X, Calendar, Pencil, Trash2, Check, Circle, GraduationCap } from 'lucide-react'
import { useRoleLabels } from '@/hooks/useRoleLabels'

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
    const [loading, setLoading] = useState(true)

    const [showForm, setShowForm] = useState(false)
    const [newExamSubject, setNewExamSubject] = useState('')
    const [newExamDate, setNewExamDate] = useState('')
    const [newExamTime, setNewExamTime] = useState('')
    const [newExamType, setNewExamType] = useState<'mid' | 'final'>('mid')

    const [editingExam, setEditingExam] = useState<ExamWithCountdown | null>(null)
    const [editSubject, setEditSubject] = useState('')
    const [editDate, setEditDate] = useState('')
    const [editTime, setEditTime] = useState('')
    const [editType, setEditType] = useState<'mid' | 'final'>('mid')

    const { exam, exams: examsLabel } = useRoleLabels()

    useEffect(() => { fetchExams() }, [])

    const fetchExams = async () => {
        try {
            const response = await fetch('/api/exams')
            const data = await response.json()
            if (data.success) {
                setExams(data.data.exams || [])
                setHideSection(data.data.hideSection || false)
            }
        } catch {
            // Ignore
        } finally {
            setLoading(false)
        }
    }

    const handleAddExam = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newExamSubject.trim() || !newExamDate) return
        setLoading(true)
        try {
            let examDateTime = newExamDate
            if (newExamTime) examDateTime = `${newExamDate}T${newExamTime}:00`

            const response = await fetch('/api/exams', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ subject: newExamSubject, examDate: examDateTime, examType: newExamType }),
            })
            const data = await response.json()
            if (data.success) {
                setNewExamSubject(''); setNewExamDate(''); setNewExamTime(''); setNewExamType('mid')
                setShowForm(false)
                fetchExams()
            }
        } catch {
            // Ignore
        } finally {
            setLoading(false)
        }
    }

    const handleDeleteExam = async (examId: string) => {
        if (!confirm(`Delete this ${exam.toLowerCase()}?`)) return
        try {
            const response = await fetch(`/api/exams?examId=${examId}`, { method: 'DELETE' })
            const data = await response.json()
            if (data.success) fetchExams()
        } catch {
            // Ignore
        }
    }

    const handleToggleComplete = async (examId: string, isCompleted: boolean) => {
        try {
            const response = await fetch('/api/exams', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ examId, isCompleted: !isCompleted }),
            })
            const data = await response.json()
            if (data.success) fetchExams()
        } catch {
            // Ignore
        }
    }

    const startEditExam = (exam: ExamWithCountdown) => {
        const examDate = new Date(exam.examDate)
        setEditingExam(exam)
        setEditSubject(exam.subject)
        setEditDate(examDate.toISOString().split('T')[0])
        setEditTime(examDate.toTimeString().slice(0, 5))
        setEditType((exam.examType as 'mid' | 'final') || 'mid')
    }

    const handleEditExam = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!editingExam || !editSubject || !editDate) return
        setLoading(true)
        try {
            let examDateTime = editDate
            if (editTime) examDateTime = `${editDate}T${editTime}:00`

            const response = await fetch('/api/exams', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ examId: editingExam.id, subject: editSubject, examDate: examDateTime, examType: editType }),
            })
            const data = await response.json()
            if (data.success) { setEditingExam(null); fetchExams(); toast.success('Exam updated') }
            else toast.error(data.error || 'Failed to update')
        } catch {
            toast.error('Failed to update')
        } finally { setLoading(false) }
    }

    if (hideSection && !manuallyShown) {
        return (
            <button
                onClick={() => setManuallyShown(true)}
                className="w-full text-sm text-foreground/60 hover:text-foreground transition-colors flex items-center gap-2 min-h-[44px]"
            >
                <Calendar size={14} />
                Show {examsLabel.toLowerCase()}
            </button>
        )
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-3">
                <span className="text-[10px] text-foreground/60 tabular-mono uppercase tracking-wider">
                    Upcoming {examsLabel}
                </span>
                <button
                    onClick={() => setShowForm(!showForm)}
                    className="text-muted-foreground/40 hover:text-foreground transition-colors touch-target-sm"
                    aria-label={showForm ? `Close ${exam.toLowerCase()} form` : `Add ${exam.toLowerCase()}`}
                >
                    {showForm ? <X size={14} /> : <Plus size={14} />}
                </button>
            </div>

            {showForm && (
                <form onSubmit={handleAddExam} className="mb-4 space-y-2 p-3 bg-muted/20 rounded-lg border border-border/30">
                    <input
                        type="text"
                        value={newExamSubject}
                        onChange={(e) => setNewExamSubject(e.target.value)}
                        placeholder="Name"
                        className="w-full px-3 py-2 bg-background/50 border border-border/50 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary/30"
                        required
                    />
                    <div className="grid grid-cols-2 gap-2">
                        <input type="date" value={newExamDate} onChange={(e) => setNewExamDate(e.target.value)}
                            className="px-3 py-2 bg-background/50 border border-border/50 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary/30" required />
                        <input type="time" value={newExamTime} onChange={(e) => setNewExamTime(e.target.value)}
                            className="px-3 py-2 bg-background/50 border border-border/50 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary/30" />
                    </div>
                    <div className="flex gap-3 text-xs">
                        <label className="flex items-center gap-1.5 cursor-pointer text-foreground/70">
                            <input type="radio" name="examType" value="mid" checked={newExamType === 'mid'} onChange={() => setNewExamType('mid')} />
                            Mid
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer text-foreground/70">
                            <input type="radio" name="examType" value="final" checked={newExamType === 'final'} onChange={() => setNewExamType('final')} />
                            Final
                        </label>
                    </div>
                    <button type="submit" className="w-full py-2 bg-primary text-primary-foreground rounded-md text-sm hover:bg-primary/90 transition-colors">
                        Add {exam}
                    </button>
                </form>
            )}

            {isLoading ? (
                <GridSkeleton items={3} />
            ) : exams.length === 0 ? (
                <div className="py-4">
                    <EmptyState 
                        icon={<GraduationCap size={20} className="text-muted-foreground/30" />} 
                        title={`No ${examsLabel.toLowerCase()}`} 
                        description={`Add your first ${exam.toLowerCase()}`} 
                        action={{ label: 'Add', onClick: () => setShowForm(true) }} 
                    />
                </div>
            ) : (
                <div className="space-y-0">
                    {exams.map((exam) => (
                        <div key={exam.id} className={`py-2.5 border-b border-border/20 last:border-0 ${exam.isCompleted ? 'opacity-50' : ''}`}>
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-start gap-2">
                                        <button onClick={() => handleToggleComplete(exam.id, exam.isCompleted)} className="flex-shrink-0 mt-0.5 touch-target-sm" aria-label={`Mark ${exam.subject} as ${exam.isCompleted ? 'incomplete' : 'complete'}`}>
                                            {exam.isCompleted
                                                ? <Check size={14} className="text-emerald-500" />
                                                : <Circle size={14} className="text-muted-foreground/30 hover:text-primary transition-colors" />
                                            }
                                        </button>
                                        <div className="flex flex-wrap items-baseline gap-1.5 min-w-0 flex-1">
                                            <span className={`text-xs break-words whitespace-pre-wrap ${exam.isCompleted ? 'line-through text-muted-foreground/50' : 'text-foreground/80'}`}>
                                                {exam.subject}
                                            </span>
                                            <span className={`text-[10px] tabular-mono flex-shrink-0 ${exam.examType === 'final' ? 'text-red-500/70' : 'text-amber-500/70'}`}>
                                                {exam.examType === 'final' ? 'final' : 'mid'}
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-[10px] text-muted-foreground/40 tabular-mono mt-0.5 ml-5">
                                        {new Date(exam.examDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                        {!exam.isCompleted && (
                                            <span className="ml-2 text-foreground/60">{exam.daysUntil}d left</span>
                                        )}
                                    </p>
                                </div>
                                <div className="flex gap-1 flex-shrink-0">
                                    <button onClick={() => startEditExam(exam)} className="text-muted-foreground/20 hover:text-foreground transition-colors touch-target-sm" aria-label={`Edit ${exam.subject}`}>
                                        <Pencil size={14} />
                                    </button>
                                    <button onClick={() => handleDeleteExam(exam.id)} className="text-muted-foreground/20 hover:text-red-500 transition-colors touch-target-sm" aria-label={`Delete ${exam.subject}`}>
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {editingExam && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-card border border-border rounded-lg p-5 w-full max-w-sm shadow-2xl animate-scale-up">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-serif text-base text-foreground">Edit {exam}</h3>
                            <button onClick={() => setEditingExam(null)} className="text-muted-foreground hover:text-foreground touch-target-sm" aria-label={`Close edit ${exam.toLowerCase()}`}><X size={16} /></button>
                        </div>
                        <form onSubmit={handleEditExam} className="space-y-3">
                            <input type="text" value={editSubject} onChange={(e) => setEditSubject(e.target.value)}
                                className="w-full px-3 py-1.5 bg-secondary/50 border border-border/50 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary/50" required />
                            <div className="grid grid-cols-2 gap-2">
                                <input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)}
                                    className="px-3 py-1.5 bg-secondary/50 border border-border/50 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary/50" required />
                                <input type="time" value={editTime} onChange={(e) => setEditTime(e.target.value)}
                                    className="px-3 py-1.5 bg-secondary/50 border border-border/50 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary/50" />
                            </div>
                            <div className="flex gap-3 text-xs">
                                <label className="flex items-center gap-1.5 cursor-pointer text-foreground">
                                    <input type="radio" name="editExamType" value="mid" checked={editType === 'mid'} onChange={() => setEditType('mid')} /> Mid
                                </label>
                                <label className="flex items-center gap-1.5 cursor-pointer text-foreground">
                                    <input type="radio" name="editExamType" value="final" checked={editType === 'final'} onChange={() => setEditType('final')} /> Final
                                </label>
                            </div>
                            <div className="flex gap-2 pt-1">
                                <button type="button" onClick={() => setEditingExam(null)} className="flex-1 py-1.5 bg-secondary/50 rounded-md text-sm text-muted-foreground hover:text-foreground transition-colors">Cancel</button>
                                <button type="submit" disabled={loading} className="flex-1 py-1.5 bg-primary text-primary-foreground rounded-md text-sm hover:bg-primary/90 transition-colors disabled:opacity-50">{loading ? 'Saving...' : 'Save'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
