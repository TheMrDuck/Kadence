'use client'

import { useState, useEffect, useRef } from 'react'
import { ScheduleItem } from '@/types'
import { toast } from 'sonner'
import { X, Pencil, Trash2 } from 'lucide-react'
import { DrawablyButton, DrawablyInput, DrawablySelect } from 'drawably/react'

interface ScheduleEditorProps {
    items: ScheduleItem[]
    onClose: () => void
    onItemsChange?: (items: ScheduleItem[]) => void
}

const ALL_DAYS = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const DAY_FULL: Record<string, string> = {
    'Sat': 'Saturday',
    'Sun': 'Sunday',
    'Mon': 'Monday',
    'Tue': 'Tuesday',
    'Wed': 'Wednesday',
    'Thu': 'Thursday',
    'Fri': 'Friday',
}

// Hours and minutes arrays for locale-safe time picker
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const MINUTES = ['00', '15', '30', '45']

/** Locale-safe time selector using two <select> elements instead of native <input type="time"> */
function TimeSelect({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
    const [h, m] = value ? value.split(':') : ['08', '00']
    return (
        <div>
            <label className="text-xs text-muted-foreground mb-1 block">{label}</label>
            <div className="flex gap-1 items-center">
                <select
                    value={h || '08'}
                    onChange={e => onChange(`${e.target.value}:${m || '00'}`)}
                    className="flex-1 journal-select"
                    aria-label={`${label} hour`}
                >
                    {HOURS.map(hr => <option key={hr} value={hr}>{hr}</option>)}
                </select>
                <span className="text-muted-foreground font-bold text-lg">:</span>
                <select
                    value={m || '00'}
                    onChange={e => onChange(`${h || '08'}:${e.target.value}`)}
                    className="flex-1 journal-select"
                    aria-label={`${label} minute`}
                >
                    {MINUTES.map(mn => <option key={mn} value={mn}>{mn}</option>)}
                </select>
            </div>
        </div>
    )
}

export default function ScheduleEditor({ items, onClose, onItemsChange }: ScheduleEditorProps) {
    const [localItems, setLocalItems] = useState<ScheduleItem[]>(items)
    const [loaded, setLoaded] = useState(false)
    const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)
    const modalRef = useRef<HTMLDivElement>(null)

    // Fetch fresh data on mount so we never show stale props
    useEffect(() => {
        let cancelled = false
        fetch('/api/schedule')
            .then(r => r.json())
            .then(data => {
                if (!cancelled && data.success && data.data) {
                    setLocalItems(data.data)
                    onItemsChange?.(data.data)
                }
            })
            .catch(() => {})
            .finally(() => { if (!cancelled) setLoaded(true) })
        return () => { cancelled = true }
    }, [onItemsChange])

    useEffect(() => {
        const modal = modalRef.current
        if (!modal) return
        const focusable = modal.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
        focusable?.focus()
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') { onClose(); return }
            if (e.key === 'Tab') {
                const focusables = modal.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
                const first = focusables[0], last = focusables[focusables.length - 1]
                if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
                else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
            }
        }
        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [onClose])
    const [editingItem, setEditingItem] = useState<Partial<ScheduleItem> | null>(null)
    const [selectedDays, setSelectedDays] = useState<string[]>([])
    const [loading, setLoading] = useState(false)

    const toggleDay = (dayShort: string) => {
        const fullDay = DAY_FULL[dayShort]
        setSelectedDays(prev =>
            prev.includes(fullDay)
                ? prev.filter(d => d !== fullDay)
                : [...prev, fullDay]
        )
    }

    const refreshFromAPI = async () => {
        try {
            const response = await fetch('/api/schedule')
            const data = await response.json()
            if (data.success && data.data) {
                setLocalItems(data.data)
                onItemsChange?.(data.data)
            }
        } catch {}
    }

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!editingItem) return

        setLoading(true)

        if (editingItem.id) {
            // Editing existing: update single item
            try {
                const response = await fetch('/api/schedule', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        id: editingItem.id,
                        title: editingItem.title,
                        dayOfWeek: editingItem.dayOfWeek || 'Sunday',
                        startTime: editingItem.startTime,
                        endTime: editingItem.endTime,
                        type: editingItem.type || 'routine'
                    }),
                })
                const data = await response.json()
                if (data.success) {
                    toast.success('Commitment updated')
                    setEditingItem(null)
                    setSelectedDays([])
                    await refreshFromAPI()
                } else {
                    toast.error(data.error || 'Failed to update')
                }
            } catch (error) {
                console.error('Error:', error)
                toast.error('Failed to update')
            }
        } else {
            // Creating new: one item per selected day
            const daysToCreate = selectedDays.length > 0 ? selectedDays : ['Sunday']

            let successCount = 0
            for (const day of daysToCreate) {
                try {
                    const response = await fetch('/api/schedule', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            title: editingItem.title,
                            dayOfWeek: day,
                            startTime: editingItem.startTime,
                            endTime: editingItem.endTime,
                            type: editingItem.type || 'routine'
                        }),
                    })
                    const data = await response.json()
                    if (data.success) {
                        successCount++
                    }
                } catch (error) {
                    console.error('Error:', error)
                }
            }

            if (successCount > 0) {
                toast.success(`Added to ${successCount} day${successCount > 1 ? 's' : ''}`)
                setEditingItem(null)
                setSelectedDays([])
                await refreshFromAPI()
            }
        }

        setLoading(false)
    }

    const handleDelete = async (id: string) => {
        setPendingDeleteId(null)
        setLoading(true)
        try {
            const response = await fetch(`/api/schedule?scheduleId=${id}`, {
                method: 'DELETE',
            })
            const data = await response.json()
            if (data.success) {
                toast.info('Commitment deleted')
                await refreshFromAPI()
            }
        } catch (error) {
            console.error('Error:', error)
            toast.error('Failed to delete')
        }
        setLoading(false)
    }

    const handleEdit = (item: ScheduleItem) => {
        setEditingItem(item)
        setSelectedDays([item.dayOfWeek])
    }

    const handleStartNew = () => {
        setEditingItem({})
        setSelectedDays([])
    }

    // Group items by title + time for display
    const groupedItems = localItems.reduce((acc, item) => {
        const key = `${item.title}|${item.startTime}|${item.endTime}`
        if (!acc[key]) {
            acc[key] = { ...item, days: [item.dayOfWeek] }
        } else {
            acc[key].days.push(item.dayOfWeek)
        }
        return acc
    }, {} as Record<string, ScheduleItem & { days: string[] }>)

    return (
        <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-label="Schedule editor"
            className="fixed inset-0 bg-scrim/50 flex items-center justify-center z-50 animate-fade-in p-4 overflow-y-auto py-6"
        >
            <div className="bg-card w-full max-w-2xl journal-card-sketch journal-paper-shadow relative paper-grain flex flex-col max-h-[85vh] overflow-hidden my-auto">
                <div className="p-5 border-b border-border flex justify-between items-center flex-shrink-0">
                    <h2 className="font-display text-xl text-foreground">Manage Schedule</h2>
                    <DrawablyButton
                        variant="outline"
                        tone="neutral"
                        onClick={onClose}
                        className="p-1.5 cursor-pointer text-muted-foreground hover:text-foreground"
                        aria-label="Close schedule editor"
                    >
                        <X size={16} />
                    </DrawablyButton>
                </div>

                <div className="p-5 overflow-y-auto flex-1 min-h-0 scrollbar-ink">
                    {/* Form for Adding/Editing */}
                    <div className="bg-secondary/20 p-5 journal-card-sketch mb-8 border border-border paper-grain relative overflow-hidden">
                        <h3 className="font-semibold text-foreground mb-4">
                            {editingItem?.id ? 'Edit Fixed Commitment' : 'Add New Fixed Commitment'}
                        </h3>
                        <form onSubmit={handleSave} className="space-y-4">
                            {/* Title and Type row */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <DrawablyInput
                                    className="w-full text-xs"
                                    placeholder="Title (e.g., Work Shift, Gym, AI Lecture)"
                                    value={editingItem?.title || ''}
                                    onChange={e => setEditingItem({ ...editingItem, title: e.target.value })}
                                    required
                                    aria-label="Commitment title"
                                />
                                <DrawablySelect
                                    className="w-full text-xs"
                                    value={editingItem?.type || 'routine'}
                                    onChange={e => setEditingItem({ ...editingItem, type: e.target.value })}
                                    aria-label="Commitment type"
                                >
                                    <option value="routine">Routine / Habit</option>
                                    <option value="work">Work Shift / Job</option>
                                    <option value="lecture">Lecture / Class</option>
                                    <option value="transportation">Commute / Travel</option>
                                    <option value="lab">Practice / Lab</option>
                                    <option value="other">Other Commitment</option>
                                </DrawablySelect>
                            </div>

                            {/* Day selector circles */}
                            <div>
                                <label className="text-xs text-muted-foreground mb-2 block">
                                    {editingItem?.id ? 'Day' : 'Select recurring days'}
                                </label>
                                <div className="flex gap-2 justify-center">
                                    {ALL_DAYS.map(dayShort => {
                                        const fullDay = DAY_FULL[dayShort]
                                        const isSelected = selectedDays.includes(fullDay)
                                        return (
                                            <button
                                                key={dayShort}
                                                type="button"
                                                onClick={() => toggleDay(dayShort)}
                                                className={`w-11 h-11 rounded-full text-xs font-semibold transition-[colors,transform] duration-200 btn-press
                                                    ${isSelected
                                                        ? 'bg-primary text-primary-foreground shadow-hover shadow-primary/30 scale-110'
                                                        : 'bg-secondary/80 text-muted-foreground hover:bg-secondary hover:text-foreground hover:scale-105'
                                                    }`}
                                            >
                                                {dayShort}
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>

                            {/* Time inputs - locale-safe custom selects */}
                            <div className="grid grid-cols-2 gap-4">
                                <TimeSelect
                                    label="Start time"
                                    value={editingItem?.startTime || '08:00'}
                                    onChange={v => setEditingItem({ ...editingItem, startTime: v })}
                                />
                                <TimeSelect
                                    label="End time"
                                    value={editingItem?.endTime || '10:00'}
                                    onChange={v => setEditingItem({ ...editingItem, endTime: v })}
                                />
                            </div>

                            {/* Actions */}
                            <div className="flex justify-end gap-2 pt-2">
                                {editingItem?.id && (
                                    <DrawablyButton
                                        type="button"
                                        variant="outline"
                                        tone="neutral"
                                        onClick={() => { setEditingItem(null); setSelectedDays([]) }}
                                        className="text-xs px-3 py-1 cursor-pointer"
                                    >
                                        Cancel
                                    </DrawablyButton>
                                )}
                                <DrawablyButton
                                    type="submit"
                                    variant="solid"
                                    className="text-xs px-4 py-2 font-semibold cursor-pointer"
                                    disabled={loading || (!editingItem?.id && selectedDays.length === 0)}
                                >
                                    {loading ? 'Saving...' : (editingItem?.id ? 'Update' : `Add Commitment${selectedDays.length > 1 ? ` (${selectedDays.length} days)` : ''}`)}
                                </DrawablyButton>
                            </div>
                        </form>
                    </div>

                    {/* List of Existing Items */}
                    <div className="space-y-2">
                        {Object.values(groupedItems).map(item => (
                            <div key={item.id} className="flex items-center justify-between p-3 bg-card border journal-card-sketch-sm journal-paper-shadow paper-grain relative group transition-[colors,shadow] duration-200">
                                <div>
                                    <div className="font-semibold text-foreground">{item.title}</div>
                                    <div className="text-xs text-muted-foreground">
                                        {item.days.length > 1
                                            ? item.days.map(d => d.slice(0, 3)).join(', ')
                                            : item.dayOfWeek
                                        } • {item.startTime} - {item.endTime}
                                    </div>
                                </div>
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={() => handleEdit(item)}
                                        className="touch-target-sm text-primary hover:bg-primary/10 rounded btn-press"
                                        aria-label={`Edit ${item.title}`}
                                    >
                                        <Pencil size={14} />
                                    </button>
                                    {pendingDeleteId === item.id ? (
                                        <span className="flex items-center gap-1">
                                            <button onClick={() => handleDelete(item.id)} className="text-xs text-destructive font-medium px-1.5 py-0.5 rounded hover:bg-destructive/10 transition-colors">Yes</button>
                                            <button onClick={() => setPendingDeleteId(null)} className="text-xs text-muted-foreground font-medium px-1.5 py-0.5 rounded hover:bg-muted transition-colors">No</button>
                                        </span>
                                    ) : (
                                        <button
                                            onClick={() => setPendingDeleteId(item.id)}
                                            className="touch-target-sm text-destructive hover:bg-destructive/10 rounded btn-press"
                                            aria-label={`Delete ${item.title}`}
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                    {/* Extra spacer for wobbly notebook bottom corner spacing */}
                    <div className="h-6" />
                </div>
            </div>
        </div>
    )
}
