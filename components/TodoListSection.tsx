'use client'

import { useState, useEffect } from 'react'
import useSWR from 'swr'
import { toast } from 'sonner'
import { TodoItem } from '@/types'
import {
    DndContext,
    closestCenter,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent
} from '@dnd-kit/core'
import {
    arrayMove,
    SortableContext,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { SortableTodoItem } from './SortableTodoItem'
import ClientOnly from './ClientOnly'
import EmptyState from './EmptyState'
import { ListTodo, Plus, AlignLeft, Calendar, Repeat, ChevronDown, Filter, ChevronRight } from 'lucide-react'

const fetcher = (url: string) => fetch(url).then(res => res.json())

interface TodoListSectionProps {
    initialData: TodoItem[]
}

export default function TodoListSection({ initialData }: TodoListSectionProps) {
    const [todos, setTodos] = useState<TodoItem[]>(initialData || [])
    const [newTodoTitle, setNewTodoTitle] = useState('')
    const [newTodoDescription, setNewTodoDescription] = useState('')
    const [newTodoPriority, setNewTodoPriority] = useState('medium')
    const [newTodoDueDate, setNewTodoDueDate] = useState('')
    const [newTodoRecurring, setNewTodoRecurring] = useState(false)
    const [newTodoRecurrenceType, setNewTodoRecurrenceType] = useState<'daily' | 'weekly'>('daily')
    const [newTodoRecurrenceDays, setNewTodoRecurrenceDays] = useState<string[]>([])
    const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all')
    const [showAdvanced, setShowAdvanced] = useState(false)
    const [pendingBulkComplete, setPendingBulkComplete] = useState(false)

    // SWR for todos with cross-device sync
    const { data: swrData, error, isLoading, mutate } = useSWR(
        () => `/api/todos?filter=${filter}`,
        fetcher,
        {
            revalidateOnFocus: true,
            revalidateOnReconnect: true,
            dedupingInterval: 5000,
            refreshInterval: 30000,
        }
    )

    const loading = isLoading

    // Update local state when SWR data changes
    useEffect(() => {
        if (swrData?.success && swrData.data) {
            setTodos(swrData.data)
        }
    }, [swrData])

    // DnD Hooks MUST be at the top level, before any early returns.
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        })
    )

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event

        if (over && active.id !== over.id) {
            setTodos((items) => {
                const oldIndex = items.findIndex((item) => item.id === active.id)
                const newIndex = items.findIndex((item) => item.id === over.id)

                const newItems = arrayMove(items, oldIndex, newIndex)

                // Optimistic update
                const updates = newItems.map((item, index) => ({
                    id: item.id,
                    order: newItems.length - index // Higher order first
                }))

                // Send to API
                fetch('/api/todos', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ updates })
                }).catch(() => {
                    toast.error('Failed to save order')
                    mutate(`/api/todos?filter=${filter}`)
                })

                return newItems
            })
        }
    }

    const handleAddTodo = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newTodoTitle.trim()) return

        try {
            const response = await fetch('/api/todos', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    title: newTodoTitle,
                    description: newTodoDescription || undefined,
                    priority: newTodoPriority,
                    dueDate: newTodoDueDate || undefined,
                    isRecurring: newTodoRecurring,
                    recurrenceType: newTodoRecurring ? newTodoRecurrenceType : undefined,
                    recurrenceDays: newTodoRecurring ? newTodoRecurrenceDays : undefined,
                    order: todos.length + 1 // Newest on top
                }),
            })
            const data = await response.json()
            if (data.success) {
                setNewTodoTitle('')
                setNewTodoDescription('')
                setNewTodoPriority('medium')
                setNewTodoDueDate('')
                setNewTodoRecurring(false)
                setNewTodoRecurrenceType('daily')
                setNewTodoRecurrenceDays([])
                // Helper to refresh current view
                mutate(`/api/todos?filter=${filter}`)
                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new Event('streakRefresh'))
                }
            } else {
                toast.error(data.error || 'Failed to add task')
            }
        } catch (error) {
            toast.error('Failed to add task')
        }
    }

    const handleToggleTodo = async (todoId: string, isCompleted: boolean) => {
        const todo = todos.find(t => t.id === todoId)
        const wasCompleted = isCompleted

        try {
            const response = await fetch('/api/todos', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    todoId,
                    isCompleted: !isCompleted,
                }),
            })
            const data = await response.json()
            if (data.success) {
                mutate(`/api/todos?filter=${filter}`)
                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new Event('streakRefresh'))
                }
                if (!wasCompleted) {
                    toast.success(`Completed "${todo?.title || 'task'}"`, {
                        action: {
                            label: 'Undo',
                            onClick: async () => {
                                await fetch('/api/todos', {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ todoId, isCompleted: false }),
                                })
                                mutate(`/api/todos?filter=${filter}`)
                            },
                        },
                        duration: 5000,
                    })
                }
            }
        } catch (error) {
            toast.error('Failed to update task')
        }
    }

    const handleDeleteTodo = async (todoId: string) => {
        try {
            const response = await fetch(`/api/todos?todoId=${todoId}`, {
                method: 'DELETE',
            })
            const data = await response.json()
            if (data.success) {
                mutate(`/api/todos?filter=${filter}`)
                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new Event('streakRefresh'))
                }
            }
        } catch (error) {
            toast.error('Failed to delete task')
        }
    }

    const handleBulkComplete = async () => {
        const activeTodos = todos.filter(t => !t.isCompleted)
        if (activeTodos.length === 0) return

        // Optimistic update
        setTodos(prev => prev.map(t => ({ ...t, isCompleted: true })))

        // Complete each todo
        const results = await Promise.allSettled(
            activeTodos.map(todo =>
                fetch('/api/todos', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ todoId: todo.id, isCompleted: true }),
                }).then(res => res.json())
            )
        )

        // Check for failures
        const failures = results.filter(r => r.status === 'rejected' || !r.value?.success)
        if (failures.length > 0) {
            // Revert failed todos
            setTodos(prev => prev.map(t => {
                const wasActive = activeTodos.some(at => at.id === t.id)
                if (wasActive && failures.some((f, i) => activeTodos[i]?.id === t.id)) {
                    return { ...t, isCompleted: false }
                }
                return t
            }))
            toast.error(`${failures.length} of ${activeTodos.length} tasks failed to complete`)
        } else {
            // Refresh data
            mutate(`/api/todos?filter=${filter}`)
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new Event('streakRefresh'))
            }
        }
    }

    if (loading && todos.length === 0) {
        return (
            <div className="bg-card rounded-xl p-6 shadow-resting border border-border animate-pulse">
                <div className="h-8 bg-muted rounded w-1/3 mb-4"></div>
                <div className="space-y-3">
                    <div className="h-16 bg-muted rounded"></div>
                    <div className="h-16 bg-muted rounded"></div>
                </div>
            </div>
        )
    }

    const activeTodos = todos.filter(t => !t.isCompleted)
    const completedTodos = todos.filter(t => t.isCompleted)

    const displayTodos = filter === 'all'
        ? todos
        : filter === 'active'
            ? todos.filter(t => !t.isCompleted)
            : todos.filter(t => t.isCompleted)

    return (
        <ClientOnly>
            <div>
                {/* Header Metadata */}
                <div className="pb-3 border-b border-border/30 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-muted-foreground/70 text-xs">
                        <ListTodo size={14} className="text-muted-foreground/50" />
                        <span className="tabular-mono font-medium">{todos.filter(t => !t.isCompleted).length} remaining</span>
                        <span>·</span>
                        <span className="tabular-mono">{todos.filter(t => t.isCompleted).length} done</span>
                    </div>
                </div>

                {/* Add Todo Form */}
                <form onSubmit={handleAddTodo} className="py-3 border-b border-border/30 bg-muted/20 -mx-5 px-5">
                    <div className="space-y-3">
                        {/* Title + Submit — always visible */}
                        <div className="flex gap-2 items-center">
                            <input
                                type="text"
                                aria-label="New task title"
                                value={newTodoTitle}
                                onChange={(e) => setNewTodoTitle(e.target.value)}
                                placeholder="Add a new task..."
                                className="input-standard pl-4 pr-4 py-2.5 text-sm font-medium flex-1"
                            />
                            <button
                                type="submit"
                                className="btn btn-primary btn-sm flex-shrink-0"
                            >
                                <Plus size={14} />
                                Add
                            </button>
                        </div>

                        {/* More options toggle */}
                        <button
                            type="button"
                            onClick={() => setShowAdvanced(!showAdvanced)}
                            className="flex items-center gap-1 text-[11px] md:text-xs text-muted-foreground/60 hover:text-muted-foreground transition-colors"
                        >
                            <ChevronRight size={12} className={`transition-transform ${showAdvanced ? 'rotate-90' : ''}`} />
                            More options
                        </button>

                        {/* Advanced fields — progressive disclosure */}
                        {showAdvanced && (
                            <div className="flex flex-wrap gap-2 items-center animate-fade-in">
                                <div className="relative flex-1 min-w-[120px]">
                                    <AlignLeft size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/40" />
                                    <input
                                        type="text"
                                        aria-label="Task description"
                                        value={newTodoDescription}
                                        onChange={(e) => setNewTodoDescription(e.target.value)}
                                        placeholder="Description"
                                        className="w-full pl-8 pr-3 py-2 input-standard text-xs"
                                    />
                                </div>
                                <div className="relative">
                                    <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground/40 pointer-events-none" />
                                    <select
                                        aria-label="Task priority"
                                        value={newTodoPriority}
                                        onChange={(e) => setNewTodoPriority(e.target.value)}
                                        className="appearance-none input-standard pr-7 text-xs"
                                    >
                                        <option value="low">Low</option>
                                        <option value="medium">Medium</option>
                                        <option value="high">High</option>
                                    </select>
                                </div>
                                <div className="relative">
                                    <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/40 pointer-events-none" />
                                    <input
                                        type="date"
                                        aria-label="Due date"
                                        value={newTodoDueDate}
                                        onChange={(e) => setNewTodoDueDate(e.target.value)}
                                        className="pl-9 pr-3 py-2 input-standard text-xs"
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setNewTodoRecurring(!newTodoRecurring)}
                                    className={`p-2 rounded-lg transition-colors ${
                                        newTodoRecurring
                                            ? 'bg-primary/10 text-primary border border-primary/20'
                                            : 'bg-background/50 text-muted-foreground/40 border border-border/50 hover:text-muted-foreground'
                                    }`}
                                    title="Recurring task"
                                    aria-label="Recurring task"
                                >
                                    <Repeat size={14} />
                                </button>
                            </div>
                        )}
                    </div>
                </form>

                {/* Filter Buttons */}
                <div className="py-2.5 flex items-center justify-between border-b border-border/30">
                    <div className="flex items-center gap-2">
                        <Filter size={12} className="text-muted-foreground/40" />
                        <button
                            onClick={() => setFilter('all')}
                            className={`px-3 py-1 rounded-md text-xs font-medium transition-colors tabular-mono ${filter === 'all'
                                ? 'bg-primary/10 text-primary border border-primary/20'
                                : 'text-muted-foreground/60 hover:text-foreground hover:bg-muted/50'
                                }`}
                        >
                            All
                        </button>
                        <button
                            onClick={() => setFilter('active')}
                            className={`px-3 py-1 rounded-md text-xs font-medium transition-colors tabular-mono ${filter === 'active'
                                ? 'bg-primary/10 text-primary border border-primary/20'
                                : 'text-muted-foreground/60 hover:text-foreground hover:bg-muted/50'
                                }`}
                        >
                            Active
                        </button>
                        <button
                            onClick={() => setFilter('completed')}
                            className={`px-3 py-1 rounded-md text-xs font-medium transition-colors tabular-mono ${filter === 'completed'
                                ? 'bg-primary/10 text-primary border border-primary/20'
                                : 'text-muted-foreground/60 hover:text-foreground hover:bg-muted/50'
                                }`}
                        >
                            Done
                        </button>
                    </div>
                    {todos.some(t => !t.isCompleted) && (
                        pendingBulkComplete ? (
                            <span className="flex items-center gap-1">
                                <button
                                    onClick={() => { handleBulkComplete(); setPendingBulkComplete(false) }}
                                    className="text-xs text-destructive font-medium px-2 py-1.5 min-h-[44px] rounded hover:bg-destructive/10 transition-colors"
                                >
                                    Yes, complete {activeTodos.length}
                                </button>
                                <button
                                    onClick={() => setPendingBulkComplete(false)}
                                    className="text-xs text-muted-foreground font-medium px-2 py-1.5 min-h-[44px] rounded hover:bg-muted transition-colors"
                                >
                                    No
                                </button>
                            </span>
                        ) : (
                            <button
                                onClick={() => setPendingBulkComplete(true)}
                                className="text-xs text-muted-foreground/60 hover:text-foreground px-3 py-1 rounded-md hover:bg-muted/50 transition-colors"
                            >
                                Complete All
                            </button>
                        )
                    )}
                </div>

                {/* Todo List */}
                <div className="py-2">
                    {displayTodos.length === 0 ? (
                        <div className="py-10">
                            {filter === 'all' ? (
                                <EmptyState
                                    icon={<ListTodo size={32} className="text-muted-foreground/30" />}
                                    title="No tasks yet"
                                    description="Add your first task to get started"
                                    action={{
                                        label: 'Add Task',
                                        onClick: () => document.querySelector<HTMLInputElement>('input[aria-label="New task title"]')?.focus()
                                    }}
                                />
                            ) : filter === 'active' ? (
                                <EmptyState
                                    icon={<ListTodo size={32} className="text-muted-foreground/30" />}
                                    title="All caught up"
                                    description="You've completed all your tasks"
                                />
                            ) : (
                                <EmptyState
                                    icon={<ListTodo size={32} className="text-muted-foreground/30" />}
                                    title="No completed tasks"
                                    description="Complete some tasks to see them here"
                                />
                            )}
                        </div>
                    ) : (
                        <DndContext
                            id="todo-list-dnd"
                            sensors={sensors}
                            collisionDetection={closestCenter}
                            onDragEnd={handleDragEnd}
                        >

                            <SortableContext
                                items={displayTodos.map(t => t.id)}
                                strategy={verticalListSortingStrategy}
                            >
                                {displayTodos.map((todo) => (
                                    <SortableTodoItem
                                        key={todo.id}
                                        todo={todo}
                                        onToggle={handleToggleTodo}
                                        onDelete={handleDeleteTodo}
                                    />
                                ))}
                            </SortableContext>
                        </DndContext>
                    )}
                </div>
            </div>
        </ClientOnly>
    )
}
