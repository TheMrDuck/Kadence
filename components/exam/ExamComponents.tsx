'use client'

import { useState } from 'react'
import { GraduationCap, FileText, HelpCircle, BarChart3, ClipboardList, Trash2 } from 'lucide-react'
import { Skeleton } from '@/components/ui/Skeleton'
import { useRoleLabels } from '@/hooks/useRoleLabels'

// Exam form component
interface ExamFormProps {
    onSubmit: (name: string, date: string, examType: string) => Promise<void>
    isSubmitting?: boolean
}

export function ExamForm({ onSubmit, isSubmitting = false }: ExamFormProps) {
    const [name, setName] = useState('')
    const [date, setDate] = useState('')
    const [examType, setExamType] = useState('final')
    const [showForm, setShowForm] = useState(false)
    const { exam } = useRoleLabels()

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!name.trim() || !date) return

        await onSubmit(name, date, examType)
        setName('')
        setDate('')
        setExamType('final')
        setShowForm(false)
    }

    if (!showForm) {
        return (
            <button
                onClick={() => setShowForm(true)}
                className="w-full py-2 border-2 border-dashed border-border rounded-lg text-muted-foreground hover:border-primary hover:text-primary transition-colors"
            >
                + Add {exam}
            </button>
        )
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-3 p-4 bg-secondary rounded-lg">
            <input
                type="text"
                placeholder={`${exam} name...`}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-standard"
                disabled={isSubmitting}
                autoFocus
                aria-label="Exam name"
            />
            <input
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-standard"
                disabled={isSubmitting}
                aria-label="Exam date"
            />
            <select
                value={examType}
                onChange={(e) => setExamType(e.target.value)}
                className="input-standard"
                disabled={isSubmitting}
                aria-label="Exam type"
            >
                <option value="final">Final</option>
                <option value="midterm">Midterm</option>
                <option value="quiz">Quiz</option>
                <option value="project">Project</option>
            </select>
            <div className="flex gap-2">
                <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="btn btn-secondary btn-sm flex-1"
                    disabled={isSubmitting}
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting || !name.trim() || !date}
                    className="btn btn-primary btn-sm flex-1"
                >
                    {isSubmitting ? 'Adding...' : `Add ${exam}`}
                </button>
            </div>
        </form>
    )
}

// Exam card component
interface ExamCardProps {
    exam: {
        id: string
        name: string
        examDate: Date | string
        examType: string
        daysRemaining: number
        isCompleted: boolean
    }
    onToggleComplete: (id: string, isCompleted: boolean) => void
    onDelete: (id: string) => void
}

export function ExamCard({ exam, onToggleComplete, onDelete }: ExamCardProps) {
    const getTypeColor = (type: string) => {
        const colors: Record<string, string> = {
            final: 'text-destructive',
            midterm: 'text-yellow-400',
            quiz: 'text-primary',
            project: 'text-green-400',
        }
        return colors[type] || 'text-muted-foreground'
    }

    const getTypeBadge = (type: string) => {
        const badges: Record<string, React.ReactNode> = {
            final: <GraduationCap size={16} />,
            midterm: <FileText size={16} />,
            quiz: <HelpCircle size={16} />,
            project: <BarChart3 size={16} />,
        }
        return badges[type] || <ClipboardList size={16} />
    }

    const examDate = new Date(exam.examDate)
    const isUrgent = exam.daysRemaining <= 3 && !exam.isCompleted

    return (
        <div className={`p-4 rounded-lg border ${isUrgent ? 'border-destructive/50 bg-destructive/10' : 'border-border bg-secondary'} ${exam.isCompleted ? 'opacity-60' : ''}`}>
            <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                    <span>{getTypeBadge(exam.examType)}</span>
                    <h3 className={`font-semibold ${exam.isCompleted ? 'line-through text-muted-foreground' : ''}`}>
                        {exam.name}
                    </h3>
                </div>
                <span className={`text-xs font-medium uppercase ${getTypeColor(exam.examType)}`}>
                    {exam.examType}
                </span>
            </div>

            <p className="text-sm text-muted-foreground mb-3">
                {examDate.toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                })}
            </p>

            {!exam.isCompleted && (
                <div className={`text-lg font-bold mb-3 ${isUrgent ? 'text-destructive' : 'text-primary'}`}>
                    {exam.daysRemaining === 0 ? 'Today!' :
                        exam.daysRemaining === 1 ? 'Tomorrow!' :
                            `${exam.daysRemaining} days left`}
                </div>
            )}

            <div className="flex gap-2">
                <button
                    onClick={() => onToggleComplete(exam.id, exam.isCompleted)}
                    className={`flex-1 py-1.5 rounded text-sm font-medium transition-colors ${exam.isCompleted
                            ? 'bg-muted text-muted-foreground'
                            : 'bg-primary text-primary-foreground'
                        }`}
                >
                    {exam.isCompleted ? 'Undo' : '✓ Complete'}
                </button>
                <button
                    onClick={() => onDelete(exam.id)}
                    className="px-3 py-1.5 rounded text-sm bg-destructive/20 text-destructive hover:bg-destructive/30"
                    aria-label="Delete exam"
                >
                    <Trash2 size={14} />
                </button>
            </div>
        </div>
    )
}

// Exam list skeleton
export function ExamListSkeleton() {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
                <div key={i} className="p-4 rounded-lg border border-border">
                    <div className="flex justify-between mb-2">
                        <Skeleton className="h-5 w-32" />
                        <Skeleton className="h-4 w-16" />
                    </div>
                    <Skeleton className="h-4 w-24 mb-3" />
                    <Skeleton className="h-8 w-20 mb-3" />
                    <div className="flex gap-2">
                        <Skeleton className="h-8 flex-1" />
                        <Skeleton className="h-8 w-10" />
                    </div>
                </div>
            ))}
        </div>
    )
}
