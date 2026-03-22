'use client'

import { useState, useEffect } from 'react'
import { WeeklyPlanWithBlocks, DailyBlockWithGoal } from '@/types'
import PlanningWizard from './PlanningWizard'
import confetti from 'canvas-confetti'

interface WeeklyPlannerProps {
    initialPlan: WeeklyPlanWithBlocks | null
}

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const DAY_STYLES: Record<string, string> = {
    Monday: 'border-blue-500/30',
    Tuesday: 'border-indigo-500/30',
    Wednesday: 'border-purple-500/30',
    Thursday: 'border-pink-500/30',
    Friday: 'border-amber-500/30',
    Saturday: 'border-emerald-500/30',
    Sunday: 'border-slate-500/30',
}

const DAY_COLORS: Record<string, string> = {
    Monday: 'from-blue-500/10 to-indigo-500/10',
    Tuesday: 'from-indigo-500/10 to-purple-500/10',
    Wednesday: 'from-purple-500/10 to-pink-500/10',
    Thursday: 'from-pink-500/10 to-rose-500/10',
    Friday: 'from-amber-500/10 to-orange-500/10',
    Saturday: 'from-emerald-500/10 to-teal-500/10',
    Sunday: 'from-slate-500/10 to-gray-500/10',
}

const BLOCK_TYPE_STYLES: Record<string, { bg: string; border: string; icon: string }> = {
    PRIMARY: { bg: 'bg-primary/10', border: 'border-primary/30', icon: '⭐' },
    SECONDARY: { bg: 'bg-secondary/50', border: 'border-border', icon: '📌' },
    RECOVERY: { bg: 'bg-green-500/10', border: 'border-green-500/30', icon: '🌿' },
}

