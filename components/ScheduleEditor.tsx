'use client'

import { useState } from 'react'
import { ScheduleItem } from '@/types'
import { upsertScheduleItem, deleteScheduleItem } from '@/app/actions/schedule'

interface ScheduleEditorProps {
    items: ScheduleItem[]
    onClose: () => void
}

export default function ScheduleEditor({ items, onClose }: ScheduleEditorProps) {
    const [editingItem, setEditingItem] = useState<Partial<ScheduleItem> | null>(null)
    const [loading, setLoading] = useState(false)

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!editingItem) return

        setLoading(true)
        const result = await upsertScheduleItem({
            id: editingItem.id,
            title: editingItem.title!,
            dayOfWeek: editingItem.dayOfWeek || 'Sunday',
            startTime: editingItem.startTime!,
            endTime: editingItem.endTime!,
            type: editingItem.type || 'lecture'
        })
        setLoading(false)
        if (result.success) {
            setEditingItem(null)
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this?')) return
        setLoading(true)
        await deleteScheduleItem(id)
        setLoading(false)
    }

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in p-4">
            <div className="bg-card w-full max-w-2xl rounded-2xl shadow-2xl border border-border flex flex-col max-h-[90vh]">
                <div className="p-6 border-b border-border flex justify-between items-center">
                    <h2 className="text-2xl font-bold text-foreground">Manage Schedule</h2>
                    <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
                </div>

                <div className="p-6 overflow-y-auto flex-1">
                    {/* Form for Adding/Editing */}
                    <div className="bg-secondary/50 p-4 rounded-xl mb-8 border border-border">
                        <h3 className="font-semibold text-foreground mb-4">
                            {editingItem?.id ? 'Edit Class' : 'Add New Class'}
                        </h3>
                        <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <input
                                className="bg-input border border-input rounded-lg px-4 py-2 text-foreground"
                                placeholder="Title (e.g., AI Lecture)"
                                value={editingItem?.title || ''}
                                onChange={e => setEditingItem({ ...editingItem, title: e.target.value })}
                                required
                            />
                            <select
                                className="bg-input border border-input rounded-lg px-4 py-2 text-foreground"
                                value={editingItem?.dayOfWeek || 'Sunday'}
                                onChange={e => setEditingItem({ ...editingItem, dayOfWeek: e.target.value })}
                            >
                                {['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(day => (
                                    <option key={day} value={day}>{day}</option>
                                ))}
                            </select>
                            <input
                                type="time"
                                className="bg-input border border-input rounded-lg px-4 py-2 text-foreground"
                                value={editingItem?.startTime || ''}
                                onChange={e => setEditingItem({ ...editingItem, startTime: e.target.value })}
                                required
                            />
                            <input
                                type="time"
                                className="bg-input border border-input rounded-lg px-4 py-2 text-foreground"
                                value={editingItem?.endTime || ''}
                                onChange={e => setEditingItem({ ...editingItem, endTime: e.target.value })}
                                required
                            />
                            <select
                                className="bg-input border border-input rounded-lg px-4 py-2 text-foreground"
                                value={editingItem?.type || 'lecture'}
                                onChange={e => setEditingItem({ ...editingItem, type: e.target.value })}
                            >
                                <option value="lecture">📚 Lecture</option>
                                <option value="transportation">🚗 Transportation</option>
                                <option value="lab">💻 Lab</option>
                            </select>
                            <div className="md:col-span-2 flex justify-end gap-2">
                                {editingItem?.id && (
                                    <button
                                        type="button"
                                        onClick={() => setEditingItem(null)}
                                        className="px-4 py-2 text-muted-foreground hover:text-foreground"
                                    >
                                        Cancel
                                    </button>
                                )}
                                <button
                                    type="submit"
                                    className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:brightness-110 disabled:opacity-50"
                                    disabled={loading}
                                >
                                    {loading ? 'Saving...' : (editingItem?.id ? 'Update' : 'Add Class')}
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* List of Existing Items */}
                    <div className="space-y-2">
                        {items.map(item => (
                            <div key={item.id} className="flex items-center justify-between p-3 bg-card border border-border rounded-lg group">
                                <div>
                                    <div className="font-semibold text-foreground">{item.title}</div>
                                    <div className="text-xs text-muted-foreground">
                                        {item.dayOfWeek} • {item.startTime} - {item.endTime}
                                    </div>
                                </div>
                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={() => setEditingItem(item)}
                                        className="p-2 text-blue-400 hover:bg-blue-400/10 rounded"
                                    >
                                        ✎
                                    </button>
                                    <button
                                        onClick={() => handleDelete(item.id)}
                                        className="p-2 text-red-400 hover:bg-red-400/10 rounded"
                                    >
                                        🗑
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}
