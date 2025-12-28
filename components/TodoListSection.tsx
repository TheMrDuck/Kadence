'use client'

import { useEffect, useState } from 'react'
import { TodoItem } from '@/types'

export default function TodoListSection() {
    const [todos, setTodos] = useState<TodoItem[]>([])
    const [loading, setLoading] = useState(true)
    const [newTodoTitle, setNewTodoTitle] = useState('')
    const [newTodoDescription, setNewTodoDescription] = useState('')
    const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all')

    useEffect(() => {
        fetchTodos()
    }, [filter])

    const fetchTodos = async () => {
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
                    userId: 'default-user',
                    title: newTodoTitle,
                    description: newTodoDescription || undefined,
                }),
            })
            const data = await response.json()
            if (data.success) {
                setNewTodoTitle('')
                setNewTodoDescription('')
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

    if (loading) {
        return (
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20 animate-pulse">
                <div className="h-8 bg-white/20 rounded w-1/3 mb-4"></div>
                <div className="space-y-3">
                    <div className="h-16 bg-white/20 rounded"></div>
                    <div className="h-16 bg-white/20 rounded"></div>
                </div>
            </div>
        )
    }

    const activeTodos = todos.filter(t => !t.isCompleted)
    const completedTodos = todos.filter(t => t.isCompleted)

    return (
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20 animate-slide-up">
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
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
                        className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    />
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={newTodoDescription}
                            onChange={(e) => setNewTodoDescription(e.target.value)}
                            placeholder="Description (optional)"
                            className="flex-1 px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 text-sm"
                        />
                        <button
                            type="submit"
                            className="px-6 py-2 bg-blue-500/30 hover:bg-blue-500/50 text-blue-200 rounded-lg transition-all duration-300 hover:scale-105 border border-blue-400/50 font-semibold"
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
                            ? 'bg-blue-500/30 text-blue-200 border border-blue-400/50'
                            : 'bg-white/10 text-gray-300 border border-white/20 hover:bg-white/20'
                        }`}
                >
                    All ({todos.length})
                </button>
                <button
                    onClick={() => setFilter('active')}
                    className={`px-4 py-1 rounded-lg text-sm font-semibold transition-all ${filter === 'active'
                            ? 'bg-blue-500/30 text-blue-200 border border-blue-400/50'
                            : 'bg-white/10 text-gray-300 border border-white/20 hover:bg-white/20'
                        }`}
                >
                    Active ({activeTodos.length})
                </button>
                <button
                    onClick={() => setFilter('completed')}
                    className={`px-4 py-1 rounded-lg text-sm font-semibold transition-all ${filter === 'completed'
                            ? 'bg-blue-500/30 text-blue-200 border border-blue-400/50'
                            : 'bg-white/10 text-gray-300 border border-white/20 hover:bg-white/20'
                        }`}
                >
                    Completed ({completedTodos.length})
                </button>
            </div>

            {/* Todo List */}
            <div className="space-y-2">
                {todos.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                        {filter === 'completed' ? 'No completed tasks yet' : 'No tasks yet. Add one above!'}
                    </div>
                ) : (
                    todos.map((todo) => (
                        <div
                            key={todo.id}
                            className={`p-4 rounded-xl border transition-all duration-300 hover:scale-[1.01] ${todo.isCompleted
                                    ? 'bg-green-500/10 border-green-400/30'
                                    : 'bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border-indigo-400/30'
                                }`}
                        >
                            <div className="flex items-start gap-3">
                                <input
                                    type="checkbox"
                                    checked={todo.isCompleted}
                                    onChange={() => handleToggleTodo(todo.id, todo.isCompleted)}
                                    className="mt-1 w-5 h-5 rounded border-2 border-white/30 bg-white/10 checked:bg-green-500/50 cursor-pointer"
                                />
                                <div className="flex-1">
                                    <h3
                                        className={`font-semibold text-white ${todo.isCompleted ? 'line-through opacity-60' : ''
                                            }`}
                                    >
                                        {todo.title}
                                    </h3>
                                    {todo.description && (
                                        <p
                                            className={`text-sm text-gray-300 mt-1 ${todo.isCompleted ? 'line-through opacity-60' : ''
                                                }`}
                                        >
                                            {todo.description}
                                        </p>
                                    )}
                                    {todo.completedAt && (
                                        <p className="text-xs text-green-300 mt-1">
                                            Completed: {new Date(todo.completedAt).toLocaleDateString()}
                                        </p>
                                    )}
                                </div>
                                <button
                                    onClick={() => handleDeleteTodo(todo.id)}
                                    className="text-red-400 hover:text-red-300 transition-colors p-1"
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