export default function WeeklyPlanner({ initialPlan }: WeeklyPlannerProps) {
    const [plan, setPlan] = useState<WeeklyPlanWithBlocks | null>(initialPlan)
    const [isGenerating, setIsGenerating] = useState(false)
    const [showWizard, setShowWizard] = useState(false)
    const [markingComplete, setMarkingComplete] = useState<string | null>(null)
    const [hoveredBlock, setHoveredBlock] = useState<string | null>(null)

    // Get today's day name
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' })

    const fetchPlan = async () => {
        try {
            const response = await fetch('/api/weekly-plan')
            const data = await response.json()
            if (data.success && data.data) {
                setPlan(data.data)
            }
        } catch (error) {
            console.error('Error fetching plan:', error)
        }
    }

    const generatePlan = async (preferences: { timeAvailable: string; energy: string; minimumViable: boolean }) => {
        setIsGenerating(true)
        try {
            const response = await fetch('/api/weekly-plan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: 'default-user',
                    ...preferences,
                }),
            })
            const data = await response.json()
            if (data.success && data.data) {
                setPlan(data.data)
            }
        } catch (error) {
            console.error('Error generating plan:', error)
        } finally {
            setIsGenerating(false)
            setShowWizard(false)
        }
    }

    const handleCompleteBlock = async (blockId: string) => {
        setMarkingComplete(blockId)
        try {
            // Optimistic update
            setPlan(prev => {
                if (!prev) return prev
                return {
                    ...prev,
                    days: prev.days?.map(b =>
                        b.id === blockId ? { ...b, isCompleted: true } : b
                    ) || [],
                }
            })

            // Celebration!
            confetti({
                particleCount: 50,
                spread: 60,
                origin: { y: 0.7 },
                colors: ['#6366f1', '#10b981', '#f59e0b'],
            })

            // Use blocks API for proper completion
            const response = await fetch('/api/blocks', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ blockId, isCompleted: true }),
            })

            if (!response.ok) {
                // Revert on error
                await fetchPlan()
            }
        } catch (error) {
            console.error('Error completing block:', error)
            await fetchPlan()
        } finally {
            setMarkingComplete(null)
        }
    }

    // Group blocks by day
    const blocksByDay = DAYS_OF_WEEK.reduce((acc, day) => {
        acc[day] = plan?.days?.filter(b => b.dayOfWeek === day) || []
        return acc
    }, {} as Record<string, (DailyBlockWithGoal | any)[]>)

    // Calculate weekly stats
    const totalPlannedMinutes = plan?.days?.reduce((sum, b) => sum + b.plannedMinutes, 0) || 0
    const completedMinutes = plan?.days?.filter(b => b.isCompleted)
        .reduce((sum, b) => sum + (b.actualMinutes || b.plannedMinutes), 0) || 0
    const completionRate = totalPlannedMinutes > 0
        ? Math.round((completedMinutes / totalPlannedMinutes) * 100)
        : 0

    if (showWizard) {
        return (
            <PlanningWizard
                onGenerate={generatePlan}
                onCancel={() => setShowWizard(false)}
                isGenerating={isGenerating}
            />
        )
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                        <span className="text-3xl">📅</span>
                        Weekly Plan
                    </h2>
                    {plan && (
                        <p className="text-muted-foreground text-sm mt-1">
                            Week {plan.weekNumber} · {plan.plannedHours.toFixed(1)}h planned
                            {plan.isMinimumViable && (
                                <span className="ml-2 text-amber-500">(Minimum Viable)</span>
                            )}
                        </p>
                    )}
                </div>

                <button
                    onClick={() => setShowWizard(true)}
                    disabled={isGenerating}
                    className="bg-primary text-primary-foreground px-4 py-2 rounded-lg 
                        hover:bg-primary/90 transition-colors font-medium flex items-center gap-2
                        disabled:opacity-50"
                >
                    {isGenerating ? '⏳ Generating...' : plan ? '🔄 Regenerate' : '✨ Generate Week'}
                </button>
            </div>

            {/* Weekly Stats */}
            {plan && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-gradient-to-br from-primary/20 to-primary/5 rounded-xl p-4 border border-primary/20">
                        <div className="text-2xl mb-1">⚡</div>
                        <p className="text-2xl font-bold text-primary">{completionRate}%</p>
                        <p className="text-xs text-muted-foreground">Completion Rate</p>
                    </div>
                    <div className="bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 rounded-xl p-4 border border-emerald-500/20">
                        <div className="text-2xl mb-1">✅</div>
                        <p className="text-2xl font-bold text-emerald-500">{plan.days?.filter(b => b.isCompleted).length || 0}</p>
                        <p className="text-xs text-muted-foreground">Tasks Done</p>
                    </div>
                    <div className="bg-gradient-to-br from-amber-500/20 to-amber-500/5 rounded-xl p-4 border border-amber-500/20">
                        <div className="text-2xl mb-1">⏱️</div>
                        <p className="text-2xl font-bold text-amber-500">{Math.round(completedMinutes / 60)}h</p>
                        <p className="text-xs text-muted-foreground">Time Spent</p>
                    </div>
                    <div className="bg-gradient-to-br from-blue-500/20 to-blue-500/5 rounded-xl p-4 border border-blue-500/20">
                        <div className="text-2xl mb-1">🎯</div>
                        <p className="text-2xl font-bold text-blue-500">{plan.plannedHours.toFixed(0)}h</p>
                        <p className="text-xs text-muted-foreground">Planned</p>
                    </div>
                </div>
            )}

            {/* No plan message */}
            {!plan && (
                <div className="text-center py-16 bg-secondary/30 rounded-2xl border border-dashed border-border">
                    <p className="text-5xl mb-4">🗓️</p>
                    <h3 className="text-xl font-semibold text-foreground mb-2">
                        No Plan for This Week
                    </h3>
                    <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                        Answer 3 quick questions and let the planner create your personalized week.
                    </p>
                    <button
                        onClick={() => setShowWizard(true)}
                        className="bg-primary text-primary-foreground px-6 py-3 rounded-xl 
                            font-semibold hover:bg-primary/90 transition-colors text-lg"
                    >
                        ✨ Create My Week
                    </button>
                </div>
            )}

            {/* Weekly Grid */}
            {plan && (
                <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
                    {DAYS_OF_WEEK.map(day => {
                        const blocks = blocksByDay[day]
                        const isToday = day === today
                        const dayMinutes = blocks.reduce((sum, b) => sum + b.plannedMinutes, 0)
                        const dayCompleted = blocks.filter(b => b.isCompleted).length

                        return (
                            <div
                                key={day}
                                className={`rounded-xl p-3 border-2 transition-all bg-gradient-to-br ${isToday
                                        ? 'bg-primary/10 border-primary/50 ring-2 ring-primary/20'
                                        : `bg-secondary/30 ${DAY_STYLES[day]}`
                                    }`}
                            >
                                {/* Day Header */}
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                        <span className={`font-bold text-sm 
                                            ${isToday ? 'text-primary' : 'text-foreground'}`}
                                        >
                                            {day.slice(0, 3)}
                                        </span>
                                        {isToday && (
                                            <span className="text-xs bg-primary text-primary-foreground px-1.5 py-0.5 rounded animate-pulse">
                                                Today
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-muted-foreground">
                                            {Math.round(dayMinutes / 60)}h
                                        </span>
                                    </div>
                                </div>

                                {/* Day Progress Bar */}
                                {blocks.length > 0 && (
                                    <div className="mb-2">
                                        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                                            <div 
                                                className={`h-full rounded-full transition-all duration-500 ${
                                                    dayCompleted === blocks.length 
                                                        ? 'bg-emerald-500' 
                                                        : dayCompleted > 0 
                                                            ? 'bg-primary' 
                                                            : 'bg-muted-foreground/30'
                                                }`}
                                                style={{ width: `${(dayCompleted / blocks.length) * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Day Blocks */}
                                <div className="space-y-2">
                                    {blocks.length === 0 ? (
                                        <div className="text-center py-4 text-emerald-400 text-xs">
                                            <span className="text-lg">🌿</span>
                                            <p className="mt-1">Rest day</p>
                                        </div>
                                    ) : (
                                        blocks.map(block => (
                                            <div
                                                key={block.id}
                                                onMouseEnter={() => setHoveredBlock(block.id)}
                                                onMouseLeave={() => setHoveredBlock(null)}
                                                className={`relative p-2 rounded-lg text-sm transition-all cursor-pointer
                                                    ${block.isCompleted
                                                        ? 'bg-emerald-500/20 text-emerald-400 opacity-80'
                                                        : block.blockType === 'PRIMARY'
                                                            ? 'bg-primary/10 border border-primary/30 hover:bg-primary/20'
                                                            : 'bg-background/80 border border-border hover:bg-background hover:border-primary/30'
                                                    }`}
                                            >
                                                {/* Block Type Badge */}
                                                <div className="absolute -top-1 -right-1">
                                                    <span className="text-xs">
                                                        {BLOCK_TYPE_STYLES[block.blockType || 'SECONDARY']?.icon || '📌'}
                                                    </span>
                                                </div>

                                                <div className="flex items-start justify-between gap-1">
                                                    <div className="flex-1 min-w-0">
                                                        <p className={`font-medium truncate text-xs ${block.isCompleted ? 'line-through' : ''}`}>
                                                            {block.goal?.name || 'Task'}
                                                        </p>
                                                        <div className="flex items-center gap-1 mt-0.5">
                                                            <span className="text-muted-foreground text-[10px]">
                                                                {block.plannedMinutes}m
                                                            </span>
                                                            {block.blockType === 'PRIMARY' && (
                                                                <span className="text-[10px] text-primary font-medium">⭐</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                    {!block.isCompleted && (
                                                        <button
                                                            onClick={() => handleCompleteBlock(block.id)}
                                                            disabled={markingComplete === block.id}
                                                            className={`p-1 rounded transition-all shrink-0
                                                                ${hoveredBlock === block.id 
                                                                    ? 'bg-primary/20 text-emerald-400' 
                                                                    : 'text-muted-foreground'
                                                                }`}
                                                        >
                                                            {markingComplete === block.id ? (
                                                                <span className="animate-spin">⏳</span>
                                                            ) : (
                                                                <span className="text-lg">○</span>
                                                            )}
                                                        </button>
                                                    )}
                                                    {block.isCompleted && (
                                                        <span className="text-emerald-400 text-lg">✓</span>
                                                    )}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>

                                {/* Day Completion Status */}
                                {blocks.length > 0 && (
                                    <div className="mt-2 pt-2 border-t border-border/50 text-center">
                                        <span className={`text-xs font-medium ${
                                            dayCompleted === blocks.length 
                                                ? 'text-emerald-400' 
                                                : 'text-muted-foreground'
                                        }`}>
                                            {dayCompleted === blocks.length 
                                                ? '🎉 All done!' 
                                                : `${dayCompleted}/${blocks.length} completed`
                                            }
                                        </span>
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
