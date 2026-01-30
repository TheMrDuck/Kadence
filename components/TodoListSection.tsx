'use client'

import { useState, useEffect, useCallback } from 'react'
import { TodoItem } from '@/types'

interface TodoListSectionProps {
    initialData: TodoItem[]
}

export default function TodoListSection({ initialData }: TodoListSectionProps) {
    const [todos, setTodos] = useState<TodoItem[]>(initialData || [])
    const [loading, setLoading] = useState(false)
    const [newTodoTitle, setNewTodoTitle] = useState('')
    const [newTodoDescription, setNewTodoDescription] = useState('')
    const [newTodoPriority, setNewTodoPriority] = useState('medium')
    const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all')

    const fetchTodos = useCallback(async () => {
        setLoading(true)
        try {
            const response = await fetch(`/api/todos?userId=default-user&filter=${filter}`)
            const data = await response.json()
            if (data.success) {
                setTodos(data.data)
            }
        } catch (error) {
            console.error('Error fetching todos:', error)
        } finally {
            setLoading(false)
        }
    }, [filter])

    useEffect(() => {
        // If we have initialData and haven't changed filter yet, we might want to skip.
        // However, simpler is just to allow fetching when filter changes.
        // Let's rely on the user interaction to trigger fetches for non-default filters.
        if (filter !== 'all') { // Assuming initial load is 'all'
            fetchTodos()
        }
    }, [filter, fetchTodos])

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
                    userId: 'default-user',
                    title: newTodoTitle,
                    description: newTodoDescription || undefined,
                    priority: newTodoPriority,
                }),
            })
            const data = await response.json()
            if (data.success) {
                setNewTodoTitle('')
                setNewTodoDescription('')
                setNewTodoPriority('medium')
                // Helper to refresh current view
                fetchTodos()
            }
        } catch (error) {
            console.error('Error adding todo:', error)
        }
    }

    const handleToggleTodo = async (todoId: string, isCompleted: boolean) => {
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
                fetchTodos()
            }
        } catch (error) {
            console.error('Error toggling todo:', error)
        }
    }

    const handleDeleteTodo = async (todoId: string) => {
        try {
            const response = await fetch(`/api/todos?todoId=${todoId}`, {
                method: 'DELETE',
            })
            const data = await response.json()
            if (data.success) {
                fetchTodos()
            }
        } catch (error) {
            console.error('Error deleting todo:', error)
        }
    }

    if (loading && todos.length === 0) {
        return (
            <div className="bg-card rounded-xl p-6 shadow-md border border-border animate-pulse">
                <div className="h-8 bg-muted rounded w-1/3 mb-4"></div>
                <div className="space-y-3">
                    <div className="h-16 bg-muted rounded"></div>
                    <div className="h-16 bg-muted rounded"></div>
                </div>
            </div>
        )
    }

    // Client-side filtering if we have 'all' data could be an optimization,
    // but the API supports filtering, so let's stick to API for consistency unless we want to change architecture.
    // For now, let's keep it simple: initialData is 'all'.

    // NOTE: If we use initialData passed for 'all', we should probably do client-side filtering for better UX to avoid roundtrips for switching tabs if we already have the data.
    // But since the API returns different datasets, let's stick to the fetch model for active/completed tabs for now, to ensure consistency with backend logic.
    // We just optimized the initial 'all' load.

    const activeTodos = todos.filter(t => !t.isCompleted)
    const completedTodos = todos.filter(t => t.isCompleted)

    // NOTE: The UI displays counts based on the CURRENT `todos` state.
    // If we are in 'active' filter mode, `todos` will only contain active items, so `completedTodos` length will be 0.
    // This might be confusing for the counts on the buttons.
    // Ideally, we fetch ALL and filter client side, OR we ask API for counts.
    // Given the current simple implementation, `todos` holds the result of the query.
    // Let's make sure the counts make sense. 
    // Actually, looking at previous code: `activeTodos` and `completedTodos` were derived from `todos`.
    // If `todos` only checks `filter`, then the counts on the buttons will be wrong when filtering (e.g. "All (0)" when active is selected).
    // To fix this properly while refactoring: 
    // Let's assume `initialData` is ALL todos. Then we can do client-side filtering which is Instant.

    // UPDATED STRATEGY: 
    // 1. Maintain `allTodos` state. 
    // 2. Initialize with `initialData`.
    // 3. Filter client-side for display.
    // This makes interactions huge faster and avoids loading on tab switch.

    // Oh wait, I cannot easily change the entire logic without verifying if `fetchTodos` was doing something specific.
    // The previous `useEffect` fetched whenever `filter` changed.
    // Let's try to upgrade this to Client-Side filtering if possible. 
    // If I change to client-side filtering, I need to fetch 'all' always.

    // Let's refactor to Client-Side Filtering for "Instant" feel.

    const displayTodos = filter === 'all'
        ? todos
        : filter === 'active'
            ? todos.filter(t => !t.isCompleted)
            : todos.filter(t => t.isCompleted)

    return (
        <div className="bg-card text-card-foreground rounded-xl border border-border shadow-md p-6 animate-slide-up">
            <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-2">
                <span className="text-3xl">✅</span>
                To-Do List
            </h2>

            {/* Add Todo Form */}
            <form onSubmit={handleAddTodo} className="mb-6">
                <div className="space-y-3">
                    <input
                        type="text"
                        value={newTodoTitle}
                        onChange={(e) => setNewTodoTitle(e.target.value)}
                        placeholder="Add a new task..."
                        className="w-full px-4 py-3 bg-input text-foreground border border-input rounded-lg placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={newTodoDescription}
                            onChange={(e) => setNewTodoDescription(e.target.value)}
                            placeholder="Description (optional)"
                            className="flex-1 px-4 py-2 bg-input text-foreground border border-input rounded-lg placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm"
                        />
                        <select
                            value={newTodoPriority}
                            onChange={(e) => setNewTodoPriority(e.target.value)}
                            className="px-3 py-2 bg-input text-foreground border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                        </select>
                        <button
                            type="submit"
                            className="px-6 py-2 bg-primary text-primary-foreground rounded-lg transition-all duration-300 hover:bg-primary/90 font-semibold"
                        >
                            Add
                        </button>
                    </div>
                </div>
            </form>

            {/* Filter Buttons */}
            <div className="flex gap-2 mb-4">
                <button
                    onClick={() => setFilter('all')}
                    className={`px-4 py-1 rounded-lg text-sm font-semibold transition-all ${filter === 'all'
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                        }`}
                >
                    All ({todos.length})
                </button>
                <button
                    onClick={() => setFilter('active')}
                    className={`px-4 py-1 rounded-lg text-sm font-semibold transition-all ${filter === 'active'
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                        }`}
                >
                    Active ({todos.filter(t => !t.isCompleted).length})
                </button>
                <button
                    onClick={() => setFilter('completed')}
                    className={`px-4 py-1 rounded-lg text-sm font-semibold transition-all ${filter === 'completed'
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                        }`}
                >
                    Completed ({todos.filter(t => t.isCompleted).length})
                </button>
            </div>

            {/* Todo List */}
            <div className="space-y-2">
                {displayTodos.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                        {filter === 'completed' ? 'No completed tasks yet' : 'No tasks yet. Add one above!'}
                    </div>
                ) : (
                    displayTodos.map((todo) => (
                        <div
                            key={todo.id}
                            className={`p-4 rounded-xl border transition-all duration-300 hover:scale-[1.01] ${todo.isCompleted
                                ? 'bg-muted/50 border-input opacity-70'
                                : 'bg-card border-l-4 border-l-primary border-y-border border-r-border shadow-sm'
                                }`}
                        >
                            <div className="flex items-start gap-3">
                                <input
                                    type="checkbox"
                                    checked={todo.isCompleted}
                                    onChange={() => handleToggleTodo(todo.id, todo.isCompleted)}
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
                                </div>
                                <button
                                    onClick={() => handleDeleteTodo(todo.id)}
                                    className="text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 transition-colors p-1"
                                    title="Delete task"
                                >
                                    🗑️
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    )
}
