'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import Portal from './Portal'

interface QuickAddModalProps {
    isOpen: boolean
    onClose: () => void
    initialType?: 'todo' | 'goal' | 'timer'
}

export default function QuickAddModal({ isOpen, onClose, initialType = 'todo' }: QuickAddModalProps) {
    const [activeTab, setActiveTab] = useState<'todo' | 'goal' | 'timer'>(initialType)
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        setActiveTab(initialType)
    }, [initialType])

    useEffect(() => {
        if (isOpen) {
            // Handle escape key
            const handleEscape = (e: KeyboardEvent) => {
                if (e.key === 'Escape') onClose()
            }
            document.addEventListener('keydown', handleEscape)
            return () => document.removeEventListener('keydown', handleEscape)
        }
    }, [isOpen, onClose])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!title.trim()) return

        setLoading(true)
        try {
            if (activeTab === 'todo') {
                const response = await fetch('/api/todos', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ title, description }),
                })
                const data = await response.json()
                if (data.success) {
                    toast.success('Todo added!')
                }
            } else if (activeTab === 'goal') {
                const response = await fetch('/api/goals', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        name: title, 
                        description,
                        type: 'SATELLITE',
                    }),
                })
                const data = await response.json()
                if (data.success) {
                    toast.success('Goal created!')
                }
            } else if (activeTab === 'timer') {
                // Open timer with the title as tag
                localStorage.setItem('quickAddTimerTitle', title)
                toast.success('Timer ready! Go to Focus page.')
            }

            setTitle('')
            setDescription('')
            onClose()
        } catch (error) {
            console.error('Error adding item:', error)
            toast.error('Failed to add item')
        } finally {
            setLoading(false)
        }
    }

    if (!isOpen) return null

    return (
        <Portal>
            <div
                className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                onClick={onClose}
            >
                <div
                    className="bg-card border border-border rounded-2xl p-6 max-w-md w-full shadow-xl animate-scale-in"
                    onClick={e => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-lg">Quick Add</h3>
                        <button
                            onClick={onClose}
                            className="text-muted-foreground hover:text-foreground"
                        >
                            ✕
                        </button>
                    </div>

                    {/* Tabs */}
                    <div className="flex gap-2 mb-4">
                        <button
                            onClick={() => setActiveTab('todo')}
                            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                                activeTab === 'todo'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-secondary text-muted-foreground'
                            }`}
                        >
                            📝 Todo
                        </button>
                        <button
                            onClick={() => setActiveTab('goal')}
                            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                                activeTab === 'goal'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-secondary text-muted-foreground'
                            }`}
                        >
                            🎯 Goal
                        </button>
                        <button
                            onClick={() => setActiveTab('timer')}
                            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                                activeTab === 'timer'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-secondary text-muted-foreground'
                            }`}
                        >
                            ⏱️ Timer
                        </button>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium mb-1">
                                {activeTab === 'todo' ? 'Task' : activeTab === 'goal' ? 'Goal Name' : 'Session Tag'}
                            </label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder={activeTab === 'timer' ? 'What are you focusing on?' : 'Enter title...'}
                                className="w-full px-4 py-2 bg-secondary border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                autoFocus
                            />
                        </div>

                        {activeTab !== 'timer' && (
                            <div>
                                <label className="block text-sm font-medium mb-1">
                                    Description (optional)
                                </label>
                                <textarea
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Add details..."
                                    className="w-full px-4 py-2 bg-secondary border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                                    rows={2}
                                />
                            </div>
                        )}

                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 py-2 px-4 border border-border rounded-lg text-sm font-medium hover:bg-secondary transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={loading || !title.trim()}
                                className="flex-1 py-2 px-4 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
                            >
                                {loading ? 'Adding...' : 'Add'}
                            </button>
                        </div>
                    </form>

                    {/* Keyboard shortcut hint */}
                    <p className="text-xs text-muted-foreground mt-3 text-center">
                        Press <kbd className="px-1.5 py-0.5 bg-secondary rounded text-[10px]">Esc</kbd> to close
                    </p>
                </div>
            </div>
        </Portal>
    )
}
