'use client'

import { useState, useEffect } from 'react'
import { WeeklyPlanWithBlocks, DailyBlockWithGoal } from '@/types'
import PlanningWizard from './PlanningWizard'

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

export default function WeeklyPlanner({ initialPlan }: WeeklyPlannerProps) {
    const [plan, setPlan] = useState<WeeklyPlanWithBlocks | null>(initialPlan)
    const [isGenerating, setIsGenerating] = useState(false)
    const [showWizard, setShowWizard] = useState(false)
    const [markingComplete, setMarkingComplete] = useState<string | null>(null)

    // Get today's day name
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' })

    const fetchPlan = async () => {
        try {
            const response = await fetch('/api/weekly-plan?userId=default-user')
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
                <div className="bg-secondary/50 rounded-xl p-4 border border-border">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-muted-foreground text-sm">Weekly Progress</span>
                        <span className="text-foreground font-medium">{completionRate}%</span>
                    </div>
                    <div className="w-full bg-muted-foreground/20 rounded-full h-3 overflow-hidden">
                        <div
                            className="bg-gradient-to-r from-emerald-500 to-emerald-400 h-full rounded-full transition-all duration-500"
                            style={{ width: `${completionRate}%` }}
                        />
                    </div>
                    <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                        <span>{Math.round(completedMinutes / 60)}h completed</span>
                        <span>{Math.round(totalPlannedMinutes / 60)}h total</span>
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
                                className={`rounded-xl p-3 border-2 transition-all
                                    ${isToday
                                        ? 'bg-primary/10 border-primary/50 ring-2 ring-primary/20'
                                        : `bg-secondary/30 ${DAY_STYLES[day]}`
                                    }`}
                            >
                                {/* Day Header */}
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                        <span className={`font-semibold text-sm 
                                            ${isToday ? 'text-primary' : 'text-foreground'}`}
                                        >
                                            {day.slice(0, 3)}
                                        </span>
                                        {isToday && (
                                            <span className="text-xs bg-primary text-primary-foreground px-1.5 py-0.5 rounded">
                                                Today
                                            </span>
                                        )}
                                    </div>
                                    <span className="text-xs text-muted-foreground">
                                        {Math.round(dayMinutes / 60)}h
                                    </span>
                                </div>

                                {/* Day Blocks */}
                                <div className="space-y-2">
                                    {blocks.length === 0 ? (
                                        <div className="text-center py-4 text-muted-foreground text-xs">
                                            Rest day 🌿
                                        </div>
                                    ) : (
                                        blocks.map(block => (
                                            <div
                                                key={block.id}
                                                className={`p-2 rounded-lg text-sm transition-all
                                                    ${block.isCompleted
                                                        ? 'bg-emerald-500/20 text-emerald-400 line-through opacity-70'
                                                        : block.blockType === 'PRIMARY'
                                                            ? 'bg-background border border-primary/30'
                                                            : block.blockType === 'RECOVERY'
                                                                ? 'bg-background/50 border border-border'
                                                                : 'bg-background border border-border'
                                                    }`}
                                            >
                                                <div className="flex items-start justify-between gap-1">
                                                    <div className="flex-1 min-w-0">
                                                        <p className="font-medium truncate text-xs">
                                                            {block.goal?.name || 'Task'}
                                                        </p>
                                                        <p className="text-muted-foreground text-xs mt-0.5">
                                                            {block.plannedMinutes}m
                                                            {block.blockType === 'PRIMARY' && ' · Primary'}
                                                        </p>
                                                    </div>
                                                    {!block.isCompleted && (
                                                        <button
                                                            onClick={() => handleCompleteBlock(block.id)}
                                                            disabled={markingComplete === block.id}
                                                            className="p-1 text-muted-foreground hover:text-emerald-400 
                                                                transition-colors shrink-0"
                                                        >
                                                            {markingComplete === block.id ? '⏳' : '○'}
                                                        </button>
                                                    )}
                                                    {block.isCompleted && (
                                                        <span className="text-emerald-400">✓</span>
                                                    )}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>

                                {/* Day Progress */}
                                {blocks.length > 0 && (
                                    <div className="mt-2 text-xs text-muted-foreground text-center">
                                        {dayCompleted}/{blocks.length} done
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
