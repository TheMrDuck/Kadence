'use client'

import { useState, useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { useXP } from '@/hooks/useXP'
import { useHaptics } from '@/hooks/useHaptics'

interface QuickAddProps {
    onAddGoal?: (name: string, type: string) => void
    onAddTodo?: (text: string) => void
    onStartTimer?: () => void
}

export default function QuickAddFloatingBar({ onAddGoal, onAddTodo, onStartTimer }: QuickAddProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [showGoalForm, setShowGoalForm] = useState(false)
    const [showTodoForm, setShowTodoForm] = useState(false)
    const [goalName, setGoalName] = useState('')
    const [goalType, setGoalType] = useState('HABIT')
    const [todoText, setTodoText] = useState('')
    const menuRef = useRef<HTMLDivElement>(null)
    const { XP_REWARDS } = useXP()
    const { hapticMedium, hapticSelection } = useHaptics()

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false)
            }
        }

        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const handleAddGoal = async () => {
        if (!goalName.trim()) {
            toast.error('Please enter a goal name')
            return
        }

        try {
            const response = await fetch('/api/goals', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: goalName.trim(),
                    type: goalType,
                }),
            })

            const data = await response.json()

            if (data.success) {
                toast.success(`Goal "${goalName}" created! +${XP_REWARDS.COMPLETE_TASK} XP`)
                setGoalName('')
                setShowGoalForm(false)
                setIsOpen(false)
                onAddGoal?.(goalName, goalType)
            } else {
                throw new Error(data.error)
            }
        } catch (error) {
            console.error('Failed to add goal:', error)
            toast.error('Failed to create goal')
        }
    }

    const handleAddTodo = async () => {
        if (!todoText.trim()) {
            toast.error('Please enter a todo')
            return
        }

        try {
            const response = await fetch('/api/todos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: todoText.trim(),
                    completed: false,
                }),
            })

            const data = await response.json()

            if (data.success) {
                toast.success(`Todo added! +${XP_REWARDS.COMPLETE_TASK} XP`)
                setTodoText('')
                setShowTodoForm(false)
                setIsOpen(false)
                onAddTodo?.(todoText)
            } else {
                throw new Error(data.error)
            }
        } catch (error) {
            console.error('Failed to add todo:', error)
            toast.error('Failed to add todo')
        }
    }

    const handleStartTimer = () => {
        setIsOpen(false)
        onStartTimer?.()
        toast.info('Select a goal to start focus timer')
    }

    const goalTypes = [
        { value: 'HABIT', label: '🏠 Habit', color: 'bg-emerald-500' },
        { value: 'COURSE', label: '📚 Course', color: 'bg-blue-500' },
        { value: 'EXAM', label: '📝 Exam', color: 'bg-red-500' },
        { value: 'LANGUAGE', label: '🗣️ Language', color: 'bg-purple-500' },
        { value: 'PROJECT', label: '💼 Project', color: 'bg-amber-500' },
    ]

    return (
        <>
            <div ref={menuRef} className="fixed bottom-24 right-4 z-50 md:bottom-6 md:right-6">
                {isOpen && (
                    <div className="absolute bottom-16 right-0 w-64 bg-card border border-border rounded-xl shadow-xl p-2 space-y-1 animate-in slide-in-from-bottom-2 fade-in duration-200">
                        <button
                            onClick={() => {
                                setShowGoalForm(!showGoalForm)
                                setShowTodoForm(false)
                            }}
                            className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-secondary transition-colors text-left"
                        >
                            <span className="text-xl">🎯</span>
                            <div>
                                <p className="font-medium text-sm">Add Goal</p>
                                <p className="text-xs text-muted-foreground">Track a new learning goal</p>
                            </div>
                        </button>

                        {showGoalForm && (
                            <div className="p-3 bg-secondary/50 rounded-lg space-y-2">
                                <input
                                    type="text"
                                    value={goalName}
                                    onChange={(e) => setGoalName(e.target.value)}
                                    placeholder="Goal name..."
                                    className="w-full p-2 bg-background border border-border rounded-lg text-sm"
                                    onKeyDown={(e) => e.key === 'Enter' && handleAddGoal()}
                                    autoFocus
                                />
                                <div className="flex flex-wrap gap-1">
                                    {goalTypes.map(type => (
                                        <button
                                            key={type.value}
                                            onClick={() => setGoalType(type.value)}
                                            className={`px-2 py-1 rounded-full text-xs transition-all ${
                                                goalType === type.value
                                                    ? `${type.color} text-white`
                                                    : 'bg-muted hover:bg-muted/80'
                                            }`}
                                        >
                                            {type.label}
                                        </button>
                                    ))}
                                </div>
                                <button
                                    onClick={handleAddGoal}
                                    className="w-full py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
                                >
                                    Create Goal
                                </button>
                            </div>
                        )}

                        <button
                            onClick={() => {
                                hapticSelection()
                                setShowTodoForm(!showTodoForm)
                                setShowGoalForm(false)
                            }}
                            className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-secondary transition-colors text-left active:scale-98"
                        >
                            <span className="text-xl">✅</span>
                            <div>
                                <p className="font-medium text-sm">Add Todo</p>
                                <p className="text-xs text-muted-foreground">Quick task to remember</p>
                            </div>
                        </button>

                        {showTodoForm && (
                            <div className="p-3 bg-secondary/50 rounded-lg space-y-2">
                                <input
                                    type="text"
                                    value={todoText}
                                    onChange={(e) => setTodoText(e.target.value)}
                                    placeholder="What needs to be done?"
                                    className="w-full p-2 bg-background border border-border rounded-lg text-sm"
                                    onKeyDown={(e) => e.key === 'Enter' && handleAddTodo()}
                                    autoFocus
                                />
                                <button
                                    onClick={handleAddTodo}
                                    className="w-full py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
                                >
                                    Add Todo
                                </button>
                            </div>
                        )}

                        <button
                            onClick={() => {
                                hapticMedium()
                                handleStartTimer()
                            }}
                            className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-secondary transition-colors text-left active:scale-98"
                        >
                            <span className="text-xl">⏱️</span>
                            <div>
                                <p className="font-medium text-sm">Start Timer</p>
                                <p className="text-xs text-muted-foreground">Begin a focus session</p>
                            </div>
                        </button>
                    </div>
                )}

                <button
                    onClick={() => {
                        hapticMedium()
                        setIsOpen(!isOpen)
                    }}
                    className={`fixed bottom-20 left-1/2 -translate-x-1/2 md:bottom-4 md:left-auto md:right-4 md:translate-x-0 w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110 active:scale-95 z-50 ${
                        isOpen ? 'rotate-45' : ''
                    }`}
                    aria-label="Quick add"
                >
                    <span className="text-2xl">{isOpen ? '✕' : '+'}</span>
                </button>
            </div>

            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/20 z-40"
                    onClick={() => setIsOpen(false)}
                />
            )}
        </>
    )
}
