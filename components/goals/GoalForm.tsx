'use client'

import { useState, useRef, useEffect } from 'react'
import { toast } from 'sonner'
import { Target, Satellite, Sprout, Zap, Flame, CheckCircle, BarChart3, FileText, RefreshCw, Calendar, X } from 'lucide-react'
import { Goal, GoalType, CognitiveLoad, ProgressType } from '@/types'
import { DrawablyButton, DrawablySelect, DrawablyInput, DrawablyTextarea } from 'drawably/react'
import Portal from '../Portal'

interface GoalFormProps {
    goal?: Goal | null
    defaultType?: GoalType
    onClose: () => void
    onSubmit: () => void
}

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const CATEGORIES = ['Technical', 'Language', 'Volunteering', 'Health', 'Creative', 'Other']

export default function GoalForm({ goal, defaultType = 'CORE', onClose, onSubmit }: GoalFormProps) {
    const [name, setName] = useState(goal?.name || '')
    const [description, setDescription] = useState(goal?.description || '')
    const [category, setCategory] = useState(goal?.category || '')
    const [type, setType] = useState<GoalType>(goal?.type || defaultType)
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
            <div
                className="fixed inset-0 bg-scrim/60 backdrop-blur-[2px] flex items-center justify-center z-50 p-3 sm:p-4 animate-fade-in"
                role="dialog"
                aria-modal="true"
                aria-label={goal ? 'Edit Goal' : 'New Goal'}
            >
                <div
                    ref={modalRef}
                    className="bg-card w-full max-w-lg max-h-[88vh] sm:max-h-[85vh] flex flex-col journal-card relative paper-grain shadow-2xl rounded-2xl overflow-hidden border border-border animate-scale-in"
                >
                    {/* Fixed Sticky Header */}
                    <div className="px-6 py-4 border-b border-border/60 flex justify-between items-center bg-card/95 backdrop-blur-sm shrink-0">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                {type === 'CORE' ? <Target size={18} /> : <Satellite size={18} />}
                            </div>
                            <div>
                                <h2 className="text-base font-bold text-foreground leading-tight">
                                    {goal ? 'Edit Goal' : 'New Goal'}
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    {goal ? 'Update objective settings' : 'Define an active or satellite objective'}
                                </p>
                            </div>
                        </div>
                        <DrawablyButton
                            type="button"
                            variant="outline"
                            tone="neutral"
                            onClick={onClose}
                            className="p-1.5 cursor-pointer text-muted-foreground hover:text-foreground"
                            aria-label="Close"
                        >
                            <X size={16} />
                        </DrawablyButton>
                    </div>

                    {/* Scrollable Form Body */}
                    <form id="goal-form" onSubmit={handleSubmit} className="px-6 py-4 overflow-y-auto flex-1 space-y-4 scrollbar-ink">
                        {/* Name */}
                        <div>
                            <label htmlFor="goal-name" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                Goal Name *
                            </label>
                            <DrawablyInput
                                id="goal-name"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g., Learn Spanish, Full Stack Web Dev"
                                className="w-full text-xs"
                                required
                            />
                        </div>

                        {/* Description */}
                        <div>
                            <label htmlFor="goal-description" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                Description
                            </label>
                            <DrawablyTextarea
                                id="goal-description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Brief description of the objective..."
                                rows={2}
                                className="w-full text-xs resize-none"
                            />
                        </div>

                        {/* Type Selection */}
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                                Goal Type *
                            </label>
                            <div className="grid grid-cols-2 gap-3">
                                <DrawablyButton
                                    type="button"
                                    variant={type === 'CORE' ? 'solid' : 'outline'}
                                    onClick={() => setType('CORE')}
                                    className={`p-3 text-left flex flex-col items-start gap-1 cursor-pointer w-full transition-all ${
                                        type === 'CORE' ? 'bg-primary/10 border-primary' : ''
                                    }`}
                                >
                                    <div className="flex items-center gap-1.5">
                                        <Target size={16} className={type === 'CORE' ? 'text-primary' : 'text-muted-foreground'} />
                                        <span className="font-semibold text-xs text-foreground">Core Goal</span>
                                    </div>
                                    <p className="text-[11px] text-muted-foreground text-left font-normal leading-tight">
                                        Primary focus & high priority
                                    </p>
                                </DrawablyButton>
                                <DrawablyButton
                                    type="button"
                                    variant={type === 'SATELLITE' ? 'solid' : 'outline'}
                                    tone={type === 'SATELLITE' ? undefined : 'neutral'}
                                    onClick={() => setType('SATELLITE')}
                                    className={`p-3 text-left flex flex-col items-start gap-1 cursor-pointer w-full transition-all ${
                                        type === 'SATELLITE' ? 'bg-verdigris/10 border-verdigris' : ''
                                    }`}
                                >
                                    <div className="flex items-center gap-1.5">
                                        <Satellite size={16} className={type === 'SATELLITE' ? 'text-verdigris' : 'text-muted-foreground'} />
                                        <span className="font-semibold text-xs text-foreground">Satellite Goal</span>
                                    </div>
                                    <p className="text-[11px] text-muted-foreground text-left font-normal leading-tight">
                                        Supporting journey & flexible pace
                                    </p>
                                </DrawablyButton>
                            </div>
                        </div>

                        {/* Cognitive Load */}
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                                Cognitive Load *
                            </label>
                            <div className="grid grid-cols-3 gap-2">
                                {(['LIGHT', 'MEDIUM', 'HEAVY'] as CognitiveLoad[]).map(load => (
                                    <DrawablyButton
                                        key={load}
                                        type="button"
                                        variant={cognitiveLoad === load ? 'solid' : 'outline'}
                                        tone={cognitiveLoad === load ? undefined : 'neutral'}
                                        onClick={() => setCognitiveLoad(load)}
                                        className="py-2 px-2 text-xs font-medium cursor-pointer"
                                    >
                                        {load === 'LIGHT' ? (
                                            <span className="inline-flex items-center gap-1"><Sprout size={13} className="text-verdigris" /> Light</span>
                                        ) : load === 'MEDIUM' ? (
                                            <span className="inline-flex items-center gap-1"><Zap size={13} className="text-ochre" /> Medium</span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1"><Flame size={13} className="text-rose-500" /> Heavy</span>
                                        )}
                                    </DrawablyButton>
                                ))}
                            </div>
                        </div>

                        {/* Category & Time */}
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label htmlFor="goal-category" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                    Category
                                </label>
                                <DrawablySelect
                                    id="goal-category"
                                    value={category}
                                    onChange={(e) => setCategory(e.target.value)}
                                    className="w-full text-xs"
                                >
                                    <option value="">Select...</option>
                                    {CATEGORIES.map(cat => (
                                        <option key={cat} value={cat}>{cat}</option>
                                    ))}
                                </DrawablySelect>
                            </div>
                            <div>
                                <label htmlFor="goal-est-time" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                    Est. Time (min)
                                </label>
                                <DrawablyInput
                                    id="goal-est-time"
                                    type="number"
                                    value={estimatedMinutes}
                                    onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                                    min={15}
                                    max={240}
                                    step={15}
                                    className="w-full text-xs"
                                />
                            </div>
                        </div>

                        {/* Total Modules (for course goals) */}
                        {(progressType === 'PERCENTAGE' || category === 'Technical') && (
                            <div>
                                <label htmlFor="goal-total-modules" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                    Total Modules/Courses
                                </label>
                                <DrawablyInput
                                    id="goal-total-modules"
                                    type="number"
                                    value={totalModules}
                                    onChange={(e) => setTotalModules(Number(e.target.value))}
                                    min={0}
                                    placeholder="Leave 0 for manual tracking"
                                    className="w-full text-xs"
                                />
                                <p className="text-[11px] text-muted-foreground mt-1">
                                    Leave at 0 to manually enter progress. Set to auto-calculate from modules.
                                </p>
                            </div>
                        )}

                        {/* Progress Type */}
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                                Track Progress By
                            </label>
                            <div className="grid grid-cols-3 gap-2">
                                {[
                                    { value: 'COMPLETION', label: <span className="inline-flex items-center gap-1"><CheckCircle size={13} /> Complete</span> },
                                    { value: 'PERCENTAGE', label: <span className="inline-flex items-center gap-1"><BarChart3 size={13} /> Percent</span> },
                                    { value: 'ARTIFACTS', label: <span className="inline-flex items-center gap-1"><FileText size={13} /> Count</span> },
                                ].map(option => (
                                    <DrawablyButton
                                        key={option.value}
                                        type="button"
                                        variant={progressType === option.value ? 'solid' : 'outline'}
                                        tone={progressType === option.value ? undefined : 'neutral'}
                                        onClick={() => setProgressType(option.value as ProgressType)}
                                        className="text-xs py-1.5 px-2 cursor-pointer"
                                    >
                                        {option.label}
                                    </DrawablyButton>
                                ))}
                            </div>

                            {progressType !== 'COMPLETION' && (
                                <div className="mt-2.5">
                                    <DrawablyInput
                                        type="number"
                                        value={targetValue}
                                        onChange={(e) => setTargetValue(Number(e.target.value))}
                                        placeholder={progressType === 'PERCENTAGE' ? '100' : 'Target count'}
                                        className="w-full text-xs"
                                        aria-label="Target value"
                                    />
                                </div>
                            )}
                        </div>

                        {/* Dynamic vs Static */}
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                                Scheduling Type
                            </label>
                            <div className="grid grid-cols-2 gap-3">
                                <DrawablyButton
                                    type="button"
                                    variant={isDynamic ? 'solid' : 'outline'}
                                    onClick={() => setIsDynamic(true)}
                                    className="p-3 text-left flex flex-col items-start gap-1 cursor-pointer w-full"
                                >
                                    <div className="flex items-center gap-1.5">
                                        <RefreshCw size={14} className="text-primary" />
                                        <span className="font-semibold text-xs text-foreground">Dynamic</span>
                                    </div>
                                    <p className="text-[11px] text-muted-foreground text-left font-normal leading-tight">
                                        Distribute across available open slots
                                    </p>
                                </DrawablyButton>
                                <DrawablyButton
                                    type="button"
                                    variant={!isDynamic ? 'solid' : 'outline'}
                                    tone={!isDynamic ? undefined : 'neutral'}
                                    onClick={() => setIsDynamic(false)}
                                    className="p-3 text-left flex flex-col items-start gap-1 cursor-pointer w-full"
                                >
                                    <div className="flex items-center gap-1.5">
                                        <Calendar size={14} className="text-ochre" />
                                        <span className="font-semibold text-xs text-foreground">Static</span>
                                    </div>
                                    <p className="text-[11px] text-muted-foreground text-left font-normal leading-tight">
                                        Stick to specific days only
                                    </p>
                                </DrawablyButton>
                            </div>
                        </div>

                        {/* Preferred Days */}
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                                Preferred Days {isDynamic ? '(Optional)' : '(Required)'}
                            </label>
                            <div className="flex flex-wrap gap-1.5">
                                {DAYS_OF_WEEK.map(day => (
                                    <DrawablyButton
                                        key={day}
                                        type="button"
                                        variant={preferredDays.includes(day) ? 'solid' : 'outline'}
                                        tone={preferredDays.includes(day) ? undefined : 'neutral'}
                                        onClick={() => handleDayToggle(day)}
                                        className="text-xs px-2.5 py-1 cursor-pointer"
                                    >
                                        {day.slice(0, 3)}
                                    </DrawablyButton>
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
                            <label htmlFor="goal-deadline" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                Deadline (Optional)
                            </label>
                            <DrawablyInput
                                id="goal-deadline"
                                type="date"
                                value={deadline}
                                onChange={(e) => setDeadline(e.target.value)}
                                min={new Date().toISOString().split('T')[0]}
                                className="w-full text-xs"
                            />
                            <p className="text-[11px] text-muted-foreground mt-1">
                                Optional target date. Helps with planning but won&apos;t auto-complete the goal.
                            </p>
                        </div>
                    </form>

                    {/* Fixed Sticky Footer */}
                    <div className="px-6 py-3 border-t border-border/60 flex items-center justify-end gap-3 bg-card/95 backdrop-blur-sm shrink-0">
                        <DrawablyButton
                            type="button"
                            variant="outline"
                            tone="neutral"
                            onClick={onClose}
                            className="text-xs px-4 py-2 cursor-pointer"
                        >
                            Cancel
                        </DrawablyButton>
                        <DrawablyButton
                            type="submit"
                            form="goal-form"
                            variant="solid"
                            disabled={isSubmitting || !name.trim()}
                            className="text-xs font-semibold px-5 py-2 cursor-pointer"
                        >
                            {isSubmitting ? 'Saving...' : goal ? 'Update Goal' : 'Create Goal'}
                        </DrawablyButton>
                    </div>
                </div>
            </div>
        </Portal>
    )
}
