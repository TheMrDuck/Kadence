'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { TodoItem } from '@/types'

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

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            className={`p-4 rounded-xl border transition-all duration-300 hover:scale-[1.01] bg-card border-l-4 border-l-primary border-y-border border-r-border shadow-sm group`}
        >
            <div className="flex items-start gap-3">
                {/* Drag Handle */}
                <div
                    {...listeners}
                    className="mt-1.5 text-muted-foreground/30 hover:text-foreground cursor-grab active:cursor-grabbing touch-none"
                    title="Drag to reorder"
                >
                    ⋮⋮
                </div>

                <input
                    type="checkbox"
                    checked={todo.isCompleted}
                    onChange={() => onToggle(todo.id, todo.isCompleted)}
                    className="mt-1 w-5 h-5 rounded border-input bg-input checked:bg-primary cursor-pointer"
                />
                <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                        <h3
                            className={`font-semibold text-foreground ${todo.isCompleted ? 'line-through text-muted-foreground' : ''
                                }`}
                        >
                            {todo.title}
                        </h3>
                        {/* Priority Badge */}
                        <span className={`text-[10px] px-2 py-0.5 rounded-full uppercase font-bold tracking-wider ${todo.priority === 'high' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' :
                            todo.priority === 'low' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' :
                                'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                            }`}>
                            {todo.priority}
                        </span>
                        {/* Recurring Badge */}
                        {todo.isRecurring && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full uppercase font-bold tracking-wider bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                                🔄 {todo.recurrenceType}
                            </span>
                        )}
                    </div>

                    {todo.description && (
                        <div className="mt-1">
                            <p
                                className={`text-sm text-muted-foreground ${todo.isCompleted ? 'line-through' : ''
                                    }`}
                            >
                                {todo.description.replace(/#[\w-]+/g, '').trim()}
                            </p>
                            {/* Tags */}
                            {(todo.description.match(/#[\w-]+/g) || []).length > 0 && (
                                <div className="flex gap-1 mt-2 flex-wrap">
                                    {(todo.description.match(/#[\w-]+/g) || []).map((tag, i) => (
                                        <span key={i} className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-md font-medium">
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                    {todo.completedAt && (
                        <p className="text-xs text-green-600 dark:text-green-400 mt-2">
                            Completed: {new Date(todo.completedAt).toLocaleDateString()}
                        </p>
                    )}
                    {/* Due Date */}
                    {todo.dueDate && !todo.isCompleted && (
                        <p className={`text-xs mt-2 flex items-center gap-1 ${
                            new Date(todo.dueDate) < new Date()
                                ? 'text-red-600 dark:text-red-400 font-semibold'
                                : new Date(todo.dueDate) <= new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
                                    ? 'text-orange-500 dark:text-orange-400'
                                : 'text-muted-foreground'
                        }`}>
                            <span>📅</span>
                            Due: {new Date(todo.dueDate).toLocaleDateString()}
                            {new Date(todo.dueDate) < new Date() && <span className="ml-1">(Overdue!)</span>}
                        </p>
                    )}
                </div>
                <button
                    onClick={() => onDelete(todo.id)}
                    onPointerDown={(e) => e.stopPropagation()}
                    className="text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 transition-colors p-1"
                    title="Delete task"
                >
                    🗑️
                </button>
            </div>
        </div>
    )
}
