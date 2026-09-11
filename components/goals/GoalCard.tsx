'use client'

import { Goal, GoalType, CognitiveLoad, GoalStatus, SubGoal } from '@/types'
import GoalShare from '../GoalShare'
import SubTasksSection from './SubTasksSection'
import { useState, memo } from 'react'
import { Target, Satellite, Clock, Calendar, Pencil, CheckCircle2, Archive, RotateCcw } from 'lucide-react'

interface GoalCardProps {
    goal: Goal & { subGoals?: SubGoal[] }
    onComplete?: (goalId: string) => void
    onArchive?: (goalId: string) => void
    onReactivate?: (goalId: string) => void
    onEdit?: (goal: Goal) => void
    showActions?: boolean
    onSubTasksChange?: () => void
}

const TYPE_CONFIG: Record<GoalType, {
    cardBg: string
    accentBorder: string
    accentText: string
    badgeBg: string
    badgeText: string
    icon: typeof Target
}> = {
    CORE: {
        cardBg: 'bg-card',
        accentBorder: 'border-l-primary',
        accentText: 'text-primary',
        badgeBg: 'bg-primary/10',
        badgeText: 'text-primary',
        icon: Target,
    },
    SATELLITE: {
        cardBg: 'bg-card',
        accentBorder: 'border-l-verdigris',
        accentText: 'text-verdigris',
        badgeBg: 'bg-verdigris/10',
        badgeText: 'text-verdigris',
        icon: Satellite,
    },
}

const LOAD_CONFIG: Record<CognitiveLoad, { dot: string; label: string }> = {
    LIGHT: { dot: 'bg-verdigris', label: 'Light' },
    MEDIUM: { dot: 'bg-ochre', label: 'Medium' },
    HEAVY: { dot: 'bg-ochre', label: 'Heavy' },
}

const STATUS_CONFIG: Record<GoalStatus, { opacity: string; label: string }> = {
    ACTIVE: { opacity: '', label: 'Active' },
    PAUSED: { opacity: 'opacity-50', label: 'Paused' },
    COMPLETED: { opacity: 'opacity-40', label: 'Completed' },
    ARCHIVED: { opacity: 'opacity-30', label: 'Archived' },
}

