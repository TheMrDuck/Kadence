'use client'

import { DrawablyButton } from 'drawably/react'

import { useState, useEffect, useCallback, memo } from 'react'
import { toast } from 'sonner'
import { Frown, Meh, Smile, SmilePlus } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

interface MoodSelectorProps {
    onMoodSelected?: (mood: number) => void
    initialMood?: number | null
    compact?: boolean
}

const MOODS = [
    { value: 1, label: 'Terrible', color: 'bg-destructive/20 hover:bg-destructive/40', icon: Frown },
    { value: 2, label: 'Bad', color: 'bg-ochre/20 hover:bg-ochre/40', icon: Frown },
    { value: 3, label: 'Okay', color: 'bg-ochre/20 hover:bg-ochre/40', icon: Meh },
    { value: 4, label: 'Good', color: 'bg-verdigris/20 hover:bg-verdigris/40', icon: Smile },
    { value: 5, label: 'Great', color: 'bg-verdigris/20 hover:bg-verdigris/40', icon: SmilePlus },
]

const MoodSelector = memo(function MoodSelector({ onMoodSelected, initialMood, compact = false }: MoodSelectorProps) {
    const [selectedMood, setSelectedMood] = useState<number | null>(initialMood || null)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [todayEntries, setTodayEntries] = useState<number[]>([])

    // Fetch today's mood entries on mount
    useEffect(() => {
        const today = new Date().toISOString().split('T')[0]
        fetch(`/api/moods?days=1`)
            .then(res => res.json())
            .then(data => {
                if (data.success && data.data?.entries) {
                    const todayMoods = data.data.entries
                        .filter((e: any) => new Date(e.date).toISOString().split('T')[0] === today)
                        .map((e: any) => e.mood)
                    setTodayEntries(todayMoods)
                }
            })
            .catch(() => {})
    }, [])

    const handleMoodSelect = useCallback(async (mood: number) => {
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

            setTodayEntries(prev => [...prev, mood])
            toast.success(`Mood saved: ${MOODS[mood - 1].label}`, {
                action: {
                    label: 'Undo',
                    onClick: async () => {
                        setSelectedMood(null)
                        setTodayEntries(prev => prev.filter((_, i) => i !== prev.length - 1))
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
    }, [isSubmitting, onMoodSelected])

    // Listen for keyboard shortcuts
    useEffect(() => {
        const handleMoodKeyboardSelect = (e: CustomEvent<{ mood: number }>) => {
            if (!isSubmitting) {
                handleMoodSelect(e.detail.mood)
            }
        }
        window.addEventListener('moodKeyboardSelect', handleMoodKeyboardSelect as EventListener)
        return () => window.removeEventListener('moodKeyboardSelect', handleMoodKeyboardSelect as EventListener)
    }, [isSubmitting, handleMoodSelect])

    if (compact) {
        return (
            <div className="flex flex-col gap-2">
                {todayEntries.length > 0 && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground/70">
                        {todayEntries.map((mood, i) => (
                            <span key={i} className="flex items-center gap-1">
                                {(() => { const Icon = MOODS[mood - 1].icon; return <Icon size={18} />; })()}
                                <span className="sr-only">{MOODS[mood - 1].label}</span>
                            </span>
                        ))}
                        <span className="text-xs">· today</span>
                    </div>
                )}
                <div className="flex gap-1" role="group" aria-label="Mood selector">
                    {MOODS.map((mood) => (
                        <DrawablyButton
                            key={mood.value}
                            variant={selectedMood === mood.value ? 'solid' : 'outline'}
                            tone="neutral"
                            onClick={() => handleMoodSelect(mood.value)}
                            disabled={isSubmitting}
                            className={`p-1.5 rounded-lg transition-transform cursor-pointer ${mood.color}
                                ${selectedMood === mood.value ? 'scale-110' : ''}
                                disabled:opacity-50`}
                            title={mood.label}
                            aria-label={`Mood: ${mood.label}`}
                            aria-pressed={selectedMood === mood.value}
                        >
                            {(() => { const Icon = mood.icon; return <Icon size={20} />; })()}
                        </DrawablyButton>
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-3 w-full">
            {todayEntries.length > 0 && (
                <div className="flex items-center justify-center gap-3 text-sm text-muted-foreground/70 py-2">
                    {todayEntries.map((mood, i) => (
                        <span key={i} className="flex items-center gap-1.5">
                            {(() => { const Icon = MOODS[mood - 1].icon; return <Icon size={20} />; })()}
                            <span>{MOODS[mood - 1].label}</span>
                        </span>
                    ))}
                </div>
            )}
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2 md:gap-2.5 w-full" role="group" aria-label="Mood selector">
                {MOODS.map((mood) => (
                    <button
                        key={mood.value}
                        onClick={() => handleMoodSelect(mood.value)}
                        disabled={isSubmitting}
                        className={`flex flex-col items-center p-1.5 sm:p-2.5 md:p-3 journal-card-sketch-xs transition-[colors,transform] active:scale-95 ${mood.color}
                            ${selectedMood === mood.value ? 'ring-2 ring-primary scale-105' : ''}
                            disabled:opacity-50 disabled:cursor-not-allowed`}
                        aria-label={`Mood: ${mood.label}`}
                        aria-pressed={selectedMood === mood.value}
                    >
                        {(() => { const Icon = mood.icon; return <Icon size={28} className="sm:w-8 sm:h-8 md:w-9 md:h-9" />; })()}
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
})

export default MoodSelector
export { MOODS }
