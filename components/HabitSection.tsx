'use client'

import { useState, useEffect } from 'react'
import confetti from 'canvas-confetti'
import EmptyState from './EmptyState'
import { ListItemSkeleton } from './Skeleton'
import HabitTemplatesLibrary from './HabitTemplatesLibrary'

interface Habit {
    id: string
    title: string
    category: string | null
    completed: boolean
}

interface HabitSectionProps {
    initialHabits: Habit[]
    isLoading?: boolean
}

export default function HabitSection({ initialHabits, isLoading = false }: HabitSectionProps) {
    const [habits, setHabits] = useState(initialHabits)
    const [isAdding, setIsAdding] = useState(false)
    const [newHabitTitle, setNewHabitTitle] = useState('')
    const [showTemplates, setShowTemplates] = useState(false)
    const [loading, setLoading] = useState(true)

    // Listen for keyboard shortcuts
    useEffect(() => {
        const handleHabitKeyboardAdd = () => {
            setIsAdding(true)
        }
        window.addEventListener('habitKeyboardAdd', handleHabitKeyboardAdd)
        return () => window.removeEventListener('habitKeyboardAdd', handleHabitKeyboardAdd)
    }, [])

    // Fetch latest habits on mount to ensure sync with DB
    useEffect(() => {
        const fetchHabits = async () => {
            try {
                const response = await fetch('/api/habits')
                const data = await response.json()
                if (data.success && data.data) {
                    setHabits(data.data)
                }
            } catch (error) {
                console.error('Error fetching habits:', error)
            } finally {
                setLoading(false)
            }
        }
        fetchHabits()
    }, [])

    const handleToggle = async (id: string, completed: boolean) => {
        setHabits(prev => prev.map(h =>
            h.id === id ? { ...h, completed } : h
        ))

        if (completed) {
            confetti({
                particleCount: 50,
                spread: 60,
                origin: { y: 0.7 }
            })
        }

        try {
            const response = await fetch(`/api/habits`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, completed }),
            })
            const result = await response.json()
            if (!result.success) {
                setHabits(prev => prev.map(h =>
                    h.id === id ? { ...h, completed: !completed } : h
                ))
                alert('Failed to update habit')
            }
        } catch (error) {
            console.error('Error toggling habit:', error)
            setHabits(prev => prev.map(h =>
                h.id === id ? { ...h, completed: !completed } : h
            ))
        }
    }

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newHabitTitle.trim()) return

        try {
            const response = await fetch('/api/habits', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: newHabitTitle }),
            })
            const result = await response.json()
            if (result.success) {
                setNewHabitTitle('')
                setIsAdding(false)
            } else {
                alert('Failed to create habit')
            }
        } catch (error) {
            console.error('Error creating habit:', error)
            alert('Failed to create habit')
        }
    }

    const handleBulkComplete = async () => {
        const incompleteHabits = habits.filter(h => !h.completed)
        if (incompleteHabits.length === 0) return

        // Optimistic update
        setHabits(prev => prev.map(h => ({ ...h, completed: true })))

        // Confetti for all completions
        confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.7 }
        })

        // Complete each habit
        const results = await Promise.allSettled(
            incompleteHabits.map(habit =>
                fetch('/api/habits', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id: habit.id, completed: true }),
                }).then(res => res.json())
            )
        )

        // Check for failures
        const failures = results.filter(r => r.status === 'rejected' || !r.value?.success)
        if (failures.length > 0) {
            // Revert failed habits
            setHabits(prev => prev.map(h => {
                const wasIncomplete = incompleteHabits.some(ih => ih.id === h.id)
                if (wasIncomplete && failures.some((f, i) => incompleteHabits[i]?.id === h.id)) {
                    return { ...h, completed: false }
                }
                return h
            }))
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this habit?')) return

        setHabits(prev => prev.filter(h => h.id !== id))

        try {
            const response = await fetch(`/api/habits?id=${id}`, {
                method: 'DELETE',
            })
            const result = await response.json()
            if (!result.success) {
                alert('Failed to delete habit')
            }
        } catch (error) {
            console.error('Error deleting habit:', error)
            alert('Failed to delete habit')
        }
    }

    const displayHabits = initialHabits

    return (
        <div>
            {/* Header row: Add + Templates + Complete All buttons */}
            <div className="flex justify-between items-center mb-3">
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setIsAdding(!isAdding)}
                        className={`text-xs px-2.5 py-1.5 rounded-lg border transition-colors touch-item
                            ${isAdding
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'text-muted-foreground hover:text-foreground border-border/40 hover:border-border'
                            }`}
                        style={{ minHeight: 32 }}
                    >
                        {isAdding ? 'Cancel' : '+ Add'}
                    </button>
                    <button
                        onClick={() => setShowTemplates(!showTemplates)}
                        className="text-xs text-muted-foreground hover:text-foreground px-2.5 py-1.5 rounded-lg border border-border/40 hover:border-border transition-colors touch-item"
                        style={{ minHeight: 32 }}
                    >
                        Templates
                    </button>
                    {habits.some(h => !h.completed) && (
                        <button
                            onClick={handleBulkComplete}
                            className="text-xs text-muted-foreground hover:text-foreground px-2.5 py-1.5 rounded-lg border border-border/40 hover:border-border transition-colors touch-item"
                            style={{ minHeight: 32 }}
                        >
                            Complete All
                        </button>
                    )}
                </div>
                {habits.length > 0 && (
                    <span className="text-[10px] text-muted-foreground tabular-mono">
                        {habits.filter(h => h.completed).length}/{habits.length} done
                    </span>
                )}
            </div>

            {/* Quick add form */}
            {isAdding && (
                <form onSubmit={handleCreate} className="mb-3 flex gap-2 animate-fade-in items-end">
                    <input
                        type="text"
                        value={newHabitTitle}
                        onChange={(e) => setNewHabitTitle(e.target.value)}
                        placeholder="Habit name..."
                        className="mobile-compact-input flex-1 bg-muted border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                        autoFocus
                    />
                    <button
                        type="submit"
                        className="h-10 px-4 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors"
                    >
                        Save
                    </button>
                </form>
            )}

            {/* Habit list — chip grid on mobile, full rows on desktop */}
            {isLoading ? (
                <div className="grid grid-cols-2 md:grid-cols-1 gap-2">
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className="animate-pulse h-12 bg-muted/50 rounded-xl" />
                    ))}
                </div>
            ) : displayHabits.length === 0 && !isAdding ? (
                <EmptyState
                    icon="✨"
                    title="No habits yet"
                    description="Start building your streak today!"
                    action={{ label: 'Add First Habit', onClick: () => setIsAdding(true) }}
                />
            ) : (
                /* Mobile: 2-col chip grid | Desktop: single-col list rows */
                <div className="grid grid-cols-2 md:grid-cols-1 gap-2 md:gap-0">
                    {displayHabits.map((habit) => (
                        <div
                            key={habit.id}
                            className="habit-chip group touch-item"
                            data-completed={habit.completed}
                        >
                            {/* Check button */}
                            <button
                                onClick={() => handleToggle(habit.id, !habit.completed)}
                                className="habit-chip-check flex-shrink-0"
                                aria-label={habit.completed ? 'Mark incomplete' : 'Mark complete'}
                            >
                                {habit.completed && (
                                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className="text-primary-foreground">
                                        <path d="M2 5L4.5 7.5L8 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                )}
                            </button>

                            {/* Title */}
                            <span
                                className={`flex-1 text-xs font-medium leading-snug truncate transition-colors ${
                                    habit.completed ? 'text-muted-foreground line-through' : 'text-foreground'
                                }`}
                            >
                                {habit.title}
                            </span>

                            {/* Delete — visible on hover/touch only on desktop; always accessible */}
                            <button
                                onClick={(e) => { e.stopPropagation(); handleDelete(habit.id) }}
                                className="flex-shrink-0 text-muted-foreground/20 hover:text-destructive transition-colors opacity-0 group-hover:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                                style={{ minWidth: 24, minHeight: 24, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                aria-label={`Delete ${habit.title}`}
                            >
                                <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                                    <path d="M2 4H12M5 4V3C5 2.4 5.4 2 6 2H8C8.6 2 9 2.4 9 3V4M11 4V11C11 11.6 10.6 12 10 12H4C3.4 12 3 11.6 3 11V4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* Habit Templates Library */}
            {showTemplates && (
                <div className="mt-4 pt-4 border-t border-border/30">
                    <HabitTemplatesLibrary
                        onTemplateSelect={() => {
                            setShowTemplates(false)
                            setIsAdding(false)
                        }}
                    />
                </div>
            )}
        </div>
    )
}