const GoalCard = memo(function GoalCard({ goal, onComplete, onArchive, onReactivate, onEdit, showActions = true, onSubTasksChange }: GoalCardProps) {
    const typeConfig = TYPE_CONFIG[goal.type]
    const loadConfig = LOAD_CONFIG[goal.cognitiveLoad]
    const statusConfig = STATUS_CONFIG[goal.status]
    const TypeIcon = typeConfig.icon
    const [refreshKey, setRefreshKey] = useState(0)

    const handleSubTasksChange = () => {
        setRefreshKey(prev => prev + 1)
        onSubTasksChange?.()
    }

    const formatTime = (minutes: number) => {
        const h = Math.floor(minutes / 60)
        const m = minutes % 60
        if (h === 0) return `${m}m`
        if (m === 0) return `${h}h`
        return `${h}h ${m}m`
    }

    return (
        <div
            className={`
                journal-card border-l-2 ${typeConfig.accentBorder}
                p-5 relative group
                transition-[colors,shadow] duration-200 ease-out
                ${statusConfig.opacity}
            `}
        >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-start gap-3 min-w-0">
                    <div className={`mt-0.5 p-1.5 rounded-lg ${typeConfig.badgeBg}`}>
                        <TypeIcon size={16} className={typeConfig.accentText} />
                    </div>
                    <div className="min-w-0">
                        <h3 className="font-semibold text-foreground text-[15px] leading-snug truncate">{goal.name}</h3>
                        {goal.category && (
                            <p className="text-muted-foreground text-xs mt-0.5">{goal.category}</p>
                        )}
                    </div>
                </div>

                {goal.totalSessionsCompleted > 0 && (
                    <div className="text-right shrink-0">
                        <p className={`font-bold text-xl leading-none tabular-nums ${typeConfig.accentText}`}>
                            {goal.totalSessionsCompleted}
                        </p>
                        <p className="text-[10px] md:text-sm text-muted-foreground mt-0.5 uppercase tracking-wider">
                            sessions
                        </p>
                    </div>
                )}
            </div>

            {goal.description && (
                <p className="text-muted-foreground text-xs leading-relaxed mb-3 line-clamp-2">
                    {goal.description}
                </p>
            )}

            {/* Badges */}
            <div className="flex flex-wrap gap-1.5 mb-4">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] md:text-sm font-semibold uppercase tracking-wider rounded-full ${typeConfig.badgeBg} ${typeConfig.badgeText}`}>
                    {goal.type}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] md:text-sm font-medium rounded-full bg-foreground/5 text-muted-foreground">
                    <span className={`w-1.5 h-1.5 rounded-full ${loadConfig.dot}`} />
                    {loadConfig.label}
                </span>
                {goal.status !== 'ACTIVE' && (
                    <span className="px-2 py-0.5 text-[10px] md:text-sm font-medium rounded-full bg-foreground/5 text-muted-foreground">
                        {statusConfig.label}
                    </span>
                )}
                {goal.deadline && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] md:text-sm font-medium rounded-full bg-ochre/10 text-ochre">
                        <Calendar size={9} />
                        {new Date(goal.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                )}
            </div>

            {/* Stats Row */}
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                    <Clock size={12} className="opacity-50" />
                    {goal.totalMinutes ? formatTime(goal.totalMinutes) : '0m'} invested
                </span>
                {goal.preferredDays?.length > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                        <Calendar size={12} className="opacity-50" />
                        {goal.preferredDays.slice(0, 3).map(d => d.slice(0, 3)).join(', ')}
                        {goal.preferredDays.length > 3 && '...'}
                    </span>
                )}
            </div>

            {/* Subtasks */}
            {goal.subGoals && (
                <div className="mt-4 pt-3 border-t border-foreground/5">
                    <SubTasksSection
                        key={refreshKey}
                        goalId={goal.id}
                        subGoals={goal.subGoals}
                        onSubTasksChange={handleSubTasksChange}
                    />
                </div>
            )}

            {/* Actions */}
            {showActions && goal.status === 'ACTIVE' && (
                <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-foreground/5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    {onEdit && (
                        <button
                            onClick={() => onEdit(goal)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg
                                bg-foreground/5 hover:bg-foreground/10 text-foreground/70 hover:text-foreground
                                text-xs font-medium transition-[colors,transform] duration-150 active:scale-[0.97]"
                        >
                            <Pencil size={12} />
                            Edit
                        </button>
                    )}
                    {onComplete && (
                        <button
                            onClick={() => onComplete(goal.id)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg
                                bg-verdigris/10 hover:bg-verdigris/20 text-verdigris
                                text-xs font-medium transition-[colors,transform] duration-150 active:scale-[0.97]"
                        >
                            <CheckCircle2 size={12} />
                            Complete
                        </button>
                    )}
                    {onArchive && (
                        <button
                            onClick={() => onArchive(goal.id)}
                            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg
                                bg-foreground/5 hover:bg-foreground/10 text-muted-foreground
                                text-xs font-medium transition-[colors,transform] duration-150 active:scale-[0.97]"
                            aria-label="Archive goal"
                        >
                            <Archive size={12} />
                        </button>
                    )}
                    <GoalShare goal={goal} />
                </div>
            )}
            {showActions && goal.status !== 'ACTIVE' && onReactivate && (
                <div className="flex gap-2 mt-4 pt-3 border-t border-foreground/5">
                    <button
                        onClick={() => onReactivate(goal.id)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg
                            bg-ochre/10 hover:bg-ochre/20 text-ochre
                            text-xs font-medium transition-[colors,transform] duration-150 active:scale-[0.97]"
                    >
                        <RotateCcw size={12} />
                        Reactivate
                    </button>
                </div>
            )}
        </div>
    )
})

export default GoalCard
