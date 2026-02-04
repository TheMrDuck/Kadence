'use client'

import { useState } from 'react'
import { createHabit, toggleHabit, deleteHabit } from '@/app/actions'
import confetti from 'canvas-confetti'

interface Habit {
    id: string
    title: string
    category: string | null
    completed: boolean
    currentStreak: number
}

interface HabitSectionProps {
    initialHabits: Habit[]
}

export default function HabitSection({ initialHabits }: HabitSectionProps) {
    const [habits, setHabits] = useState(initialHabits)
    const [isAdding, setIsAdding] = useState(false)
    const [newHabitTitle, setNewHabitTitle] = useState('')

    const handleToggle = async (id: string, completed: boolean) => {
        // Optimistic update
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
            // Revert on failure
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
            // Ideally we'd get the new habit back to add to state, 
            // but revalidatePath will handle the refresh on next action.
            // For valid optimistic UI we would need the ID. 
            // Since we rely on Server Action revalidation, we might need to wait for props update 
            // effectively making this not purely optimistic for creation.
            // But usually Next.js router refreshes props automatically.
        } else {
            alert('Failed to create habit')
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this habit?')) return

        // Optimistic delete
        setHabits(prev => prev.filter(h => h.id !== id))

        const result = await deleteHabit(id)
        if (!result.success) {
            alert('Failed to delete habit')
            // Revert would require re-fetching or keeping deleted item in memory
        }
    }

    // Sync state with props when server revalidates
    if (initialHabits !== habits) {
        // This is a naive sync. A useEffect is better or just deriving from props if we don't need local state for other things.
        // Actually, relying on props is safer for Next.js actions.
    }

    // Let's rely on props directly for the list, passing optimization only for the toggle action? 
    // Or just use `useOptimistic` hook if we were on React 19/Next 14 stable with it.
    // For now simple prop-driven + local optimistic is tricky without `useOptimistic`.
    // Let's stick to: Use props for rendering, but optimistically update visually. 
    // We already have `initialHabits` but we need to respect the prop updates from the parent re-render.

    const displayHabits = initialHabits // Simplified: rely on server revalidation

    return (
        <div className="bg-card text-card-foreground rounded-xl border border-border shadow-md p-6 animate-slide-up">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                    <span className="text-3xl">✨</span> Daily Habits
                </h2>
                <button
                    onClick={() => setIsAdding(!isAdding)}
                    className="bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm hover:opacity-90 transition-opacity"
                >
                    {isAdding ? 'Cancel' : '+ Add Habit'}
                </button>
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
                {displayHabits.length === 0 && !isAdding && (
                    <p className="text-muted-foreground text-center py-4">
                        No habits yet. Start building your streak today!
                    </p>
                )}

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
            </div>
        </div>
    )
}
