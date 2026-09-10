'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { useHaptics } from '@/hooks/useHaptics'
import { Plus, X, Target, CheckSquare, Timer, BookOpen, Languages, Briefcase, GraduationCap, Home } from 'lucide-react'
import { useRoleLabels } from '@/hooks/useRoleLabels'

interface QuickAddProps {
    onAddGoal?: (name: string, type: string) => void
    onAddTodo?: (text: string) => void
}

export default function QuickAddFloatingBar({ onAddGoal, onAddTodo }: QuickAddProps) {
    const router = useRouter()
    const [isOpen, setIsOpen] = useState(false)
    const [showGoalForm, setShowGoalForm] = useState(false)
    const [showTodoForm, setShowTodoForm] = useState(false)
    const [goalName, setGoalName] = useState('')
    const [goalType, setGoalType] = useState('HABIT')
    const [todoText, setTodoText] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const menuRef = useRef<HTMLDivElement>(null)
    const { hapticMedium, hapticSelection } = useHaptics()
    const { goal, exam } = useRoleLabels()

    // Close on outside click
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                closeAll()
            }
        }
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside)
        }
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [isOpen])

    // Close on Escape
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') closeAll()
        }
        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [])

    // Listen for openQuickAdd event from SideNav
    useEffect(() => {
        const handleOpenQuickAdd = () => {
            setIsOpen(true)
            setShowGoalForm(false)
            setShowTodoForm(false)
        }
        window.addEventListener('openQuickAdd', handleOpenQuickAdd)
        return () => window.removeEventListener('openQuickAdd', handleOpenQuickAdd)
    }, [])

    const closeAll = () => {
        setIsOpen(false)
        setShowGoalForm(false)
        setShowTodoForm(false)
    }

    const handleAddGoal = async () => {
        if (!goalName.trim()) { toast.error('Please enter a goal name'); return }
        setIsSubmitting(true)
        try {
            const response = await fetch('/api/goals', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: goalName.trim(), type: goalType }),
            })
            const data = await response.json()
            if (data.success) {
                toast.success('Goal created!')
                setGoalName('')
                closeAll()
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
        if (!todoText.trim()) { toast.error('Please enter a task'); return }
        setIsSubmitting(true)
        try {
            const response = await fetch('/api/todos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: todoText.trim(), isCompleted: false, order: 0 }),
            })
            const data = await response.json()
            if (data.success) {
                toast.success('Task added!')
                setTodoText('')
                closeAll()
                onAddTodo?.(todoText)
            } else {
                toast.error(data.error || 'Failed to add task')
            }
        } catch {
            toast.error('Failed to add task')
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleStartTimer = () => {
        closeAll()
        router.push('/focus')
    }

    const goalTypes = [
        { value: 'HABIT',    label: 'Habit',    icon: Home,          color: 'bg-verdigris' },
        { value: 'COURSE',   label: goal,       icon: BookOpen,      color: 'bg-primary' },
        { value: 'EXAM',     label: exam,       icon: GraduationCap, color: 'bg-destructive' },
        { value: 'LANGUAGE', label: 'Language', icon: Languages,     color: 'bg-verdigris' },
        { value: 'PROJECT',  label: 'Project',  icon: Briefcase,     color: 'bg-ochre' },
    ]

    // Speed dial items (displayed from bottom to top above FAB)
    const speedItems = [
        {
            id: 'todo',
            label: 'Add Task',
            icon: CheckSquare,
            color: 'text-primary',
            action: () => { hapticSelection(); setShowGoalForm(false); setShowTodoForm(v => !v) },
            delay: '0ms',
        },
        {
            id: 'goal',
            label: `Add ${goal}`,
            icon: Target,
            color: 'text-primary',
            action: () => { hapticSelection(); setShowTodoForm(false); setShowGoalForm(v => !v) },
            delay: '40ms',
        },
        {
            id: 'timer',
            label: 'Start Focus',
            icon: Timer,
            color: 'text-ochre',
            action: () => { hapticMedium(); handleStartTimer() },
            delay: '80ms',
        },
    ]

    return (
        <>
            {/* Backdrop */}
            <div
                className="fab-backdrop"
                data-open={isOpen}
                onClick={closeAll}
                aria-hidden="true"
            />

            {/* FAB Dock — hidden on desktop via CSS */}
            <div className="fab-dock" ref={menuRef} role="group" aria-label="Quick actions">

                {/* Speed dial items — rendered bottom to top */}
                <div className="flex flex-col-reverse gap-2">
                    {speedItems.map((item) => {
                        const Icon = item.icon
                        return (
                            <div
                                key={item.id}
                                className="fab-speed-item"
                                data-visible={isOpen}
                                style={{ transitionDelay: isOpen ? item.delay : '0ms' }}
                            >
                                {/* Label (left of button) */}
                                <span className="fab-speed-item-label">{item.label}</span>
                                <button
                                    className="fab-speed-item-btn"
                                    onClick={item.action}
                                    aria-label={item.label}
                                >
                                    <Icon size={18} className={item.color} />
                                </button>
                            </div>
                        )
                    })}
                </div>

                {/* Main FAB button */}
                <button
                    className="fab-btn"
                    data-open={isOpen}
                    onClick={() => {
                        hapticMedium()
                        setIsOpen(v => !v)
                        if (isOpen) { setShowGoalForm(false); setShowTodoForm(false) }
                    }}
                    aria-label={isOpen ? 'Close quick add' : 'Quick add'}
                    aria-expanded={isOpen}
                >
                    <span
                        style={{
                            display: 'inline-block',
                            transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)',
                            transition: 'transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1)',
                        }}
                    >
                        <Plus size={22} />
                    </span>
                </button>
            </div>

            {/* Inline forms — bottom sheet on mobile, popover on desktop */}
            {(showGoalForm || showTodoForm) && (
                <div className="bottom-sheet" data-open="true" style={{ zIndex: 45 }}>
                    <div className="bottom-sheet-handle" />
                    <div className="p-4 pb-safe-area space-y-4" style={{ paddingBottom: `calc(1.5rem + env(safe-area-inset-bottom, 0px))` }}>

                        {showGoalForm && (
                            <>
                                <div className="flex items-center justify-between">
                                    <h3 className="font-semibold text-foreground">Add {goal}</h3>
                                    <button
                                        onClick={() => setShowGoalForm(false)}
                                        className="header-icon-btn"
                                        aria-label="Close"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                                <input
                                    type="text"
                                    value={goalName}
                                    onChange={(e) => setGoalName(e.target.value)}
                                    placeholder="Goal name..."
                                    className="mobile-compact-input w-full bg-muted border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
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
                                                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                                                    goalType === type.value
                                                        ? `${type.color} text-white shadow-resting`
                                                        : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                                                }`}
                                                style={{ minHeight: 36 }}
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
                                    className="w-full h-11 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
                                >
                                    {isSubmitting ? 'Creating...' : `Create ${goal}`}
                                </button>
                            </>
                        )}

                        {showTodoForm && (
                            <>
                                <div className="flex items-center justify-between">
                                    <h3 className="font-semibold text-foreground">Add Task</h3>
                                    <button
                                        onClick={() => setShowTodoForm(false)}
                                        className="header-icon-btn"
                                        aria-label="Close"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                                <input
                                    type="text"
                                    value={todoText}
                                    onChange={(e) => setTodoText(e.target.value)}
                                    placeholder="What needs to be done?"
                                    className="mobile-compact-input w-full bg-muted border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                                    onKeyDown={(e) => e.key === 'Enter' && handleAddTodo()}
                                    autoFocus
                                />
                                <button
                                    onClick={handleAddTodo}
                                    disabled={isSubmitting || !todoText.trim()}
                                    className="w-full h-11 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
                                >
                                    {isSubmitting ? 'Adding...' : 'Add Task'}
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Bottom sheet backdrop for inline forms */}
            {(showGoalForm || showTodoForm) && (
                <div
                    className="bottom-sheet-backdrop"
                    data-open="true"
                    style={{ zIndex: 44 }}
                    onClick={() => { setShowGoalForm(false); setShowTodoForm(false) }}
                />
            )}
        </>
    )
}
