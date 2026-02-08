'use client'

import { useState, useEffect } from 'react'
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd'
import { toast } from 'sonner'

interface DailyBlock {
    id: string
    goalId: string
    date: string
    order: number
    plannedMinutes: number
    isCompleted: boolean
    goal?: {
        id: string
        name: string
        type: string
    }
}

interface DraggableBlockListProps {
    blocks: DailyBlock[]
    onReorder: (blocks: DailyBlock[]) => void
    onComplete?: (blockId: string) => void
}

export default function DraggableBlockList({ blocks, onReorder, onComplete }: DraggableBlockListProps) {
    const [items, setItems] = useState(blocks)

    useEffect(() => {
        setItems(blocks)
    }, [blocks])

    const handleDragEnd = async (result: DropResult) => {
        if (!result.destination) return

        const sourceIndex = result.source.index
        const destIndex = result.destination.index

        if (sourceIndex === destIndex) return

        // Reorder items
        const newItems = Array.from(items)
        const [removed] = newItems.splice(sourceIndex, 1)
        newItems.splice(destIndex, 0, removed)

        // Update order values
        const reorderedItems = newItems.map((item, index) => ({
            ...item,
            order: index,
        }))

        setItems(reorderedItems)
        onReorder(reorderedItems)

        // Persist to server
        try {
            await fetch('/api/blocks/reorder', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    blocks: reorderedItems.map(b => ({ id: b.id, order: b.order })),
                }),
            })
            toast.success('Block order updated')
        } catch {
            toast.error('Failed to save order')
        }
    }

    return (
        <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="blocks">
                {(provided, snapshot) => (
                    <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={`space-y-2 p-2 rounded-xl transition-colors ${snapshot.isDraggingOver ? 'bg-primary/5' : ''
                            }`}
                    >
                        {items.map((block, index) => (
                            <Draggable key={block.id} draggableId={block.id} index={index}>
                                {(provided, snapshot) => (
                                    <div
                                        ref={provided.innerRef}
                                        {...provided.draggableProps}
                                        className={`p-4 rounded-xl border transition-all
                                            ${snapshot.isDragging
                                                ? 'shadow-lg ring-2 ring-primary bg-background'
                                                : 'bg-card border-border hover:border-primary/30'
                                            }
                                            ${block.isCompleted ? 'opacity-60' : ''}
                                        `}
                                    >
                                        <div className="flex items-center gap-3">
                                            {/* Drag Handle */}
                                            <div
                                                {...provided.dragHandleProps}
                                                className="cursor-grab active:cursor-grabbing p-1 rounded hover:bg-secondary"
                                            >
                                                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className="text-muted-foreground">
                                                    <path d="M4 4h2v2H4V4zm6 0h2v2h-2V4zM4 7h2v2H4V7zm6 0h2v2h-2V7zm-6 3h2v2H4v-2zm6 0h2v2h-2v-2z" />
                                                </svg>
                                            </div>

                                            {/* Block Content */}
                                            <div className="flex-1 min-w-0">
                                                <p className={`font-medium truncate ${block.isCompleted ? 'line-through text-muted-foreground' : ''
                                                    }`}>
                                                    {block.goal?.name || 'Task'}
                                                </p>
                                                <p className="text-sm text-muted-foreground">
                                                    {block.plannedMinutes} min
                                                    {block.goal?.type === 'CORE' && (
                                                        <span className="ml-2 text-primary">● Core</span>
                                                    )}
                                                </p>
                                            </div>

                                            {/* Complete Button */}
                                            {onComplete && !block.isCompleted && (
                                                <button
                                                    onClick={() => onComplete(block.id)}
                                                    className="p-2 text-muted-foreground hover:text-emerald-500 transition-colors"
                                                >
                                                    ○
                                                </button>
                                            )}
                                            {block.isCompleted && (
                                                <span className="text-emerald-500">✓</span>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </Draggable>
                        ))}
                        {provided.placeholder}
                    </div>
                )}
            </Droppable>
        </DragDropContext>
    )
}
