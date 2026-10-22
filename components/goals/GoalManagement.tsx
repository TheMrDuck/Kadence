'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Target, Satellite, Inbox } from 'lucide-react'
import { DrawablyButton } from 'drawably/react'
import { Goal, GoalWithSubGoals } from '@/types'
import GoalCard from './GoalCard'
import GoalForm from './GoalForm'

interface GoalManagementProps {
    initialGoals: GoalWithSubGoals[]
}

type FilterType = 'all' | 'core' | 'satellite'
type StatusFilter = 'active' | 'completed' | 'archived' | 'all'

export default function GoalManagement({ initialGoals }: GoalManagementProps) {
    const [goals, setGoals] = useState<GoalWithSubGoals[]>(initialGoals)
    const [isAddingGoal, setIsAddingGoal] = useState(false)
    const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
    const [typeFilter, setTypeFilter] = useState<FilterType>('all')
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
        } catch (error) {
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
        } catch (error) {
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
        if (typeFilter !== 'all' && (goal.type || '').toLowerCase() !== typeFilter) return false
        if (statusFilter !== 'all' && (goal.status || '').toLowerCase() !== statusFilter) return false
        return true
    })

    // Separate into core and satellite for display
    const coreGoals = filteredGoals.filter(g => g.type === 'CORE')
    const satelliteGoals = filteredGoals.filter(g => g.type === 'SATELLITE')

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                        <Target size={18} />
                    </div>
                    <div>
                        <h2 className="text-base font-semibold text-foreground">Active Objectives</h2>
                        <p className="text-muted-foreground text-xs mt-0.5">
                            {coreGoals.length} Core · {satelliteGoals.length} Satellite
                        </p>
                    </div>
                </div>

                <DrawablyButton
                    variant="solid"
                    onClick={() => setIsAddingGoal(true)}
                    className="text-xs px-3.5 py-1.5 font-semibold cursor-pointer"
                >
                    + Add Goal
                </DrawablyButton>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-2">
                <div className="flex bg-secondary rounded-lg p-1">
                    {(['all', 'core', 'satellite'] as FilterType[]).map(filter => (
                        <button
                            key={filter}
                            onClick={() => setTypeFilter(filter)}
                            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors
                                ${typeFilter === filter
                                    ? 'bg-background text-foreground shadow-resting'
                                    : 'text-muted-foreground hover:text-foreground'
                                }`}
                        >
                            {filter === 'all' ? 'All' : filter === 'core' ? <span className="inline-flex items-center gap-1"><Target size={14} /> Core</span> : <span className="inline-flex items-center gap-1"><Satellite size={14} /> Satellite</span>}
                        </button>
                    ))}
                </div>

                <div className="flex bg-secondary rounded-lg p-1">
                    {(['active', 'completed', 'archived'] as StatusFilter[]).map(filter => (
                        <button
                            key={filter}
                            onClick={() => setStatusFilter(filter)}
                            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors capitalize
                                ${statusFilter === filter
                                    ? 'bg-background text-foreground shadow-resting'
                                    : 'text-muted-foreground hover:text-foreground'
                                }`}
                        >
                            {filter}
                        </button>
                    ))}
                </div>
            </div>

            {/* Goal Form Modal */}
            {(isAddingGoal || editingGoal) && (
                <GoalForm
                    goal={editingGoal}
                    onClose={handleFormClose}
                    onSubmit={handleFormSubmit}
                />
            )}

            {/* Goals Grid */}
            {filteredGoals.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                    <Inbox size={48} className="mx-auto mb-4 text-muted-foreground/50" />
                    <p>No goals found with current filters</p>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Core Goals Section */}
                    {coreGoals.length > 0 && (
                        <div>
                            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2 uppercase tracking-wider">
                                Core Goals
                                <span className="text-xs font-normal text-muted-foreground normal-case tracking-normal">
                                    High priority, focused effort
                                </span>
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {coreGoals.map(goal => (
                                    <GoalCard
                                        key={goal.id}
                                        goal={goal}
                                        onComplete={handleComplete}
                                        onArchive={handleArchive}
                                        onReactivate={handleReactivate}
                                        onEdit={setEditingGoal}
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Satellite Goals Section */}
                    {satelliteGoals.length > 0 && (
                        <div>
                            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2 uppercase tracking-wider">
                                Satellite Goals
                                <span className="text-xs font-normal text-muted-foreground normal-case tracking-normal">
                                    Supporting your main journey
                                </span>
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {satelliteGoals.map(goal => (
                                    <GoalCard
                                        key={goal.id}
                                        goal={goal}
                                        onComplete={handleComplete}
                                        onArchive={handleArchive}
                                        onReactivate={handleReactivate}
                                        onEdit={setEditingGoal}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
