'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp, Plus, Trash2, CheckCircle2, Circle } from 'lucide-react'
import { toast } from 'sonner'

export interface SubGoal {
    id: string
    goalId: string
    name: string
    description?: string | null
    order: number
    isCompleted: boolean
    completedAt?: Date | null
    currentStreak: number
    lastCompletedAt?: Date | null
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

            toast.success('Subtask added!')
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

            toast.success(!isCompleted ? 'Great work! 🎉' : 'Subtask unmarked')
            onSubTasksChange?.()
        } catch (error) {
            toast.error('Failed to update subtask')
        } finally {
            setCompletingId(null)
        }
    }

    // Delete subtask
    const handleDeleteSubTask = async (subTaskId: string) => {
        if (!confirm('Are you sure you want to delete this subtask?')) return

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
                                        className="flex-shrink-0 transition-all"
                                    >
                                        {subTask.isCompleted ? (
                                            <CheckCircle2 className="w-5 h-5 text-emerald-500 transition-colors" />
                                        ) : (
                                            <Circle className="w-5 h-5 text-muted-foreground/40 hover:text-muted-foreground transition-colors" />
                                        )}
                                    </button>

                                    {/* Subtask Name & Description */}
                                    <div className="flex-1 min-w-0">
                                        <p
                                            className={`text-sm transition-all ${
                                                subTask.isCompleted
                                                    ? 'line-through text-muted-foreground'
                                                    : 'text-foreground'
                                            }`}
                                        >
                                            {subTask.name}
                                        </p>
                                        {subTask.description && (
                                            <p className="text-xs text-muted-foreground line-clamp-1">
                                                {subTask.description}
                                            </p>
                                        )}
                                    </div>

                                    {/* Streak Badge */}
                                    {subTask.currentStreak > 0 && (
                                        <span className="text-amber-500 text-xs font-semibold flex-shrink-0">
                                            🔥{subTask.currentStreak}
                                        </span>
                                    )}

                                    {/* Delete Button */}
                                    <button
                                        onClick={() => handleDeleteSubTask(subTask.id)}
                                        className="opacity-0 group-hover/item:opacity-100 transition-opacity p-1 text-destructive hover:bg-destructive/10 rounded transition-colors"
                                        title="Delete subtask"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground text-center py-2">
                            No subtasks yet. Add one to get started!
                        </p>
                    )}

                    {/* Add Subtask Form */}
                    {isAdding ? (
                        <form onSubmit={handleAddSubTask} className="space-y-2 p-3 bg-muted/30 rounded-lg border border-border/50">
                            <input
                                type="text"
                                placeholder="Subtask name..."
                                value={newSubTaskName}
                                onChange={e => setNewSubTaskName(e.target.value)}
                                className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                                autoFocus
                            />
                            <textarea
                                placeholder="Description (optional)..."
                                value={newSubTaskDesc}
                                onChange={e => setNewSubTaskDesc(e.target.value)}
                                className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none h-16"
                            />
                            <div className="flex gap-2">
                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="flex-1 px-3 py-2 text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50"
                                >
                                    {isLoading ? 'Adding...' : 'Add'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsAdding(false)
                                        setNewSubTaskName('')
                                        setNewSubTaskDesc('')
                                    }}
                                    className="flex-1 px-3 py-2 text-sm font-medium bg-muted text-muted-foreground hover:bg-muted/80 rounded-lg transition-colors"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    ) : (
                        <button
                            onClick={() => setIsAdding(true)}
                            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-primary hover:bg-primary/10 rounded-lg border border-dashed border-primary/30 transition-colors"
                        >
                            <Plus className="w-4 h-4" />
                            Add Subtask
                        </button>
                    )}
                </div>
            )}
        </div>
    )
}
