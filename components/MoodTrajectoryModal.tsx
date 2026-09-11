'use client'

import { useState, useEffect, useRef } from 'react'
import Portal from './Portal'
import { X, Frown, Meh, Smile, SmilePlus, Inbox, RefreshCw } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

const MOODS = [
    { value: 1, emoji: '😫', label: 'Terrible', icon: Frown },
    { value: 2, emoji: '😔', label: 'Bad', icon: Frown },
    { value: 3, emoji: '😐', label: 'Okay', icon: Meh },
    { value: 4, emoji: '😊', label: 'Good', icon: Smile },
    { value: 5, emoji: '🤩', label: 'Great', icon: SmilePlus },
]

interface MoodEntry {
    id: string
    mood: number
    note?: string | null
    timeOfDay?: string | null
    createdAt: string
}

interface MoodTrajectoryModalProps {
    date: string // "YYYY-MM-DD"
    onClose: () => void
}

function formatTime(dateStr: string): string {
    const d = new Date(dateStr)
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

function getTimeOfDayLabel(timeOfDay?: string | null): string {
    switch (timeOfDay) {
        case 'MORNING': return 'Morning'
        case 'AFTERNOON': return 'Afternoon'
        case 'EVENING': return 'Evening'
        case 'NIGHT': return 'Night'
        default: return ''
    }
}

export default function MoodTrajectoryModal({ date, onClose }: MoodTrajectoryModalProps) {
    const [entries, setEntries] = useState<MoodEntry[]>([])
    const [loading, setLoading] = useState(true)
    const modalRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const modal = modalRef.current
        if (!modal) return

        const focusable = modal.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
        focusable?.focus()

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose()
                return
            }
            if (e.key === 'Tab') {
                const focusables = modal.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
                const first = focusables[0]
                const last = focusables[focusables.length - 1]
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault()
                    last.focus()
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault()
                    first.focus()
                }
            }
        }

        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [onClose])

    useEffect(() => {
        const fetchTrajectory = async () => {
            try {
                const response = await fetch(`/api/moods?days=30`)
                const data = await response.json()
                if (data.success && data.data.trajectory) {
                    const dayEntries = data.data.trajectory[date] || []
                    setEntries(dayEntries)
                }
            } catch {
                // Ignore
            } finally {
                setLoading(false)
            }
        }
        fetchTrajectory()
    }, [date])

    const formatDate = (dateStr: string) => {
        const d = new Date(dateStr + 'T12:00:00')
        return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })
    }

    // Build the mood journey line
    const moodMin = entries.length > 0 ? Math.min(...entries.map(e => e.mood)) : 3
    const moodMax = entries.length > 0 ? Math.max(...entries.map(e => e.mood)) : 3

    return (
        <Portal>
            <div
                className="fixed inset-0 bg-scrim/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
                onClick={onClose}
                role="dialog"
                aria-modal="true"
                aria-label={`Mood trajectory for ${formatDate(date)}`}
            >
                <div
                    ref={modalRef}
                    className="bg-card border border-border rounded-2xl p-5 shadow-modal max-w-sm w-full animate-scale-in max-h-[80vh] overflow-y-auto"
                    onClick={e => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="font-bold text-foreground">{formatDate(date)}</h3>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                {entries.length === 0 ? 'No mood logged' : `${entries.length} mood entry${entries.length !== 1 ? 's' : ''}`}
                            </p>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground"
                            aria-label="Close"
                        >
                            <X size={16} />
                        </button>
                    </div>

                    {loading ? (
                        <div className="text-center py-8 text-muted-foreground text-sm">Loading...</div>
                    ) : entries.length === 0 ? (
                        <div className="text-center py-8">
                            <Inbox size={48} className="mx-auto mb-2 text-muted-foreground/50" />
                            <p className="text-sm text-muted-foreground mt-2">No mood entries for this day</p>
                        </div>
                    ) : (
                        <div className="space-y-1">
                            {/* Mood journey visualization */}
                            {entries.length >= 2 && (
                                <div className="mb-4 p-3 bg-muted/30 rounded-xl">
                                    <p className="text-[10px] md:text-sm text-muted-foreground uppercase tracking-wider mb-2 font-medium">Mood Journey</p>
                                    <div className="flex items-center gap-1">
                                        {entries.map((entry, i) => (
                                            <div key={entry.id} className="flex items-center">
                                                <span className="text-lg" title={`${MOODS[entry.mood - 1].label} at ${formatTime(entry.createdAt)}`}>
                                                    {(() => { const Icon = MOODS[entry.mood - 1].icon; return <Icon size={20} />; })()}
                                                </span>
                                                {i < entries.length - 1 && (
                                                    <span className="text-muted-foreground/40 text-xs mx-0.5">→</span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                    <p className="text-[10px] md:text-sm text-muted-foreground mt-2">
                                        {moodMax - moodMin >= 2
                                            ? <span className="inline-flex items-center gap-1"><RefreshCw size={10} /> Volatile day — mood shifted significantly</span>
                                            : moodMax - moodMin === 1
                                                ? '↔️ Mild fluctuation'
                                                : '→ Consistent mood'}
                                    </p>
                                </div>
                            )}

                            {/* Individual entries */}
                            {entries.map((entry, i) => (
                                <div
                                    key={entry.id}
                                    className={`flex items-center gap-3 p-2.5 rounded-xl transition-colors ${
                                        i === 0 ? 'bg-primary/5 border border-primary/10' : 'hover:bg-muted/30'
                                    }`}
                                >
                                    <span className="text-2xl shrink-0">{(() => { const Icon = MOODS[entry.mood - 1].icon; return <Icon size={28} />; })()}</span>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-medium">{MOODS[entry.mood - 1].label}</span>
                                            {entry.timeOfDay && (
                                                <span className="text-[10px] md:text-sm text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">
                                                    {getTimeOfDayLabel(entry.timeOfDay)}
                                                </span>
                                            )}
                                        </div>
                                        {entry.note && (
                                            <p className="text-xs text-muted-foreground mt-0.5 truncate">{entry.note}</p>
                                        )}
                                    </div>
                                    <span className="text-[10px] md:text-sm text-muted-foreground shrink-0 tabular-mono">
                                        {formatTime(entry.createdAt)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </Portal>
    )
}
