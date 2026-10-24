'use client'

import { useState, useEffect, memo } from 'react'
import { Check, Trash2, Sparkles } from 'lucide-react'
import { DrawablyButton, DrawablyInput } from 'drawably/react'
import { fireConfetti } from '@/lib/confetti'
import { toast } from 'sonner'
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

const HabitSection = memo(function HabitSection({ initialHabits, isLoading = false }: HabitSectionProps) {
    const [habits, setHabits] = useState(initialHabits)
    const [isAdding, setIsAdding] = useState(false)
    const [newHabitTitle, setNewHabitTitle] = useState('')
    const [showTemplates, setShowTemplates] = useState(false)
    const [loading, setLoading] = useState(true)
    const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)
    const [pendingBulkComplete, setPendingBulkComplete] = useState(false)

    // Listen for keyboard shortcuts
    useEffect(() => {
        const handleHabitKeyboardAdd = () => {
            setIsAdding(true)
            setTimeout(() => {
                const input = document.querySelector<HTMLInputElement>('input[aria-label="New habit name"]')
                if (input) {
                    input.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                    input.focus()
                }
            }, 60)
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
        const habit = habits.find(h => h.id === id)
        setHabits(prev => prev.map(h =>
            h.id === id ? { ...h, completed } : h
        ))

        if (completed) {
            fireConfetti({
                particleCount: 50,
                spread: 60,
                origin: { y: 0.7 }
            })
            toast.success(`Completed "${habit?.title || 'habit'}"`, {
                action: {
                    label: 'Undo',
                    onClick: async () => {
                        await fetch(`/api/habits`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ id, completed: false }),
                        })
                        setHabits(prev => prev.map(h =>
                            h.id === id ? { ...h, completed: false } : h
                        ))
                    },
                },
                duration: 5000,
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
                toast.error('Failed to update habit')
            }
        } catch (error) {
            console.error('Error toggling habit:', error)
            toast.error('Failed to update habit')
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
                // Optimistic creation feedback: append the canonical row the
                // server returned so the habit renders without a page reload.
                if (result.data) {
                    setHabits(prev =>
                        prev.some(h => h.id === result.data.id) ? prev : [...prev, result.data]
                    )
                }
                setNewHabitTitle('')
                setIsAdding(false)
            } else {
                toast.error('Failed to create habit')
            }
        } catch (error) {
            console.error('Error creating habit:', error)
            toast.error('Failed to create habit')
        }
    }

    const handleBulkComplete = async () => {
        const incompleteHabits = habits.filter(h => !h.completed)
        if (incompleteHabits.length === 0) return

        // Optimistic update
        setHabits(prev => prev.map(h => ({ ...h, completed: true })))

        // Confetti for all completions
        fireConfetti({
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
            toast.error(`${failures.length} of ${incompleteHabits.length} habits failed to complete`)
        }
    }

    const handleDeleteRequest = (id: string) => {
        setPendingDeleteId(id)
    }

    const handleDeleteCancel = () => {
        setPendingDeleteId(null)
    }

    const handleDeleteConfirm = async (id: string) => {
        setPendingDeleteId(null)
        setHabits(prev => prev.filter(h => h.id !== id))

        try {
            const response = await fetch(`/api/habits?id=${id}`, {
                method: 'DELETE',
            })
            const result = await response.json()
            if (!result.success) {
                toast.error('Failed to delete habit')
            }
        } catch (error) {
            toast.error('Failed to delete habit')
            setHabits(prev => {
                const original = initialHabits.find(h => h.id === id)
                if (original) return [...prev, original].sort((a, b) => a.title.localeCompare(b.title))
                return prev
            })
        }
    }

    const displayHabits = habits

    return (
        <div>
            {/* Header row: Add + Templates + Complete All buttons */}
            <div className="flex justify-between items-center mb-3">
                <div className="flex items-center gap-2">
                    <DrawablyButton
                        variant={isAdding ? 'outline' : 'solid'}
                        onClick={() => setIsAdding(!isAdding)}
                        className="text-xs px-2.5 py-1 min-h-8 cursor-pointer"
                    >
                        {isAdding ? 'Cancel' : '+ Add'}
                    </DrawablyButton>
                    <DrawablyButton
                        variant="outline"
                        tone="neutral"
                        onClick={() => setShowTemplates(!showTemplates)}
                        className="text-xs px-2.5 py-1 min-h-8 cursor-pointer"
                    >
                        Templates
                    </DrawablyButton>
                    {habits.some(h => !h.completed) && (
                        pendingBulkComplete ? (
                            <span className="flex items-center gap-1">
                                <DrawablyButton
                                    variant="solid"
                                    onClick={() => { handleBulkComplete(); setPendingBulkComplete(false) }}
                                    className="text-xs text-destructive font-medium px-2 py-1 min-h-8 cursor-pointer"
                                >
                                    Yes, complete {habits.filter(h => !h.completed).length}
                                </DrawablyButton>
                                <DrawablyButton
                                    variant="outline"
                                    tone="neutral"
                                    onClick={() => setPendingBulkComplete(false)}
                                    className="text-xs text-muted-foreground font-medium px-2 py-1 min-h-8 cursor-pointer"
                                >
                                    No
                                </DrawablyButton>
                            </span>
                        ) : (
                            <DrawablyButton
                                variant="outline"
                                tone="neutral"
                                onClick={() => setPendingBulkComplete(true)}
                                className="text-xs px-2.5 py-1 min-h-8 cursor-pointer"
                            >
                                Complete All
                            </DrawablyButton>
                        )
                    )}
                </div>
                {habits.length > 0 && (
                    <span className="text-xs text-muted-foreground tabular-mono">
                        {habits.filter(h => h.completed).length}/{habits.length} done
                    </span>
                )}
            </div>

            {/* Quick add form */}
            {isAdding && (
                <form onSubmit={handleCreate} className="mb-3 flex gap-2 animate-fade-in items-center">
                    <DrawablyInput
                        type="text"
                        value={newHabitTitle}
                        onChange={(e) => setNewHabitTitle(e.target.value)}
                        placeholder="Habit name..."
                        aria-label="New habit name"
                        className="flex-1 text-xs"
                        autoFocus
                    />
                    <DrawablyButton
                        type="submit"
                        variant="solid"
                        className="px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                        Save
                    </DrawablyButton>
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
                    icon={<Sparkles size={32} />}
                    title="No habits logged yet"
                    description="Begin a quiet daily ritual using the + Add or Templates above"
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
                            {/* Check button — living sketch circle */}
                            <button
                                onClick={() => handleToggle(habit.id, !habit.completed)}
                                className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center transition-transform hover:scale-105 active:scale-95 focus:outline-none"
                                aria-label={habit.completed ? 'Mark incomplete' : 'Mark complete'}
                            >
                                {habit.completed ? (
                                    <svg className="w-5 h-5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                        <circle cx="12" cy="12" r="9" fill="hsl(var(--primary) / 0.18)" stroke="hsl(var(--primary))" strokeWidth="1.8" />
                                        <path d="M7.5 12.5 L10.5 15.5 L16.5 8.5" stroke="hsl(var(--primary))" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                ) : (
                                    <svg className="w-5 h-5 text-muted-foreground/35 hover:text-primary/70 transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                        <circle cx="12" cy="12" r="8.5" strokeWidth="1.6" strokeDasharray="50" strokeDashoffset="2" strokeLinecap="round" />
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

                            {/* Delete — inline confirmation */}
                            {pendingDeleteId === habit.id ? (
                                <span className="flex items-center gap-1 flex-shrink-0">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleDeleteConfirm(habit.id) }}
                                        className="text-xs text-destructive font-medium px-2 py-1.5 min-h-[44px] rounded hover:bg-destructive/10 transition-colors"
                                    >
                                        Yes
                                    </button>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleDeleteCancel() }}
                                        className="text-xs text-muted-foreground font-medium px-2 py-1.5 min-h-[44px] rounded hover:bg-muted transition-colors"
                                    >
                                        No
                                    </button>
                                </span>
                            ) : (
                                <button
                                    onClick={(e) => { e.stopPropagation(); handleDeleteRequest(habit.id) }}
                                    className="flex-shrink-0 text-muted-foreground/30 hover:text-destructive transition-colors opacity-100 md:opacity-0 md:group-hover:opacity-100 min-w-11 min-h-11 flex items-center justify-center"
                                    aria-label={`Delete ${habit.title}`}
                                >
                                    <Trash2 size={14} />
                                </button>
                            )}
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
})

export default HabitSection

