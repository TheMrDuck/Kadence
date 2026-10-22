'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp, Plus, Trash2, CheckCircle2, Circle } from 'lucide-react'
import { toast } from 'sonner'
import EmptyState from '../EmptyState'
import { DrawablyButton } from 'drawably/react'

export interface SubGoal {
    id: string
    goalId: string
    name: string
    description?: string | null
    order: number
    isCompleted: boolean
    completedAt?: Date | null
}

interface SubTasksSectionProps {
    goalId: string
    subGoals?: SubGoal[]
    onSubTasksChange?: () => void
}

export default function SubTasksSection({ goalId, subGoals = [], onSubTasksChange }: SubTasksSectionProps) {
    const [isExpanded, setIsExpanded] = useState(false)
    const [isAdding, setIsAdding] = useState(false)
    const [newSubTaskName, setNewSubTaskName] = useState('')
    const [newSubTaskDesc, setNewSubTaskDesc] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [completingId, setCompletingId] = useState<string | null>(null)
    const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

    const completedCount = subGoals.filter(sg => sg.isCompleted).length

    // Add new subtask
    const handleAddSubTask = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!newSubTaskName.trim()) {
            toast.error('Subtask name is required')
            return
        }

        setIsLoading(true)
        try {
            const response = await fetch('/api/subgoals', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    goalId,
                    name: newSubTaskName,
                    description: newSubTaskDesc || undefined,
                }),
            })

            if (!response.ok) {
                throw new Error('Failed to create subtask')
            }

            toast.success('Subtask added')
            setNewSubTaskName('')
            setNewSubTaskDesc('')
            setIsAdding(false)
            onSubTasksChange?.()
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Failed to add subtask')
        } finally {
            setIsLoading(false)
        }
    }

    // Toggle subtask completion
    const handleToggleSubTask = async (subTaskId: string, isCompleted: boolean) => {
        setCompletingId(subTaskId)
        try {
            const response = await fetch('/api/subgoals', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    subGoalId: subTaskId,
                    isCompleted: !isCompleted,
                }),
            })

            if (!response.ok) {
                throw new Error('Failed to update subtask')
            }

            toast.success(!isCompleted ? 'Subtask completed' : 'Subtask unmarked')
            onSubTasksChange?.()
        } catch (error) {
            toast.error('Failed to update subtask')
        } finally {
            setCompletingId(null)
        }
    }

    // Delete subtask
    const handleDeleteSubTask = async (subTaskId: string) => {
        setPendingDeleteId(null)
        try {
            const response = await fetch(`/api/subgoals?id=${subTaskId}`, {
                method: 'DELETE',
            })

            if (!response.ok) {
                throw new Error('Failed to delete subtask')
            }

            toast.success('Subtask deleted')
            onSubTasksChange?.()
        } catch (error) {
            toast.error('Failed to delete subtask')
        }
    }

    return (
        <div className="border-t border-border/50 pt-4">
            {/* Header with toggle */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full flex items-center justify-between text-foreground hover:text-primary transition-colors group"
            >
                <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">Subtasks</span>
                    <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-primary/10 text-primary border border-primary/30">
                        {completedCount}/{subGoals.length}
                    </span>
                </div>
                {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                ) : (
                    <ChevronDown className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                )}
            </button>

            {/* Expanded Content */}
            {isExpanded && (
                <div className="mt-3 space-y-2 animate-fade-in">
                    {/* Subtasks List */}
                    {subGoals.length > 0 ? (
                        <div className="space-y-1.5 mb-3">
                            {subGoals.map(subTask => (
                                <div
                                    key={subTask.id}
                                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-muted/50 transition-colors group/item"
                                >
                                    {/* Checkbox */}
                                    <button
                                        onClick={() => handleToggleSubTask(subTask.id, subTask.isCompleted)}
                                        disabled={completingId === subTask.id}
                                        className="mt-0.5 flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center transition-[colors,shadow] duration-300 relative focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                                        aria-label={subTask.isCompleted ? "Mark subtask incomplete" : "Mark subtask complete"}
                                    >
                                        {/* Sketch Circle Border */}
                                        <svg className="absolute inset-0 w-full h-full text-foreground/30 hover:text-primary/70 transition-colors pointer-events-none" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
                                            <circle cx="10" cy="10" r="8" className="sketchy" />
                                        </svg>
                                        
                                        {/* Ink Fill inside the circle */}
                                        <div className={`w-3.5 h-3.5 rounded-full bg-primary/95 transition-opacity duration-300 absolute flex items-center justify-center ink-checkbox-fill ${subTask.isCompleted ? 'active' : ''}`}>
                                            <svg width="8" height="8" viewBox="0 0 8 8" fill="none" className="text-primary-foreground">
                                                <path d="M1.5 4L3.5 6L6.5 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="sketchy" />
                                            </svg>
                                        </div>
                                    </button>

                                    {/* Subtask Name & Description */}
                                    <div className="flex-1 min-w-0">
                                        <div className="ink-strike-container text-sm block">
                                            <span
                                                className={`transition-colors duration-300 ${
                                                    subTask.isCompleted
                                                        ? 'text-muted-foreground/45 italic'
                                                        : 'text-foreground'
                                                }`}
                                            >
                                                {subTask.name}
                                            </span>
                                            <span className={`ink-strike-line ${subTask.isCompleted ? 'active' : ''}`} />
                                        </div>
                                        {subTask.description && (
                                            <p className="text-xs text-muted-foreground/60 line-clamp-1 mt-0.5">
                                                {subTask.description}
                                            </p>
                                        )}
                                    </div>

                                    {/* Delete Button — inline confirmation */}
                                    {pendingDeleteId === subTask.id ? (
                                        <span className="flex items-center gap-1">
                                            <button
                                                onClick={() => handleDeleteSubTask(subTask.id)}
                                                className="text-xs text-destructive font-medium px-1.5 py-0.5 rounded hover:bg-destructive/10 transition-colors"
                                            >
                                                Yes
                                            </button>
                                            <button
                                                onClick={() => setPendingDeleteId(null)}
                                                className="text-xs text-muted-foreground font-medium px-1.5 py-0.5 rounded hover:bg-muted transition-colors"
                                            >
                                                No
                                            </button>
                                        </span>
                                    ) : (
                                        <button
                                            onClick={() => setPendingDeleteId(subTask.id)}
                                            className="opacity-100 md:opacity-0 md:group-hover/item:opacity-100 transition-opacity p-1 text-destructive hover:bg-destructive/10 rounded transition-colors"
                                            title="Delete subtask"
                                            aria-label="Delete subtask"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <EmptyState
                            icon={<Circle size={20} />}
                            title="No subtasks yet"
                            description="Break your goal into smaller steps to track progress."
                        />
                    )}

                    {/* Add Subtask Form */}
                    {isAdding ? (
                        <form onSubmit={handleAddSubTask} className="space-y-4 p-4 journal-card-sketch journal-paper-shadow bg-card relative overflow-hidden paper-grain mb-3">
                            <input
                                type="text"
                                placeholder="Subtask name..."
                                aria-label="Subtask name"
                                value={newSubTaskName}
                                onChange={e => setNewSubTaskName(e.target.value)}
                                className="w-full journal-input text-sm"
                                autoFocus
                            />
                            <textarea
                                placeholder="Description (optional)..."
                                aria-label="Subtask description"
                                value={newSubTaskDesc}
                                onChange={e => setNewSubTaskDesc(e.target.value)}
                                className="w-full journal-input text-sm resize-none h-16"
                            />
                            <div className="flex gap-3 pt-2">
                                <DrawablyButton
                                    type="submit"
                                    variant="solid"
                                    disabled={isLoading}
                                    className="flex-1 text-xs font-semibold py-1.5 cursor-pointer"
                                >
                                    {isLoading ? 'Adding...' : 'Add'}
                                </DrawablyButton>
                                <DrawablyButton
                                    type="button"
                                    variant="outline"
                                    tone="neutral"
                                    onClick={() => {
                                        setIsAdding(false)
                                        setNewSubTaskName('')
                                        setNewSubTaskDesc('')
                                    }}
                                    className="flex-1 text-xs py-1.5 cursor-pointer"
                                >
                                    Cancel
                                </DrawablyButton>
                            </div>
                        </form>
                    ) : (
                        <DrawablyButton
                            variant="outline"
                            onClick={() => setIsAdding(true)}
                            className="w-full flex items-center justify-center gap-2 py-2 text-xs font-medium cursor-pointer"
                        >
                            <Plus className="w-3.5 h-3.5" />
                            Add Subtask
                        </DrawablyButton>
                    )}
                </div>
            )}
        </div>
    )
}
