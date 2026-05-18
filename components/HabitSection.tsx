'use client'

import { useState, useEffect } from 'react'
import { createHabit, toggleHabit, deleteHabit } from '@/app/actions'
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

        const result = await toggleHabit(id, completed)
        if (!result.success) {
            setHabits(prev => prev.map(h =>
                h.id === id ? { ...h, completed: !completed } : h
            ))
            alert('Failed to update habit')
        }
    }

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newHabitTitle.trim()) return

        const result = await createHabit(newHabitTitle)
        if (result.success) {
            setNewHabitTitle('')
            setIsAdding(false)
        } else {
            alert('Failed to create habit')
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this habit?')) return

        setHabits(prev => prev.filter(h => h.id !== id))

        const result = await deleteHabit(id)
        if (!result.success) {
            alert('Failed to delete habit')
        }
    }

    const displayHabits = initialHabits

    return (
        <div className="glass-card rounded-xl p-6 animate-slide-up">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                    <span className="text-3xl">✨</span> Daily Habits
                </h2>
                <div className="flex gap-2">
                    <button
                        onClick={() => setShowTemplates(!showTemplates)}
                        className="bg-secondary text-foreground px-3 py-1 rounded-full text-sm hover:opacity-90 transition-opacity"
                    >
                        📚 Templates
                    </button>
                    <button
                        onClick={() => setIsAdding(!isAdding)}
                        className="bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm hover:opacity-90 transition-opacity"
                    >
                        {isAdding ? 'Cancel' : '+ Add Habit'}
                    </button>
                </div>
            </div>

            {isAdding && (
                <form onSubmit={handleCreate} className="mb-4 flex gap-2 animate-fade-in">
                    <input
                        type="text"
                        value={newHabitTitle}
                        onChange={(e) => setNewHabitTitle(e.target.value)}
                        placeholder="habit name (e.g. Drink Water)"
                        className="flex-1 bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                        autoFocus
                    />
                    <button
                        type="submit"
                        className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
                    >
                        Save
                    </button>
                </form>
            )}

            <div className="space-y-3">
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
                                className={`group flex items-center justify-between p-3 rounded-xl border transition-all duration-300 ${habit.completed
                                    ? 'bg-primary/10 border-primary/20'
                                    : 'bg-secondary/50 border-border hover:border-primary/50'
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={() => handleToggle(habit.id, !habit.completed)}
                                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${habit.completed
                                            ? 'bg-primary border-primary text-primary-foreground'
                                            : 'border-muted-foreground hover:border-primary'
                                            }`}
                                    >
                                        {habit.completed && '✓'}
                                    </button>
                                    <span className={`${habit.completed ? 'line-through text-muted-foreground' : ''}`}>
                                        {habit.title}
                                    </span>
                                </div>

                                <div className="flex items-center gap-4">
                                    <div className="flex items-center gap-1 text-sm text-amber-500 font-medium" title="Current Streak">
                                        <span>🔥</span>
                                        <span>{habit.currentStreak}</span>
                                    </div>

                                    <button
                                        onClick={() => handleDelete(habit.id)}
                                        className="text-muted-foreground hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1"
                                        title="Delete Habit"
                                    >
                                        🗑️
                                    </button>
                                </div>
                            </div>
                        ))}
                    </>
                )}
            </div>

            {/* Habit Templates Library */}
            {showTemplates && (
                <div className="mt-6 pt-6 border-t border-border">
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
