'use client'

import { Goal, GoalType, CognitiveLoad, GoalStatus, SubGoal } from '@/types'
import GoalShare from '../GoalShare'
import SubTasksSection from './SubTasksSection'
import { useState } from 'react'

interface GoalCardProps {
    goal: Goal & { subGoals?: SubGoal[] }
    onComplete?: (goalId: string) => void
    onArchive?: (goalId: string) => void
    onReactivate?: (goalId: string) => void
    onEdit?: (goal: Goal) => void
    showActions?: boolean
    onSubTasksChange?: () => void
}

const TYPE_STYLES: Record<GoalType, { bg: string; badge: string; icon: string }> = {
    CORE: {
        bg: 'hover:border-blue-500/50',
        badge: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30',
        icon: '🎯',
    },
    SATELLITE: {
        bg: 'hover:border-purple-500/50',
        badge: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30',
        icon: '🛰️',
    },
}

const LOAD_STYLES: Record<CognitiveLoad, { badge: string; label: string }> = {
    LIGHT: { badge: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/30', label: 'Light' },
    MEDIUM: { badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30', label: 'Medium' },
    HEAVY: { badge: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30', label: 'Heavy' },
}

const STATUS_STYLES: Record<GoalStatus, { opacity: string; label: string }> = {
    ACTIVE: { opacity: '', label: 'Active' },
    PAUSED: { opacity: 'opacity-60', label: 'Paused' },
    COMPLETED: { opacity: 'opacity-50', label: 'Completed' },
    ARCHIVED: { opacity: 'opacity-40', label: 'Archived' },
}

export default function GoalCard({ goal, onComplete, onArchive, onReactivate, onEdit, showActions = true, onSubTasksChange }: GoalCardProps) {
    const typeStyle = TYPE_STYLES[goal.type]
    const loadStyle = LOAD_STYLES[goal.cognitiveLoad]
    const statusStyle = STATUS_STYLES[goal.status]
    const [refreshKey, setRefreshKey] = useState(0)

    // Calculate progress percentage
    const progress = goal.targetValue
        ? Math.min((goal.progressValue / goal.targetValue) * 100, 100)
        : goal.progressValue

    const handleSubTasksChange = () => {
        setRefreshKey(prev => prev + 1)
        onSubTasksChange?.()
    }

    return (
        <div
            className={`bg-card journal-card-sketch journal-paper-shadow paper-grain relative overflow-hidden p-5 
                ${typeStyle.bg} ${statusStyle.opacity} hover:bg-card/95 transition-all duration-300 group`}
        >
            {/* Header */}
            <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-2">
                    <span className="text-2xl">{typeStyle.icon}</span>
                    <div>
                        <h3 className="font-semibold text-foreground text-lg">{goal.name}</h3>
                        {goal.category && (
                            <p className="text-muted-foreground text-sm">{goal.category}</p>
                        )}
                    </div>
                </div>

                {/* Session Count Badge */}
                {goal.totalSessionsCompleted > 0 && (
                    <div className="bg-background px-3 py-1 rounded-lg border border-border text-center">
                        <p className="text-primary font-bold text-lg">{goal.totalSessionsCompleted}</p>
                        <p className="text-muted-foreground text-xs">sessions</p>
                    </div>
                )}
            </div>

            {/* Description */}
            {goal.description && (
                <p className="text-muted-foreground text-sm mb-3 line-clamp-2">{goal.description}</p>
            )}

            {/* Badges */}
            <div className="flex flex-wrap gap-2 mb-4">
                <span className={`px-2 py-0.5 text-xs font-medium rounded-full border ${typeStyle.badge}`}>
                    {goal.type}
                </span>
                <span className={`px-2 py-0.5 text-xs font-medium rounded-full border ${loadStyle.badge}`}>
                    {loadStyle.label}
                </span>
                {goal.status !== 'ACTIVE' && (
                    <span className="px-2 py-0.5 text-xs font-medium rounded-full border bg-muted text-muted-foreground">
                        {statusStyle.label}
                    </span>
                )}
            </div>

            {/* Progress Bar (if tracking percentage or artifacts) */}
            {(goal.targetValue && goal.targetValue > 0) || (goal.totalModules && goal.totalModules > 0) ? (
                <div className="mb-4">
                    {/* Module Progress (if totalModules is set) */}
                    {goal.totalModules && goal.totalModules > 0 && goal.progressType === 'PERCENTAGE' ? (
                        <>
                            <div className="flex justify-between text-sm text-muted-foreground mb-1">
                                <span>Modules</span>
                                <span>{Math.round((goal.progressValue / 100) * goal.totalModules)} / {goal.totalModules}</span>
                            </div>
                            <div className="w-full bg-muted-foreground/20 rounded-full h-2.5 overflow-hidden mb-1">
                                <div
                                    className="ink-fill h-full rounded-full"
                                    style={{ width: `${Math.min(progress, 100)}%` }}
                                />
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="flex justify-between text-sm text-muted-foreground mb-1">
                                <span>Progress</span>
                                <span>
                                    {goal.progressType === 'ARTIFACTS'
                                        ? `${Math.round(goal.progressValue)} / ${goal.targetValue}`
                                        : `${Math.round(progress)}%`
                                    }
                                </span>
                            </div>
                            <div className="w-full bg-muted-foreground/20 rounded-full h-2.5 overflow-hidden">
                                <div
                                    className="ink-fill h-full rounded-full"
                                    style={{ width: `${Math.min(progress, 100)}%` }}
                                />
                            </div>
                        </>
                    )}
                    {/* Milestone markers */}
                    <div className="flex justify-between mt-1">
                        {[25, 50, 75, 100].map(milestone => {
                            const achieved = progress >= milestone
                            return (
                                <div
                                    key={milestone}
                                    className={`text-[10px] ${achieved ? 'text-primary font-bold' : 'text-muted-foreground/50'}`}
                                >
                                    {milestone}%
                                </div>
                            )
                        })}
                    </div>
                </div>
            ) : null}

            {/* Time estimate */}
            <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                <span className="flex items-center gap-1">
                    <span>⏱️</span>
                    {goal.estimatedMinutes} min
                </span>
                {goal.preferredDays?.length > 0 && (
                    <span className="flex items-center gap-1">
                        <span>📅</span>
                        {goal.preferredDays.slice(0, 3).map(d => d.slice(0, 3)).join(', ')}
                        {goal.preferredDays.length > 3 && '...'}
                    </span>
                )}
            </div>

            {/* Subtasks Section - Always show if subGoals exists so user can add new ones */}
            {goal.subGoals && (
                <SubTasksSection
                    key={refreshKey}
                    goalId={goal.id}
                    subGoals={goal.subGoals}
                    onSubTasksChange={handleSubTasksChange}
                />
            )}

            {/* Action Buttons */}
            {showActions && goal.status === 'ACTIVE' && (
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity mt-4 pt-4 border-t border-dashed border-border/40">
                    {onEdit && (
                        <button
                            onClick={() => onEdit(goal)}
                            className="flex-1 py-2 px-3 rounded-lg bg-secondary hover:bg-secondary/80 
                                text-foreground text-sm font-medium transition-all duration-200 sketchy btn-press"
                        >
                            ✏️ Edit
                        </button>
                    )}
                    {onComplete && (
                        <button
                            onClick={() => onComplete(goal.id)}
                            className="flex-1 py-2 px-3 rounded-lg bg-green-500/20 hover:bg-green-500/30 
                                text-green-600 dark:text-green-400 text-sm font-medium transition-all duration-200 sketchy btn-press"
                        >
                            ✓ Complete
                        </button>
                    )}
                    {onArchive && (
                        <button
                            onClick={() => onArchive(goal.id)}
                            className="py-2 px-3 rounded-lg bg-muted hover:bg-muted/80 
                                text-muted-foreground text-sm transition-all duration-200 sketchy btn-press"
                        >
                            📦
                        </button>
                    )}
                    <GoalShare goal={goal} />
                </div>
            )}
            {showActions && goal.status !== 'ACTIVE' && onReactivate && (
                <div className="flex gap-2 mt-4 pt-4 border-t border-dashed border-border/40">
                    <button
                        onClick={() => onReactivate(goal.id)}
                        className="flex-1 py-2 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 
                            text-amber-600 dark:text-amber-400 text-sm font-medium transition-all duration-200 sketchy btn-press"
                    >
                        🔄 Reactivate
                    </button>
                </div>
            )}
        </div>
    )
}
