'use client'

import { useState, useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { useXP } from '@/hooks/useXP'
import { useHaptics } from '@/hooks/useHaptics'
import { Plus, X, Target, CheckSquare, Timer, BookOpen, Languages, Briefcase, GraduationCap, Home } from 'lucide-react'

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
    const [isSubmitting, setIsSubmitting] = useState(false)
    const menuRef = useRef<HTMLDivElement>(null)
    const { XP_REWARDS } = useXP()
    const { hapticMedium, hapticSelection } = useHaptics()

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false)
                setShowGoalForm(false)
                setShowTodoForm(false)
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
        setIsSubmitting(true)
        try {
            const response = await fetch('/api/goals', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: goalName.trim(), type: goalType }),
            })
            const data = await response.json()
            if (data.success) {
                toast.success(`Goal "${goalName}" created! +${XP_REWARDS.COMPLETE_TASK} XP`)
                setGoalName('')
                setShowGoalForm(false)
                setIsOpen(false)
                onAddGoal?.(goalName, goalType)
            } else {
                toast.error(data.error || 'Failed to create goal')
            }
        } catch {
            toast.error('Failed to create goal')
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleAddTodo = async () => {
        if (!todoText.trim()) {
            toast.error('Please enter a todo')
            return
        }
        setIsSubmitting(true)
        try {
            const response = await fetch('/api/todos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: todoText.trim(), isCompleted: false, order: 0 }),
            })
            const data = await response.json()
            if (data.success) {
                toast.success(`Todo added! +${XP_REWARDS.COMPLETE_TASK} XP`)
                setTodoText('')
                setShowTodoForm(false)
                setIsOpen(false)
                onAddTodo?.(todoText)
            } else {
                toast.error(data.error || 'Failed to add todo')
            }
        } catch {
            toast.error('Failed to add todo')
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleStartTimer = () => {
        setIsOpen(false)
        onStartTimer?.()
        toast.info('Select a goal to start focus timer')
    }

    const goalTypes = [
        { value: 'HABIT', label: 'Habit', icon: Home, color: 'bg-emerald-500' },
        { value: 'COURSE', label: 'Course', icon: BookOpen, color: 'bg-blue-500' },
        { value: 'EXAM', label: 'Exam', icon: GraduationCap, color: 'bg-red-500' },
        { value: 'LANGUAGE', label: 'Language', icon: Languages, color: 'bg-purple-500' },
        { value: 'PROJECT', label: 'Project', icon: Briefcase, color: 'bg-amber-500' },
    ]

    return (
        <>
            <div ref={menuRef} className="fixed bottom-24 right-4 z-50 md:bottom-6 md:right-6">
                {isOpen && (
                    <div className="absolute bottom-16 right-0 w-72 bg-card border border-border/50 rounded-xl shadow-xl p-2 space-y-1 animate-in slide-in-from-bottom-2 fade-in duration-200">
                        <button
                            onClick={() => { hapticSelection(); setShowGoalForm(!showGoalForm); setShowTodoForm(false) }}
                            className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-secondary/50 transition-colors text-left min-h-[44px]"
                            aria-expanded={showGoalForm}
                            aria-controls="goal-form"
                        >
                            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                                <Target size={16} className="text-primary" />
                            </div>
                            <div>
                                <p className="font-medium text-sm text-foreground">Add Goal</p>
                                <p className="text-xs text-foreground/60">Track a new learning goal</p>
                            </div>
                        </button>

                        {showGoalForm && (
                            <div id="goal-form" className="p-3 bg-secondary/30 rounded-lg space-y-3 border border-border/30">
                                <input
                                    type="text"
                                    value={goalName}
                                    onChange={(e) => setGoalName(e.target.value)}
                                    placeholder="Goal name..."
                                    className="w-full p-2.5 bg-background/50 border border-border/50 rounded-lg text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-1 focus:ring-primary/30"
                                    onKeyDown={(e) => e.key === 'Enter' && handleAddGoal()}
                                    autoFocus
                                />
                                <div className="flex flex-wrap gap-1.5">
                                    {goalTypes.map(type => {
                                        const Icon = type.icon
                                        return (
                                            <button
                                                key={type.value}
                                                onClick={() => setGoalType(type.value)}
                                                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-all ${
                                                    goalType === type.value
                                                        ? `${type.color} text-white shadow-sm`
                                                        : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                                                }`}
                                                aria-pressed={goalType === type.value}
                                                aria-label={`Set goal type to ${type.label}`}
                                            >
                                                <Icon size={12} />
                                                {type.label}
                                            </button>
                                        )
                                    })}
                                </div>
                                <button
                                    onClick={handleAddGoal}
                                    disabled={isSubmitting || !goalName.trim()}
                                    className="w-full py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isSubmitting ? 'Creating...' : 'Create Goal'}
                                </button>
                            </div>
                        )}

                        <button
                            onClick={() => { hapticSelection(); setShowTodoForm(!showTodoForm); setShowGoalForm(false) }}
                            className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-secondary/50 transition-colors text-left min-h-[44px]"
                            aria-expanded={showTodoForm}
                            aria-controls="todo-form"
                        >
                            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                                <CheckSquare size={16} className="text-primary" />
                            </div>
                            <div>
                                <p className="font-medium text-sm text-foreground">Add Todo</p>
                                <p className="text-xs text-foreground/60">Quick task to remember</p>
                            </div>
                        </button>

                        {showTodoForm && (
                            <div id="todo-form" className="p-3 bg-secondary/30 rounded-lg space-y-3 border border-border/30">
                                <input
                                    type="text"
                                    value={todoText}
                                    onChange={(e) => setTodoText(e.target.value)}
                                    placeholder="What needs to be done?"
                                    className="w-full p-2.5 bg-background/50 border border-border/50 rounded-lg text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-1 focus:ring-primary/30"
                                    onKeyDown={(e) => e.key === 'Enter' && handleAddTodo()}
                                    autoFocus
                                />
                                <button
                                    onClick={handleAddTodo}
                                    disabled={isSubmitting || !todoText.trim()}
                                    className="w-full py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isSubmitting ? 'Adding...' : 'Add Todo'}
                                </button>
                            </div>
                        )}

                        <button
                            onClick={() => { hapticMedium(); handleStartTimer() }}
                            className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-secondary/50 transition-colors text-left min-h-[44px]"
                        >
                            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                                <Timer size={16} className="text-primary" />
                            </div>
                            <div>
                                <p className="font-medium text-sm text-foreground">Start Timer</p>
                                <p className="text-xs text-foreground/60">Begin a focus session</p>
                            </div>
                        </button>
                    </div>
                )}

                <button
                    onClick={() => {
                        hapticMedium()
                        setIsOpen(!isOpen)
                        if (isOpen) { setShowGoalForm(false); setShowTodoForm(false) }
                    }}
                    className={`fixed bottom-20 left-1/2 -translate-x-1/2 md:bottom-4 md:left-auto md:right-4 md:translate-x-0 w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110 active:scale-95 z-50 ${
                        isOpen ? 'rotate-45' : ''
                    }`}
                    aria-label="Quick add"
                >
                    {isOpen ? <X size={24} /> : <Plus size={24} />}
                </button>
            </div>

            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/20 z-40"
                    onClick={() => { setIsOpen(false); setShowGoalForm(false); setShowTodoForm(false) }}
                />
            )}
        </>
    )
}
