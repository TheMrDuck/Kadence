'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'

interface MoodSelectorProps {
    onMoodSelected?: (mood: number) => void
    initialMood?: number | null
    compact?: boolean
}

const MOODS = [
    { value: 1, emoji: '😫', label: 'Terrible', color: 'bg-red-500/20 hover:bg-red-500/40' },
    { value: 2, emoji: '😔', label: 'Bad', color: 'bg-orange-500/20 hover:bg-orange-500/40' },
    { value: 3, emoji: '😐', label: 'Okay', color: 'bg-yellow-500/20 hover:bg-yellow-500/40' },
    { value: 4, emoji: '😊', label: 'Good', color: 'bg-lime-500/20 hover:bg-lime-500/40' },
    { value: 5, emoji: '🤩', label: 'Great', color: 'bg-green-500/20 hover:bg-green-500/40' },
]

export default function MoodSelector({ onMoodSelected, initialMood, compact = false }: MoodSelectorProps) {
    const [selectedMood, setSelectedMood] = useState<number | null>(initialMood || null)
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Listen for keyboard shortcuts
    useEffect(() => {
        const handleMoodKeyboardSelect = (e: CustomEvent<{ mood: number }>) => {
            if (!selectedMood && !isSubmitting) {
                handleMoodSelect(e.detail.mood)
            }
        }
        window.addEventListener('moodKeyboardSelect', handleMoodKeyboardSelect as EventListener)
        return () => window.removeEventListener('moodKeyboardSelect', handleMoodKeyboardSelect as EventListener)
    }, [selectedMood, isSubmitting])

    const handleMoodSelect = async (mood: number) => {
        if (isSubmitting) return
        
        setSelectedMood(mood)
        setIsSubmitting(true)
        onMoodSelected?.(mood)

        try {
            const response = await fetch('/api/moods', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mood,
                    date: new Date().toISOString(),
                }),
            })

            if (!response.ok) {
                throw new Error('Failed to save mood')
            }

            toast.success(`Mood saved: ${MOODS[mood - 1].emoji} ${MOODS[mood - 1].label}`, {
                action: {
                    label: 'Undo',
                    onClick: async () => {
                        setSelectedMood(null)
                        onMoodSelected?.(0)
                        try {
                            await fetch('/api/moods', {
                                method: 'DELETE',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ date: new Date().toISOString() }),
                            })
                        } catch (error) {
                            console.error('Error undoing mood:', error)
                        }
                    },
                },
            })
        } catch (error) {
            console.error('Error saving mood:', error)
            toast.error('Failed to save mood')
            setSelectedMood(null)
        } finally {
            setIsSubmitting(false)
        }
    }

    if (compact) {
        return (
            <div className="flex gap-1">
                {MOODS.map((mood) => (
                    <button
                        key={mood.value}
                        onClick={() => handleMoodSelect(mood.value)}
                        disabled={isSubmitting}
                        className={`text-2xl p-2 rounded-lg transition-all ${mood.color}
                            ${selectedMood === mood.value ? 'ring-2 ring-primary scale-110' : ''}
                            disabled:opacity-50`}
                        title={mood.label}
                        aria-label={`Mood: ${mood.label}`}
                    >
                        {mood.emoji}
                    </button>
                ))}
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-3 w-full">
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2 md:gap-2.5 w-full">
                {MOODS.map((mood) => (
                    <button
                        key={mood.value}
                        onClick={() => handleMoodSelect(mood.value)}
                        disabled={isSubmitting}
                        className={`flex flex-col items-center p-1.5 sm:p-2.5 md:p-3 journal-card-sketch-xs transition-all ${mood.color}
                            ${selectedMood === mood.value ? 'ring-2 ring-primary scale-105' : ''}
                            disabled:opacity-50 disabled:cursor-not-allowed`}
                        aria-label={`Mood: ${mood.label}`}
                    >
                        <span className="text-xl sm:text-2xl md:text-3xl">{mood.emoji}</span>
                        <span className="text-[10px] sm:text-xs text-muted-foreground mt-1 truncate w-full text-center">{mood.label}</span>
                    </button>
                ))}
            </div>
            {selectedMood && (
                <p className="text-center text-sm text-muted-foreground">
                    Feeling {MOODS[selectedMood - 1].label.toLowerCase()} today
                </p>
            )}
        </div>
    )
}

export { MOODS }
