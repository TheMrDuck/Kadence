'use client'

import { useState } from 'react'
import Link from 'next/link'
import confetti from 'canvas-confetti'

interface DailyBlock {
    id: string
    goalId: string | null
    plannedMinutes: number
    blockType: string
    isCompleted: boolean
    goal?: {
        id: string
        name: string
        type: string
        cognitiveLoad: string
    } | null
}

interface TodaysFocusProps {
    initialBlocks: DailyBlock[]
}

export default function TodaysFocus({ initialBlocks }: TodaysFocusProps) {
    const [blocks, setBlocks] = useState<DailyBlock[]>(initialBlocks)
    const [completing, setCompleting] = useState<string | null>(null)

    const completedCount = blocks.filter(b => b.isCompleted).length
    const totalMinutes = blocks.reduce((sum, b) => sum + b.plannedMinutes, 0)
    const completedMinutes = blocks.filter(b => b.isCompleted).reduce((sum, b) => sum + b.plannedMinutes, 0)
    const progress = totalMinutes > 0 ? Math.round((completedMinutes / totalMinutes) * 100) : 0

    const handleComplete = async (blockId: string) => {
        setCompleting(blockId)
        try {
            const response = await fetch('/api/blocks', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ blockId, isCompleted: true }),
            })

            if (response.ok) {
                // Optimistic update
                setBlocks(prev => prev.map(b =>
                    b.id === blockId ? { ...b, isCompleted: true } : b
                ))

                // Celebration!
                confetti({
                    particleCount: 80,
                    spread: 70,
                    origin: { y: 0.6 },
                })
            }
        } catch (error) {
            console.error('Error completing block:', error)
        } finally {
            setCompleting(null)
        }
    }

    const handleUndo = async (blockId: string) => {
        setCompleting(blockId)
        try {
            const response = await fetch('/api/blocks', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ blockId, isCompleted: false }),
            })

            if (response.ok) {
                setBlocks(prev => prev.map(b =>
                    b.id === blockId ? { ...b, isCompleted: false } : b
                ))
            }
        } catch (error) {
            console.error('Error undoing block:', error)
        } finally {
            setCompleting(null)
        }
    }

    return (
        <div className="bg-gradient-to-br from-primary/10 to-secondary/30 rounded-2xl p-6 border border-primary/20">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                <div>
                    <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                        <span className="text-2xl">🎯</span>
                        Today&apos;s Focus
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        {blocks.length > 0
                            ? `${completedCount}/${blocks.length} completed · ${Math.round(completedMinutes / 60)}h of ${Math.round(totalMinutes / 60)}h`
                            : 'No blocks scheduled for today'
                        }
                    </p>
                </div>

                <div className="flex gap-2">
                    <Link
                        href="/week"
                        className="bg-secondary text-foreground px-4 py-2 rounded-lg 
                            hover:bg-secondary/80 transition-colors font-medium text-sm"
                    >
                        📅 View Week
                    </Link>
                    <Link
                        href="/goals"
                        className="bg-primary text-primary-foreground px-4 py-2 rounded-lg 
                            hover:bg-primary/90 transition-colors font-medium text-sm"
                    >
                        🚀 Manage Goals
                    </Link>
                </div>
            </div>

            {/* Progress Bar */}
            {blocks.length > 0 && (
                <div className="mb-4">
                    <div className="w-full bg-muted-foreground/20 rounded-full h-2 overflow-hidden">
                        <div
                            className="bg-gradient-to-r from-emerald-500 to-emerald-400 h-full rounded-full transition-all duration-500"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                </div>
            )}

            {/* Today's Blocks */}
            {blocks.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {blocks.map((block) => (
                        <div
                            key={block.id}
                            className={`p-4 rounded-xl border transition-all group
                                ${block.isCompleted
                                    ? 'bg-emerald-500/10 border-emerald-500/30'
                                    : block.blockType === 'PRIMARY'
                                        ? 'bg-background border-primary/30 hover:border-primary/60'
                                        : 'bg-background/80 border-border hover:border-primary/30'
                                }`}
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex-1 min-w-0">
                                    <p className={`font-medium truncate ${block.isCompleted ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                                        {block.goal?.name || 'Task'}
                                    </p>
                                    <p className="text-muted-foreground text-sm mt-1">
                                        {block.plannedMinutes} min
                                        {block.blockType === 'PRIMARY' && (
                                            <span className="text-primary ml-2">● Primary</span>
                                        )}
                                        {block.goal?.cognitiveLoad === 'HEAVY' && (
                                            <span className="text-amber-500 ml-2">🧠 Heavy</span>
                                        )}
                                    </p>
                                </div>

                                {/* Completion Button */}
                                {block.isCompleted ? (
                                    <button
                                        onClick={() => handleUndo(block.id)}
                                        disabled={completing === block.id}
                                        className="text-emerald-500 hover:text-muted-foreground 
                                            transition-colors text-xl p-1"
                                        title="Undo completion"
                                    >
                                        {completing === block.id ? '⏳' : '✓'}
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => handleComplete(block.id)}
                                        disabled={completing === block.id}
                                        className="text-muted-foreground hover:text-emerald-500 
                                            transition-colors text-xl p-1 
                                            opacity-50 group-hover:opacity-100"
                                        title="Mark as complete"
                                    >
                                        {completing === block.id ? '⏳' : '○'}
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="text-center py-6 text-muted-foreground">
                    <p className="text-3xl mb-2">📝</p>
                    <p>No plan for today. <Link href="/week" className="text-primary hover:underline">Create a weekly plan</Link> to get started!</p>
                </div>
            )}

            {/* All Done Message */}
            {blocks.length > 0 && completedCount === blocks.length && (
                <div className="mt-4 text-center py-4 bg-emerald-500/20 rounded-xl border border-emerald-500/30">
                    <p className="text-2xl mb-1">🎉</p>
                    <p className="text-emerald-400 font-semibold">All done for today!</p>
                    <p className="text-muted-foreground text-sm">Great work! Rest and recharge.</p>
                </div>
            )}
        </div>
    )
}
