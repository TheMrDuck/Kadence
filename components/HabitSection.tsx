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
    currentStreak: number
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
            <div className="flex justify-between items-center mb-3">
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setIsAdding(!isAdding)}
                        className={`text-xs px-2.5 py-1 rounded-md border transition-colors
                            ${isAdding
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'text-muted-foreground hover:text-foreground border-border/40 hover:border-border'
                            }`}
                    >
                        {isAdding ? 'Cancel' : 'Add'}
                    </button>
                    <button
                        onClick={() => setShowTemplates(!showTemplates)}
                        className="text-xs text-muted-foreground hover:text-foreground px-2.5 py-1 rounded-md border border-border/40 hover:border-border transition-colors"
                    >
                        Templates
                    </button>
                </div>
            </div>

            {isAdding && (
                <form onSubmit={handleCreate} className="mb-4 flex gap-2 animate-fade-in">
                    <input
                        type="text"
                        value={newHabitTitle}
                        onChange={(e) => setNewHabitTitle(e.target.value)}
                        placeholder="habit name"
                        className="flex-1 bg-secondary/50 border border-border/50 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50"
                        autoFocus
                    />
                    <button
                        type="submit"
                        className="bg-primary text-primary-foreground px-3 py-1.5 rounded-md text-sm hover:bg-primary/90 transition-colors"
                    >
                        Save
                    </button>
                </form>
            )}

            <div className="space-y-0">
                {isLoading ? (
                    <>
                        <ListItemSkeleton />
                        <ListItemSkeleton />
                        <ListItemSkeleton />
                    </>
                ) : displayHabits.length === 0 && !isAdding ? (
                    <EmptyState
                        icon="✨"
                        title="No habits yet"
                        description="Start building your streak today!"
                        action={{
                            label: 'Add First Habit',
                            onClick: () => setIsAdding(true)
                        }}
                    />
                ) : (
                    <>
                        {displayHabits.map((habit) => (
                            <div
                                key={habit.id}
                                className="group flex items-center justify-between py-2.5 border-b border-border/30 last:border-0"
                            >
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={() => handleToggle(habit.id, !habit.completed)}
                                        className={`w-4 h-4 rounded-sm border flex items-center justify-center transition-colors flex-shrink-0
                                            ${habit.completed
                                                ? 'bg-primary border-primary text-primary-foreground'
                                                : 'border-muted-foreground/30 hover:border-primary/50'
                                            }`}
                                    >
                                        {habit.completed && (
                                            <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                                                <path d="M1.5 4L3.5 6L6.5 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                                            </svg>
                                        )}
                                    </button>
                                    <span className={`text-sm ${habit.completed ? 'line-through text-muted-foreground/60' : 'text-foreground'}`}>
                                        {habit.title}
                                    </span>
                                </div>

                                <div className="flex items-center gap-3">
                                    {habit.currentStreak > 0 && (
                                        <span className="text-xs text-amber-500 tabular-mono fire-glow">
                                            {habit.currentStreak}
                                        </span>
                                    )}

                                    <button
                                        onClick={() => handleDelete(habit.id)}
                                        className="text-muted-foreground/20 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-colors p-1"
                                        title="Delete Habit"
                                    >
                                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                                            <path d="M2 4H12M5 4V3C5 2.4 5.4 2 6 2H8C8.6 2 9 2.4 9 3V4M11 4V11C11 11.6 10.6 12 10 12H4C3.4 12 3 11.6 3 11V4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </>
                )}
            </div>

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
