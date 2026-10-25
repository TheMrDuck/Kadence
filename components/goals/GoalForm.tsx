'use client'

import { useState, useRef, useEffect } from 'react'
import { toast } from 'sonner'
import { Target, Satellite, Sprout, Zap, Flame, CheckCircle, BarChart3, FileText, RefreshCw, Calendar, X } from 'lucide-react'
import { Goal, GoalType, CognitiveLoad, ProgressType } from '@/types'
import { DrawablyButton, DrawablySelect } from 'drawably/react'
import Portal from '../Portal'

interface GoalFormProps {
    goal?: Goal | null
    onClose: () => void
    onSubmit: () => void
}

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const CATEGORIES = ['Technical', 'Language', 'Volunteering', 'Health', 'Creative', 'Other']

export default function GoalForm({ goal, onClose, onSubmit }: GoalFormProps) {
    const [name, setName] = useState(goal?.name || '')
    const [description, setDescription] = useState(goal?.description || '')
    const [category, setCategory] = useState(goal?.category || '')
    const [type, setType] = useState<GoalType>(goal?.type || 'SATELLITE')
    const [cognitiveLoad, setCognitiveLoad] = useState<CognitiveLoad>(goal?.cognitiveLoad || 'MEDIUM')
    const [progressType, setProgressType] = useState<ProgressType>(goal?.progressType || 'COMPLETION')
    const [targetValue, setTargetValue] = useState<number>(goal?.targetValue || 100)
    const [totalModules, setTotalModules] = useState<number>(goal?.totalModules || 0)
    const [estimatedMinutes, setEstimatedMinutes] = useState(goal?.estimatedMinutes || 60)
    const [preferredDays, setPreferredDays] = useState<string[]>(goal?.preferredDays || [])
    const [isDynamic, setIsDynamic] = useState<boolean>(goal?.isDynamic ?? true)
    const [deadline, setDeadline] = useState<string>(goal?.deadline ? new Date(goal.deadline).toISOString().split('T')[0] : '')
    const [isSubmitting, setIsSubmitting] = useState(false)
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

    const handleDayToggle = (day: string) => {
        setPreferredDays(prev =>
            prev.includes(day)
                ? prev.filter(d => d !== day)
                : [...prev, day]
        )
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!name.trim()) return

        setIsSubmitting(true)

        try {
            const method = goal ? 'PATCH' : 'POST'
            const body = goal
                ? {
                    goalId: goal.id,
                    name,
                    description,
                    category,
                    type,
                    cognitiveLoad,
                    progressType,
                    targetValue: progressType !== 'COMPLETION' ? targetValue : null,
                    estimatedMinutes,
                    totalModules,
                    preferredDays,
                    isDynamic,
                    deadline: deadline || null,
                }
                : {
                    name,
                    description,
                    category,
                    type,
                    cognitiveLoad,
                    progressType,
                    targetValue: progressType !== 'COMPLETION' ? targetValue : null,
                    estimatedMinutes,
                    totalModules,
                    preferredDays,
                    isDynamic,
                    deadline: deadline || null,
                }

            const response = await fetch('/api/goals', {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            })

            if (response.ok) {
                onSubmit()
            } else {
                const err = await response.json().catch(() => ({ error: 'Unknown error' }))
                console.error('Goal save failed:', response.status, err)
                toast.error(`Failed to save goal: ${err.error || err.details?.[0]?.message || response.status}`)
            }
        } catch (error) {
            console.error('Error saving goal:', error)
            toast.error(`Network error: ${error instanceof Error ? error.message : 'Failed to connect to server'}`)
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <Portal>
            <div className="fixed inset-0 bg-scrim/50 flex items-center justify-center z-50 p-4 animate-fade-in" role="dialog" aria-modal="true" aria-label={goal ? 'Edit Goal' : 'New Goal'}>
            <div ref={modalRef} className="bg-card w-full max-w-lg max-h-[90vh] overflow-y-auto overflow-x-hidden journal-card scrollbar-ink relative paper-grain animate-scale-in">
                <div className="p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-foreground">
                            {goal ? 'Edit Goal' : 'New Goal'}
                        </h2>
                        <DrawablyButton
                            variant="outline"
                            tone="neutral"
                            onClick={onClose}
                            className="p-1.5 cursor-pointer text-muted-foreground hover:text-foreground"
                            aria-label="Close"
                        >
                            <X size={16} />
                        </DrawablyButton>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {/* Name */}
                        <div>
                            <label htmlFor="goal-name" className="block text-sm font-medium text-foreground mb-1.5">
                                Goal Name *
                            </label>
                            <input
                                id="goal-name"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g., Learn Spanish"
                                className="journal-input w-full"
                                required
                            />
                        </div>

                        {/* Description */}
                        <div>
                            <label htmlFor="goal-description" className="block text-sm font-medium text-foreground mb-1.5">
                                Description
                            </label>
                            <textarea
                                id="goal-description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Brief description of the goal..."
                                rows={2}
                                className="journal-input w-full resize-none"
                            />
                        </div>

                        {/* Type Selection */}
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-2">
                                Goal Type *
                            </label>
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => setType('CORE')}
                                    className={`p-4 rounded-xl border-2 text-left transition-colors
                                        ${type === 'CORE'
                                            ? 'border-primary bg-primary/10'
                                            : 'border-border hover:border-border/80'
                                        }`}
                                >
                                    <Target size={28} className="block mb-1 text-primary" />
                                    <span className="font-semibold text-foreground">Core</span>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        Primary focus, high priority
                                    </p>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setType('SATELLITE')}
                                    className={`p-4 rounded-xl border-2 text-left transition-colors
                                        ${type === 'SATELLITE'
                                            ? 'border-verdigris bg-verdigris/10'
                                            : 'border-border hover:border-border/80'
                                        }`}
                                >
                                    <Satellite size={28} className="block mb-1 text-verdigris" />
                                    <span className="font-semibold text-foreground">Satellite</span>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        Supporting goal, flexible
                                    </p>
                                </button>
                            </div>
                        </div>

                        {/* Cognitive Load */}
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-2">
                                Cognitive Load *
                            </label>
                            <div className="grid grid-cols-3 gap-2">
                                {(['LIGHT', 'MEDIUM', 'HEAVY'] as CognitiveLoad[]).map(load => (
                                    <button
                                        key={load}
                                        type="button"
                                        onClick={() => setCognitiveLoad(load)}
                                        className={`py-2.5 px-3 rounded-lg border text-sm font-medium transition-colors
                                            ${cognitiveLoad === load
                                                ? load === 'LIGHT'
                                                    ? 'border-verdigris bg-verdigris/20 text-verdigris'
                                                    : load === 'MEDIUM'
                                                        ? 'border-ochre bg-ochre/20 text-ochre'
                                                        : 'border-ochre bg-ochre/20 text-ochre'
                                                : 'border-border text-muted-foreground hover:border-border/80'
                                            }`}
                                    >
                                        {load === 'LIGHT' ? <span className="inline-flex items-center gap-1"><Sprout size={14} /> Light</span> : load === 'MEDIUM' ? <span className="inline-flex items-center gap-1"><Zap size={14} /> Medium</span> : <span className="inline-flex items-center gap-1"><Flame size={14} /> Heavy</span>}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Category & Time */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="goal-category" className="block text-sm font-medium text-foreground mb-1.5">
                                    Category
                                </label>
                                <DrawablySelect
                                    id="goal-category"
                                    value={category}
                                    onChange={(e) => setCategory(e.target.value)}
                                    className="w-full"
                                >
                                    <option value="">Select...</option>
                                    {CATEGORIES.map(cat => (
                                        <option key={cat} value={cat}>{cat}</option>
                                    ))}
                                </DrawablySelect>
                            </div>
                            <div>
                                <label htmlFor="goal-est-time" className="block text-sm font-medium text-foreground mb-1.5">
                                    Est. Time (min)
                                </label>
                                <input
                                    id="goal-est-time"
                                    type="number"
                                    value={estimatedMinutes}
                                    onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                                    min={15}
                                    max={240}
                                    step={15}
                                    className="journal-input w-full"
                                />
                            </div>
                        </div>

                        {/* Total Modules (for course goals) */}
                        {(progressType === 'PERCENTAGE' || category === 'Technical') && (
                            <div>
                                <label htmlFor="goal-total-modules" className="block text-sm font-medium text-foreground mb-1.5">
                                    Total Modules/Courses
                                </label>
                                <input
                                    id="goal-total-modules"
                                    type="number"
                                    value={totalModules}
                                    onChange={(e) => setTotalModules(Number(e.target.value))}
                                    min={0}
                                    placeholder="Leave 0 for manual tracking"
                                    className="journal-input w-full"
                                />
                                <p className="text-xs text-muted-foreground mt-1">
                                    Leave at 0 to manually enter progress. Set to auto-calculate from modules.
                                </p>
                            </div>
                        )}

                        {/* Progress Type */}
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-2">
                                Track Progress By
                            </label>
                            <div className="flex gap-2 flex-wrap">
                                {[
                                    { value: 'COMPLETION', label: <span className="inline-flex items-center gap-1"><CheckCircle size={14} /> Completion</span> },
                                    { value: 'PERCENTAGE', label: <span className="inline-flex items-center gap-1"><BarChart3 size={14} /> Percentage</span> },
                                    { value: 'ARTIFACTS', label: <span className="inline-flex items-center gap-1"><FileText size={14} /> Count</span> },
                                ].map(option => (
                                    <button
                                        key={option.value}
                                        type="button"
                                        onClick={() => setProgressType(option.value as ProgressType)}
                                        className={`py-2 px-4 rounded-lg border text-sm transition-colors
                                            ${progressType === option.value
                                                ? 'border-primary bg-primary/20 text-foreground'
                                                : 'border-border text-muted-foreground hover:border-border/80'
                                            }`}
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>

                            {progressType !== 'COMPLETION' && (
                                <div className="mt-3">
                                    <input
                                        type="number"
                                        value={targetValue}
                                        onChange={(e) => setTargetValue(Number(e.target.value))}
                                        placeholder={progressType === 'PERCENTAGE' ? '100' : 'Target count'}
                                        className="journal-input w-full"
                                        aria-label="Target value"
                                    />
                                </div>
                            )}
                        </div>

                        {/* Dynamic vs Static */}
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-2">
                                Scheduling Type
                            </label>
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsDynamic(true)}
                                    className={`p-3 rounded-xl border-2 text-left transition-colors
                                        ${isDynamic
                                            ? 'border-primary bg-primary/10'
                                            : 'border-border hover:border-border/80'
                                        }`}
                                >
                                    <RefreshCw size={20} className="block mb-1 text-primary" />
                                    <span className="font-semibold text-foreground">Dynamic</span>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        Distribute across available days
                                    </p>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsDynamic(false)}
                                    className={`p-3 rounded-xl border-2 text-left transition-colors
                                        ${!isDynamic
                                            ? 'border-ochre bg-ochre/10'
                                            : 'border-border hover:border-border/80'
                                        }`}
                                >
                                    <Calendar size={20} className="block mb-1 text-ochre" />
                                    <span className="font-semibold text-foreground">Static</span>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        Stick to specific days only
                                    </p>
                                </button>
                            </div>
                        </div>

                        {/* Preferred Days */}
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-2">
                                Preferred Days {isDynamic ? '(Optional)' : '(Required)'}
                            </label>
                            <div className="flex flex-wrap gap-2">
                                {DAYS_OF_WEEK.map(day => (
                                    <button
                                        key={day}
                                        type="button"
                                        onClick={() => handleDayToggle(day)}
                                        className={`py-1.5 px-3 rounded-lg border text-sm transition-colors
                                            ${preferredDays.includes(day)
                                                ? 'border-primary bg-primary/20 text-foreground'
                                                : 'border-border text-muted-foreground hover:border-border/80'
                                            }`}
                                    >
                                        {day.slice(0, 3)}
                                    </button>
                                ))}
                            </div>
                            {!isDynamic && preferredDays.length === 0 && (
                                <p className="text-xs text-ochre mt-1">
                                    Select at least one day for static scheduling
                                </p>
                            )}
                        </div>

                        {/* Deadline (optional) */}
                        <div>
                            <label htmlFor="goal-deadline" className="block text-sm font-medium text-foreground mb-1.5">
                                Deadline (Optional)
                            </label>
                            <input
                                id="goal-deadline"
                                type="date"
                                value={deadline}
                                onChange={(e) => setDeadline(e.target.value)}
                                min={new Date().toISOString().split('T')[0]}
                                className="journal-input w-full"
                            />
                            <p className="text-xs text-muted-foreground mt-1">
                                Optional target date. Helps with planning but won&apos;t auto-complete the goal.
                            </p>
                        </div>

                        {/* Submit */}
                        <div className="flex gap-3 pt-4">
                            <DrawablyButton
                                type="button"
                                variant="outline"
                                tone="neutral"
                                onClick={onClose}
                                className="flex-1 text-xs py-2 cursor-pointer"
                            >
                                Cancel
                            </DrawablyButton>
                            <DrawablyButton
                                type="submit"
                                variant="solid"
                                disabled={isSubmitting || !name.trim()}
                                className="flex-1 text-xs font-semibold py-2 cursor-pointer"
                            >
                                {isSubmitting ? 'Saving...' : goal ? 'Update Goal' : 'Create Goal'}
                            </DrawablyButton>
                        </div>
                    </form>
                </div>
            </div>
            </div>
        </Portal>
    )
}
