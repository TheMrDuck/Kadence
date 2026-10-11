'use client'

import { useState, memo } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import Link from 'next/link'
import { TodoItem } from '@/types'
import { GripVertical, Trash2, Timer } from 'lucide-react'

interface SortableTodoItemProps {
    todo: TodoItem
    onToggle: (id: string, isCompleted: boolean) => void
    onDelete: (id: string) => void
}

export const SortableTodoItem = memo(function SortableTodoItem({ todo, onToggle, onDelete }: SortableTodoItemProps) {
    const [pendingDelete, setPendingDelete] = useState(false)
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: todo.id })

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    }

    const priorityColors = {
        high: 'text-destructive',
        medium: 'text-ochre',
        low: 'text-verdigris',
    }

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            className="flex items-start gap-3 py-3 px-1 border-b border-border/30 last:border-0 group"
        >
            {/* Drag Handle */}
            <div
                {...listeners}
                className="mt-0.5 text-muted-foreground/20 hover:text-muted-foreground/50 cursor-grab active:cursor-grabbing touch-none flex-shrink-0"
                title="Drag to reorder"
            >
                <GripVertical size={14} />
            </div>

            {/* Checkbox — 44px touch target */}
            <button
                onClick={() => onToggle(todo.id, todo.isCompleted)}
                className="flex-shrink-0 w-11 h-11 rounded-full flex items-center justify-center transition-[colors,shadow] duration-300 relative focus:outline-none focus:ring-2 focus:ring-primary"
                aria-label={todo.isCompleted ? "Mark task incomplete" : "Mark task complete"}
            >
                {/* Sketch Circle Border */}
                <svg className="absolute inset-0 w-full h-full text-foreground/30 hover:text-primary/70 transition-colors pointer-events-none" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <circle cx="10" cy="10" r="8" className="sketchy" />
                </svg>
                
                {/* Ink Fill inside the circle */}
                <div className={`w-3.5 h-3.5 rounded-full bg-primary/95 transition-opacity duration-300 absolute flex items-center justify-center ink-checkbox-fill ${todo.isCompleted ? 'active' : ''}`}>
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none" className="text-primary-foreground">
                        <path d="M1.5 4L3.5 6L6.5 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="sketchy" />
                    </svg>
                </div>
            </button>

            {/* Content */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                    <span className="ink-strike-container text-sm">
                        <span
                            className={`${todo.isCompleted ? 'text-muted-foreground/45 italic' : 'text-foreground'} transition-colors duration-300`}
                        >
                            {todo.title}
                        </span>
                        <span className={`ink-strike-line ${todo.isCompleted ? 'active' : ''}`} />
                    </span>
                    <span className={`text-[10px] md:text-sm tabular-mono ${priorityColors[todo.priority as keyof typeof priorityColors] || 'text-muted-foreground'}`}>
                        {todo.priority}
                    </span>
                    {todo.isRecurring && (
                        <span className="text-[10px] md:text-sm text-muted-foreground tabular-mono">
                            {todo.recurrenceType}
                        </span>
                    )}
                </div>

                {todo.description && (
                    <div className="mt-0.5">
                        <span className="ink-strike-container text-xs">
                            <span className={`text-muted-foreground ${todo.isCompleted ? 'text-muted-foreground/35 italic' : ''} transition-colors duration-300`}>
                                {todo.description.replace(/#[\w-]+/g, '').trim()}
                            </span>
                            <span className={`ink-strike-line ${todo.isCompleted ? 'active' : ''}`} />
                        </span>
                    </div>
                )}

                {todo.dueDate && !todo.isCompleted && (
                    <p className={`text-xs mt-1 tabular-mono ${
                        new Date(todo.dueDate) < new Date()
                            ? 'text-destructive'
                            : new Date(todo.dueDate) <= new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
                                ? 'text-ochre'
                                : 'text-muted-foreground/60'
                    }`}>
                        {new Date(todo.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        {new Date(todo.dueDate) < new Date() && ' · overdue'}
                    </p>
                )}
            </div>

            {/* Focus on task — active rows only */}
            {!todo.isCompleted && (
                <Link
                    href={`/focus?todoId=${encodeURIComponent(todo.id)}${todo.goalId ? `&goalId=${encodeURIComponent(todo.goalId)}` : ''}`}
                    onClick={(e) => e.stopPropagation()}
                    onPointerDown={(e) => e.stopPropagation()}
                    className="text-muted-foreground/40 hover:bg-primary/10 hover:text-primary transition-colors p-1 flex-shrink-0 min-w-11 min-h-11 flex items-center justify-center rounded-lg"
                    title="Start focus session on this task"
                    aria-label={`Focus on task: ${todo.title}`}
                >
                    <Timer size={14} />
                </Link>
            )}

            {/* Delete — inline confirmation */}
            {pendingDelete ? (
                <span className="flex items-center gap-1 flex-shrink-0">
                    <button
                        onClick={(e) => { e.stopPropagation(); onDelete(todo.id) }}
                        className="text-xs text-destructive font-medium px-2 py-1.5 min-h-[44px] rounded hover:bg-destructive/10 transition-colors"
                    >
                        Yes
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); setPendingDelete(false) }}
                        className="text-xs text-muted-foreground font-medium px-2 py-1.5 min-h-[44px] rounded hover:bg-muted transition-colors"
                    >
                        No
                    </button>
                </span>
            ) : (
                <button
                    onClick={(e) => { e.stopPropagation(); setPendingDelete(true) }}
                    onPointerDown={(e) => e.stopPropagation()}
                    className="text-muted-foreground/20 hover:text-destructive transition-colors p-1 flex-shrink-0 min-w-11 min-h-11 flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                    title="Delete task"
                    aria-label="Delete task"
                >
                    <Trash2 size={14} />
                </button>
            )}
        </div>
    )
})
