'use client'

import { useState, useEffect, useRef } from 'react'
import { DeadlineWithCountdown } from '@/types'
import EmptyState from './EmptyState'
import { GridSkeleton } from './Skeleton'
import { toast } from 'sonner'
import { Plus, X, Calendar, Pencil, Trash2, Check, Circle, GraduationCap } from 'lucide-react'
import { useRoleLabels } from '@/hooks/useRoleLabels'

interface ExamCountdownSectionProps {
    initialData: {
        deadlines: DeadlineWithCountdown[]
        hideSection: boolean
    } | null
    isLoading?: boolean
}

export default function ExamCountdownSection({ initialData, isLoading = false }: ExamCountdownSectionProps) {
    const [deadlines, setDeadlines] = useState<DeadlineWithCountdown[]>(initialData?.deadlines || [])
    const [hideSection, setHideSection] = useState(initialData?.hideSection || false)
    const [manuallyShown, setManuallyShown] = useState(false)
    const [loading, setLoading] = useState(true)

    const [showForm, setShowForm] = useState(false)
    const [newName, setNewName] = useState('')
    const [newDate, setNewDate] = useState('')
    const [newTime, setNewTime] = useState('')
    const [newType, setNewType] = useState<'mid' | 'final'>('mid')

    const [editingDeadline, setEditingDeadline] = useState<DeadlineWithCountdown | null>(null)
    const [editName, setEditName] = useState('')
    const [editDate, setEditDate] = useState('')
    const [editTime, setEditTime] = useState('')
    const [editType, setEditType] = useState<'mid' | 'final'>('mid')
    const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

    const modalRef = useRef<HTMLDivElement>(null)

    const { exam, exams: examsLabel } = useRoleLabels()

    useEffect(() => {
        const modal = modalRef.current
        if (!modal) return

        const focusable = modal.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
        focusable?.focus()

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setEditingDeadline(null)
                return
            }
            if (e.key === 'Tab') {
                const focusables = modal.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
                const first = focusables[0]
                const last = focusables[focusables.length - 1]
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault()
                    last.focus()
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault()
                    first.focus()
                }
            }
        }

        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [editingDeadline])

    useEffect(() => { fetchDeadlines() }, [])

    const fetchDeadlines = async () => {
        try {
            const response = await fetch('/api/exams')
            const data = await response.json()
            if (data.success) {
                setDeadlines(data.data.deadlines || [])
                setHideSection(data.data.hideSection || false)
            }
        } catch {
            // Ignore
        } finally {
            setLoading(false)
        }
    }

    const handleAddDeadline = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newName.trim() || !newDate) return
        setLoading(true)
        try {
            let deadlineDateTime = newDate
            if (newTime) deadlineDateTime = `${newDate}T${newTime}:00`

            const response = await fetch('/api/exams', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: newName, dueDate: deadlineDateTime, deadlineType: newType }),
            })
            const data = await response.json()
            if (data.success) {
                setNewName(''); setNewDate(''); setNewTime(''); setNewType('mid')
                setShowForm(false)
                fetchDeadlines()
            }
        } catch {
            // Ignore
        } finally {
            setLoading(false)
        }
    }

    const handleDeleteDeadline = async (deadlineId: string) => {
        setPendingDeleteId(null)
        try {
            const response = await fetch(`/api/exams?deadlineId=${deadlineId}`, { method: 'DELETE' })
            const data = await response.json()
            if (data.success) fetchDeadlines()
        } catch {
            // Ignore
        }
    }

    const handleToggleComplete = async (deadlineId: string, isCompleted: boolean) => {
        try {
            const response = await fetch('/api/exams', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ deadlineId, isCompleted: !isCompleted }),
            })
            const data = await response.json()
            if (data.success) fetchDeadlines()
        } catch {
            // Ignore
        }
    }

    const startEditDeadline = (deadline: DeadlineWithCountdown) => {
        const dueDate = new Date(deadline.dueDate)
        setEditingDeadline(deadline)
        setEditName(deadline.name)
        setEditDate(dueDate.toISOString().split('T')[0])
        setEditTime(dueDate.toTimeString().slice(0, 5))
        setEditType((deadline.deadlineType as 'mid' | 'final') || 'mid')
    }

    const handleEditDeadline = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!editingDeadline || !editName || !editDate) return
        setLoading(true)
        try {
            let deadlineDateTime = editDate
            if (editTime) deadlineDateTime = `${editDate}T${editTime}:00`

            const response = await fetch('/api/exams', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ deadlineId: editingDeadline.id, name: editName, dueDate: deadlineDateTime, deadlineType: editType }),
            })
            const data = await response.json()
            if (data.success) { setEditingDeadline(null); fetchDeadlines(); toast.success(`${exam} updated`) }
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
                <span className="text-[10px] md:text-sm text-foreground/60 tabular-mono uppercase tracking-wider">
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
                <form onSubmit={handleAddDeadline} className="mb-4 space-y-2 p-3 bg-muted/20 rounded-lg border border-border/30">
                    <input
                        type="text"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="Name"
                        aria-label={`${exam} name`}
                        className="w-full px-3 py-2 bg-background/50 border border-border/50 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary/30"
                        required
                    />
                    <div className="grid grid-cols-2 gap-2">
                        <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)}
                            aria-label={`${exam} date`}
                            className="px-3 py-2 bg-background/50 border border-border/50 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary/30" required />
                        <input type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)}
                            aria-label={`${exam} time`}
                            className="px-3 py-2 bg-background/50 border border-border/50 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary/30" />
                    </div>
                    <div className="flex gap-3 text-xs">
                        <label className="flex items-center gap-1.5 cursor-pointer text-foreground/70">
                            <input type="radio" name="deadlineType" value="mid" checked={newType === 'mid'} onChange={() => setNewType('mid')} aria-label="Mid deadline" />
                            Mid
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer text-foreground/70">
                            <input type="radio" name="deadlineType" value="final" checked={newType === 'final'} onChange={() => setNewType('final')} aria-label="Final deadline" />
                            Final
                        </label>
                    </div>
                    <button type="submit" className="btn btn-primary btn-sm w-full">
                        Add {exam}
                    </button>
                </form>
            )}

            {isLoading ? (
                <GridSkeleton items={3} />
            ) : deadlines.length === 0 ? (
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
                    {deadlines.map((deadline) => (
                        <div key={deadline.id} className={`py-2.5 border-b border-border/20 last:border-0 ${deadline.isCompleted ? 'opacity-50' : ''}`}>
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-start gap-2">
                                        <button onClick={() => handleToggleComplete(deadline.id, deadline.isCompleted)} className="flex-shrink-0 mt-0.5 touch-target-sm" aria-label={`Mark ${deadline.name} as ${deadline.isCompleted ? 'incomplete' : 'complete'}`}>
                                            {deadline.isCompleted
                                                ? <Check size={14} className="text-verdigris" />
                                                : <Circle size={14} className="text-muted-foreground/30 hover:text-primary transition-colors" />
                                            }
                                        </button>
                                        <div className="flex flex-wrap items-baseline gap-1.5 min-w-0 flex-1">
                                            <span className={`text-xs break-words whitespace-pre-wrap ${deadline.isCompleted ? 'line-through text-muted-foreground/50' : 'text-foreground/80'}`}>
                                                {deadline.name}
                                            </span>
                                            <span className={`text-[10px] md:text-sm tabular-mono flex-shrink-0 ${deadline.deadlineType === 'final' ? 'text-destructive/70' : 'text-ochre/70'}`}>
                                                {deadline.deadlineType === 'final' ? 'final' : 'mid'}
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-[10px] md:text-sm text-muted-foreground/40 tabular-mono mt-0.5 ml-5">
                                        {new Date(deadline.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                        {!deadline.isCompleted && (
                                            <span className="ml-2 text-foreground/60">{deadline.daysUntil}d left</span>
                                        )}
                                    </p>
                                </div>
                                <div className="flex gap-1 flex-shrink-0 items-center">
                                    <button onClick={() => startEditDeadline(deadline)} className="text-muted-foreground/20 hover:text-foreground transition-colors touch-target-sm" aria-label={`Edit ${deadline.name}`}>
                                        <Pencil size={14} />
                                    </button>
                                    {pendingDeleteId === deadline.id ? (
                                        <span className="flex items-center gap-1">
                                            <button onClick={() => handleDeleteDeadline(deadline.id)} className="text-[10px] md:text-sm text-destructive font-medium px-1.5 py-0.5 rounded hover:bg-destructive/10 transition-colors">Yes</button>
                                            <button onClick={() => setPendingDeleteId(null)} className="text-[10px] md:text-sm text-muted-foreground font-medium px-1.5 py-0.5 rounded hover:bg-muted transition-colors">No</button>
                                        </span>
                                    ) : (
                                        <button onClick={() => setPendingDeleteId(deadline.id)} className="text-muted-foreground/20 hover:text-destructive transition-colors touch-target-sm" aria-label={`Delete ${deadline.name}`}>
                                            <Trash2 size={14} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {editingDeadline && (
                <div className="fixed inset-0 bg-scrim/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-label={`Edit ${exam}`}>
                    <div ref={modalRef} className="bg-card border border-border rounded-lg p-5 w-full max-w-sm shadow-modal animate-scale-up">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-display text-base text-foreground">Edit {exam}</h3>
                            <button onClick={() => setEditingDeadline(null)} className="text-muted-foreground hover:text-foreground touch-target-sm" aria-label={`Close edit ${exam.toLowerCase()}`}><X size={16} /></button>
                        </div>
                        <form onSubmit={handleEditDeadline} className="space-y-3">
                            <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)}
                                aria-label={`${exam} name`}
                                className="w-full px-3 py-1.5 bg-secondary/50 border border-border/50 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary/50" required />
                            <div className="grid grid-cols-2 gap-2">
                                <input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)}
                                    aria-label={`${exam} date`}
                                    className="px-3 py-1.5 bg-secondary/50 border border-border/50 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary/50" required />
                                <input type="time" value={editTime} onChange={(e) => setEditTime(e.target.value)}
                                    aria-label={`${exam} time`}
                                    className="px-3 py-1.5 bg-secondary/50 border border-border/50 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary/50" />
                            </div>
                            <div className="flex gap-3 text-xs">
                                <label className="flex items-center gap-1.5 cursor-pointer text-foreground">
                                    <input type="radio" name="editDeadlineType" value="mid" checked={editType === 'mid'} onChange={() => setEditType('mid')} aria-label="Mid deadline" /> Mid
                                </label>
                                <label className="flex items-center gap-1.5 cursor-pointer text-foreground">
                                    <input type="radio" name="editDeadlineType" value="final" checked={editType === 'final'} onChange={() => setEditType('final')} aria-label="Final deadline" /> Final
                                </label>
                            </div>
                            <div className="flex gap-2 pt-1">
                                <button type="button" onClick={() => setEditingDeadline(null)} className="btn btn-secondary btn-sm flex-1">Cancel</button>
                                <button type="submit" disabled={loading} className="btn btn-primary btn-sm flex-1">{loading ? 'Saving...' : 'Save'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
