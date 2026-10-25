'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Target, Satellite, Clock } from 'lucide-react'
import { DrawablyButton } from 'drawably/react'
import { Goal, GoalWithSubGoals, GoalType, DeadlineWithCountdown, ScheduleItem } from '@/types'
import GoalCard from './GoalCard'
import GoalForm from './GoalForm'
import ExamCountdownSection from '@/components/ExamCountdownSection'
import ScheduleEditor from '@/components/ScheduleEditor'

interface GoalManagementProps {
    initialGoals: GoalWithSubGoals[]
    examsData: {
        deadlines: DeadlineWithCountdown[]
        hideSection: boolean
    } | null
    initialScheduleItems: ScheduleItem[]
}

type StatusFilter = 'active' | 'completed' | 'archived' | 'all'

export default function GoalManagement({
    initialGoals,
    examsData,
    initialScheduleItems = [],
}: GoalManagementProps) {
    const [goals, setGoals] = useState<GoalWithSubGoals[]>(initialGoals)
    const [scheduleItems, setScheduleItems] = useState<ScheduleItem[]>(initialScheduleItems)
    const [isAddingGoal, setIsAddingGoal] = useState(false)
    const [initialFormType, setInitialFormType] = useState<GoalType>('CORE')
    const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
    const [showScheduleEditor, setShowScheduleEditor] = useState(false)
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('active')

    const fetchGoals = async () => {
        try {
            const response = await fetch('/api/goals')
            const data = await response.json()
            if (data.success) {
                setGoals(data.data)
            }
        } catch (error) {
            console.error('Error fetching goals:', error)
        }
    }

    const handleComplete = async (goalId: string) => {
        try {
            const response = await fetch('/api/goals', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ goalId, action: 'complete' }),
            })

            if (response.ok) {
                toast.success('Goal completed')
                fetchGoals()
            } else {
                toast.error('Failed to complete goal')
            }
        } catch {
            toast.error('Failed to complete goal')
        }
    }

    const handleArchive = async (goalId: string) => {
        try {
            const response = await fetch('/api/goals', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ goalId, action: 'archive' }),
            })

            if (response.ok) {
                toast.success('Goal archived')
                fetchGoals()
            } else {
                toast.error('Failed to archive goal')
            }
        } catch {
            toast.error('Failed to archive goal')
        }
    }

    const handleReactivate = async (goalId: string) => {
        try {
            const response = await fetch('/api/goals', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ goalId, status: 'ACTIVE', progressValue: 0, totalMinutes: 0 }),
            })

            if (response.ok) {
                fetchGoals()
            }
        } catch (error) {
            console.error('Error reactivating goal:', error)
        }
    }

    const handleFormClose = () => {
        setIsAddingGoal(false)
        setEditingGoal(null)
    }

    const handleFormSubmit = () => {
        handleFormClose()
        fetchGoals()
    }

    // Filter goals
    const filteredGoals = goals.filter(goal => {
        if (statusFilter !== 'all' && (goal.status || '').toLowerCase() !== statusFilter) return false
        return true
    })

    // Separate into core and satellite
    const coreGoals = filteredGoals.filter(g => g.type === 'CORE')
    const satelliteGoals = filteredGoals.filter(g => g.type === 'SATELLITE')

    // Group commitments by title + time + type for clean display
    const groupedCommitments = scheduleItems.reduce((acc, item) => {
        const key = `${item.title}|${item.startTime}|${item.endTime}|${item.type}`
        if (!acc[key]) {
            acc[key] = { ...item, days: [item.dayOfWeek] }
        } else {
            if (!acc[key].days.includes(item.dayOfWeek)) {
                acc[key].days.push(item.dayOfWeek)
            }
        }
        return acc
    }, {} as Record<string, ScheduleItem & { days: string[] }>)

    const commitmentsList = Object.values(groupedCommitments)

    return (
        <div className="notebook-two-page-grid pb-12">
            {/* ── LEFT PAGE (Verso): Chapter Overview, Deadlines & Core Goals ── */}
            <div className="notebook-page-verso space-y-6">
                {/* Journal Page Header */}
                <div className="journal-page-header">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div>
                            <p className="type-overline mb-1">Chapter § Core Focus</p>
                            <h1 className="journal-page-date">Goals & Milestones</h1>
                            <p className="journal-page-entry-line">
                                Your primary objectives and key milestone countdowns.
                            </p>
                        </div>
                        {/* Status Filter Buttons */}
                        <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                            {(['active', 'completed', 'archived'] as StatusFilter[]).map(filter => (
                                <DrawablyButton
                                    key={filter}
                                    variant={statusFilter === filter ? 'solid' : 'outline'}
                                    tone={statusFilter === filter ? undefined : 'neutral'}
                                    onClick={() => setStatusFilter(filter)}
                                    className="text-xs px-2.5 py-1 cursor-pointer capitalize"
                                >
                                    {filter}
                                </DrawablyButton>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Compact Chapter Markers & Deadlines */}
                <div className="note-card note-rose p-3.5 sm:p-4 rounded-xl border border-rose-300/40 shadow-sm relative paper-grain">
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                            <span className="chapter-number text-xs">§ Deadlines</span>
                            <span className="chapter-title text-sm font-semibold">
                                Chapter Markers & Deadlines
                            </span>
                        </div>
                        <span className="text-[11px] text-muted-foreground italic">
                            Weekly countdown markers
                        </span>
                    </div>
                    <ExamCountdownSection
                        initialData={examsData}
                        isLoading={false}
                        compact={true}
                    />
                </div>

                {/* Core Goals Section */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between pb-1 border-b border-border/40">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                <Target size={18} />
                            </div>
                            <div>
                                <h2 className="text-sm font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                                    Core Goals
                                    <span className="text-xs font-normal text-muted-foreground lowercase">
                                        ({coreGoals.length})
                                    </span>
                                </h2>
                                <p className="text-[11px] text-muted-foreground">
                                    Primary focus, high-impact deliberate practice
                                </p>
                            </div>
                        </div>
                        <DrawablyButton
                            variant="solid"
                            onClick={() => {
                                setInitialFormType('CORE')
                                setIsAddingGoal(true)
                            }}
                            className="text-xs px-3 py-1 font-semibold cursor-pointer"
                        >
                            + Add Core
                        </DrawablyButton>
                    </div>

                    {/* Core Goals Grid */}
                    {coreGoals.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground border border-dashed border-border/50 rounded-xl bg-card/30">
                            <Target size={32} className="mx-auto mb-2 text-muted-foreground/40" />
                            <p className="text-xs font-medium">No core goals in {statusFilter} view</p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                                Define your primary craft, degree, or main professional focus.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            {coreGoals.map(goal => (
                                <GoalCard
                                    key={goal.id}
                                    goal={goal}
                                    onComplete={handleComplete}
                                    onArchive={handleArchive}
                                    onReactivate={handleReactivate}
                                    onEdit={setEditingGoal}
                                    onSubTasksChange={fetchGoals}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* ── RIGHT PAGE (Recto): Fixed Commitments & Satellite Goals ── */}
            <div className="notebook-page-recto space-y-6">
                {/* Recto Journal Header */}
                <div className="journal-page-header">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <p className="type-overline mb-1">Structure § Routine</p>
                            <h2 className="journal-page-date">Commitments & Satellites</h2>
                            <p className="journal-page-entry-line">
                                Fixed weekly anchors and flexible exploratory journeys.
                            </p>
                        </div>
                        <DrawablyButton
                            variant="solid"
                            onClick={() => {
                                setInitialFormType('SATELLITE')
                                setIsAddingGoal(true)
                            }}
                            className="text-xs px-3.5 py-1.5 font-semibold cursor-pointer shrink-0"
                        >
                            + Add Goal
                        </DrawablyButton>
                    </div>
                </div>

                {/* Fixed Commitments Card */}
                <div className="note-card note-amber p-3.5 sm:p-4 rounded-xl border border-amber-300/40 shadow-sm relative paper-grain">
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                            <span className="chapter-number text-xs">§ Anchors</span>
                            <span className="chapter-title text-sm font-semibold">
                                Fixed Weekly Commitments
                            </span>
                        </div>
                        <DrawablyButton
                            variant="outline"
                            tone="neutral"
                            onClick={() => setShowScheduleEditor(true)}
                            className="text-xs px-2.5 py-1 cursor-pointer font-semibold"
                        >
                            + Add / Manage
                        </DrawablyButton>
                    </div>
                    <p className="text-xs text-muted-foreground italic mb-3 leading-relaxed font-body">
                        Classes, work shifts, commutes, and recurring routines that anchor your week.
                    </p>

                    {commitmentsList.length === 0 ? (
                        <div className="py-4 text-center border border-dashed border-border/40 rounded-lg bg-card/40">
                            <Clock size={20} className="mx-auto mb-1 text-muted-foreground/40" />
                            <p className="text-xs text-muted-foreground">
                                No recurring commitments yet.
                            </p>
                            <button
                                onClick={() => setShowScheduleEditor(true)}
                                className="text-xs text-primary font-medium hover:underline mt-1 cursor-pointer"
                            >
                                + Add lectures, work shifts, or routines
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto scrollbar-ink pr-1">
                            {commitmentsList.map(item => (
                                <div
                                    key={item.id}
                                    onClick={() => setShowScheduleEditor(true)}
                                    className="p-2.5 bg-card/80 hover:bg-card border border-border/50 rounded-lg flex items-center justify-between text-xs cursor-pointer transition-colors shadow-2xs group"
                                >
                                    <div className="min-w-0 pr-2">
                                        <span className="font-semibold text-foreground truncate block group-hover:text-primary transition-colors">
                                            {item.title}
                                        </span>
                                        <span className="text-[10px] text-muted-foreground">
                                            {item.days ? item.days.map(d => d.slice(0, 3)).join(', ') : item.dayOfWeek.slice(0, 3)} • {item.startTime}-{item.endTime}
                                        </span>
                                    </div>
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary/80 text-secondary-foreground shrink-0 capitalize">
                                        {item.type || 'routine'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Satellite Goals Section */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between pb-1 border-b border-border/40">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-verdigris/10 text-verdigris flex items-center justify-center shrink-0">
                                <Satellite size={18} />
                            </div>
                            <div>
                                <h3 className="text-sm font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                                    Satellite Goals
                                    <span className="text-xs font-normal text-muted-foreground lowercase">
                                        ({satelliteGoals.length})
                                    </span>
                                </h3>
                                <p className="text-[11px] text-muted-foreground">
                                    Supporting exploratory journeys, language, fitness & hobbies
                                </p>
                            </div>
                        </div>
                        <DrawablyButton
                            variant="solid"
                            tone="neutral"
                            onClick={() => {
                                setInitialFormType('SATELLITE')
                                setIsAddingGoal(true)
                            }}
                            className="text-xs px-3 py-1 font-semibold cursor-pointer"
                        >
                            + Add Satellite
                        </DrawablyButton>
                    </div>

                    {/* Satellite Goals Grid */}
                    {satelliteGoals.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground border border-dashed border-border/50 rounded-xl bg-card/30">
                            <Satellite size={32} className="mx-auto mb-2 text-muted-foreground/40" />
                            <p className="text-xs font-medium">No satellite goals in {statusFilter} view</p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                                Add secondary interests, languages, reading, or wellness pursuits.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            {satelliteGoals.map(goal => (
                                <GoalCard
                                    key={goal.id}
                                    goal={goal}
                                    onComplete={handleComplete}
                                    onArchive={handleArchive}
                                    onReactivate={handleReactivate}
                                    onEdit={setEditingGoal}
                                    onSubTasksChange={fetchGoals}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Goal Form Modal */}
            {(isAddingGoal || editingGoal) && (
                <GoalForm
                    goal={editingGoal}
                    defaultType={initialFormType}
                    onClose={handleFormClose}
                    onSubmit={handleFormSubmit}
                />
            )}

            {/* Schedule Editor Modal */}
            {showScheduleEditor && (
                <ScheduleEditor
                    items={scheduleItems}
                    onClose={() => setShowScheduleEditor(false)}
                    onItemsChange={items => setScheduleItems(items)}
                />
            )}
        </div>
    )
}
