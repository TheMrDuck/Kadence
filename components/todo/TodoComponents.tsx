'use client'

import { useState } from 'react'
import { Skeleton } from '@/components/ui/Skeleton'

interface TodoFormProps {
    onSubmit: (title: string, description: string, priority: string) => Promise<void>
    isSubmitting?: boolean
}

export function TodoForm({ onSubmit, isSubmitting = false }: TodoFormProps) {
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [priority, setPriority] = useState('medium')

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!title.trim()) return

        await onSubmit(title, description, priority)
        setTitle('')
        setDescription('')
        setPriority('medium')
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-3 mb-4">
            <input
                type="text"
                placeholder="Add a new task..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-border bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                disabled={isSubmitting}
            />
            <input
                type="text"
                placeholder="Description (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-border bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                disabled={isSubmitting}
            />
            <div className="flex gap-2">
                <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm"
                    disabled={isSubmitting}
                >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                </select>
                <button
                    type="submit"
                    disabled={isSubmitting || !title.trim()}
                    className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isSubmitting ? 'Adding...' : 'Add'}
                </button>
            </div>
        </form>
    )
}

// Loading skeleton for todo list
export function TodoListSkeleton() {
    return (
        <div className="space-y-3">
            {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-lg border border-border">
                    <Skeleton className="w-5 h-5 rounded" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                    </div>
                    <Skeleton className="w-16 h-6 rounded-full" />
                </div>
            ))}
        </div>
    )
}

// Error state component
interface ErrorStateProps {
    message: string
    onRetry?: () => void
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
    return (
        <div className="text-center py-8 px-4">
            <div className="text-4xl mb-3">⚠️</div>
            <p className="text-red-400 mb-4">{message}</p>
            {onRetry && (
                <button
                    onClick={onRetry}
                    className="px-4 py-2 bg-primary/20 text-primary rounded-lg hover:bg-primary/30 transition-colors"
                >
                    Try Again
                </button>
            )}
        </div>
    )
}

// Filter tabs component
interface FilterTabsProps {
    filter: 'all' | 'active' | 'completed'
    onFilterChange: (filter: 'all' | 'active' | 'completed') => void
    counts: { all: number; active: number; completed: number }
}

export function FilterTabs({ filter, onFilterChange, counts }: FilterTabsProps) {
    const tabs: { key: 'all' | 'active' | 'completed'; label: string }[] = [
        { key: 'all', label: 'All' },
        { key: 'active', label: 'Active' },
        { key: 'completed', label: 'Completed' },
    ]

    return (
        <div className="flex gap-2 mb-4">
            {tabs.map((tab) => (
                <button
                    key={tab.key}
                    onClick={() => onFilterChange(tab.key)}
                    className={`px-3 py-1 rounded-full text-sm font-medium transition-all ${filter === tab.key
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground hover:bg-muted/80'
                        }`}
                >
                    {tab.label} ({counts[tab.key]})
                </button>
            ))}
        </div>
    )
}
