'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { TodoItem } from '@/types'
import { GripVertical, Trash2 } from 'lucide-react'

interface SortableTodoItemProps {
    todo: TodoItem
    onToggle: (id: string, isCompleted: boolean) => void
    onDelete: (id: string) => void
}

export function SortableTodoItem({ todo, onToggle, onDelete }: SortableTodoItemProps) {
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
        high: 'text-red-500',
        medium: 'text-amber-500',
        low: 'text-emerald-500',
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

            {/* Checkbox */}
            <button
                onClick={() => onToggle(todo.id, todo.isCompleted)}
                className={`mt-0.5 flex-shrink-0 w-4 h-4 rounded-sm border flex items-center justify-center transition-colors
                    ${todo.isCompleted
                        ? 'bg-primary border-primary text-primary-foreground'
                        : 'border-muted-foreground/30 hover:border-primary/50'
                    }`}
            >
                {todo.isCompleted && (
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                        <path d="M1.5 4L3.5 6L6.5 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                )}
            </button>

            {/* Content */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                    <span
                        className={`text-sm ${todo.isCompleted ? 'line-through text-muted-foreground/60' : 'text-foreground'}`}
                    >
                        {todo.title}
                    </span>
                    <span className={`text-[10px] tabular-mono ${priorityColors[todo.priority as keyof typeof priorityColors] || 'text-muted-foreground'}`}>
                        {todo.priority}
                    </span>
                    {todo.isRecurring && (
                        <span className="text-[10px] text-muted-foreground tabular-mono">
                            {todo.recurrenceType}
                        </span>
                    )}
                </div>

                {todo.description && (
                    <p className={`text-xs text-muted-foreground mt-0.5 ${todo.isCompleted ? 'line-through' : ''}`}>
                        {todo.description.replace(/#[\w-]+/g, '').trim()}
                    </p>
                )}

                {todo.dueDate && !todo.isCompleted && (
                    <p className={`text-xs mt-1 tabular-mono ${
                        new Date(todo.dueDate) < new Date()
                            ? 'text-red-500'
                            : new Date(todo.dueDate) <= new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
                                ? 'text-amber-500'
                                : 'text-muted-foreground/60'
                    }`}>
                        {new Date(todo.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        {new Date(todo.dueDate) < new Date() && ' · overdue'}
                    </p>
                )}
            </div>

            {/* Delete */}
            <button
                onClick={() => onDelete(todo.id)}
                onPointerDown={(e) => e.stopPropagation()}
                className="text-muted-foreground/20 hover:text-red-500 transition-colors p-1 flex-shrink-0 opacity-0 group-hover:opacity-100"
                title="Delete task"
            >
                <Trash2 size={14} />
            </button>
        </div>
    )
}
