'use client'

import { useState, useEffect } from 'react'
import {
    DndContext,
    closestCenter,
    PointerSensor,
    KeyboardSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from '@dnd-kit/core'
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Lock, Unlock } from 'lucide-react'

interface DashboardSectionsProps {
    children: React.ReactNode[]
    titles: (string | undefined)[]
}

const STORAGE_KEY = 'dashboard_section_order'

interface SortableItemProps {
    id: string
    children: React.ReactNode
    isLocked: boolean
}

function SortableItem({ id, children, isLocked }: SortableItemProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id, disabled: isLocked })

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    }

    return (
        <div ref={setNodeRef} style={style} className={isDragging ? 'z-50 relative' : 'relative'}>
            {/* Small drag handle - only when unlocked */}
            {!isLocked && (
                <div
                    {...attributes}
                    {...listeners}
                    className="absolute left-0 top-2 cursor-grab active:cursor-grabbing p-1 text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity z-10"
                    title="Drag to reorder"
                >
                    <GripVertical size={16} />
                </div>
            )}
            <div className={!isLocked ? 'pl-6' : ''}>
                {children}
            </div>
        </div>
    )
}

export default function DashboardSections({ children, titles }: DashboardSectionsProps) {
    const [isClient, setIsClient] = useState(false)
    const [isLocked, setIsLocked] = useState(true)
    const [order, setOrder] = useState<number[]>(() => {
        if (typeof window === 'undefined') return children.map((_, i) => i)
        const saved = localStorage.getItem(STORAGE_KEY)
        if (saved) {
            try {
                return JSON.parse(saved)
            } catch {
                return children.map((_, i) => i)
            }
        }
        return children.map((_, i) => i)
    })

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    )

    useEffect(() => {
        setIsClient(true)
    }, [])

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event

        if (over && active.id !== over.id) {
            setOrder((items: number[]) => {
                const oldIndex = items.indexOf(Number(active.id))
                const newIndex = items.indexOf(Number(over.id))
                const newOrder = arrayMove(items, oldIndex, newIndex)

                try {
                    localStorage.setItem(STORAGE_KEY, JSON.stringify(newOrder))
                } catch (e) {
                    console.error('Failed to save order:', e)
                }

                return newOrder
            })
        }
    }

    const resetOrder = () => {
        const defaultOrder = children.map((_, i) => i)
        setOrder(defaultOrder)
        try {
            localStorage.removeItem(STORAGE_KEY)
        } catch (e) {
            console.error('Failed to reset:', e)
        }
    }

    const sectionIds: string[] = order.map((_, i) => String(i))

    if (!isClient) {
        return (
            <div className="space-y-6">
                {children}
            </div>
        )
    }

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
        >
            <SortableContext items={sectionIds}>
                <div className="space-y-6 group">
                    {/* Lock/Unlock Toggle */}
                    <div className="flex justify-end mb-2">
                        {isLocked ? (
                            <button
                                onClick={() => setIsLocked(false)}
                                className="flex items-center gap-2 px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
                            >
                                <Unlock size={14} />
                                Reorder Sections
                            </button>
                        ) : (
                            <div className="flex gap-2">
                                <button
                                    onClick={resetOrder}
                                    className="px-3 py-1.5 text-sm bg-muted text-muted-foreground rounded-lg hover:bg-muted/80"
                                >
                                    Reset
                                </button>
                                <button
                                    onClick={() => setIsLocked(true)}
                                    className="flex items-center gap-2 px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
                                >
                                    <Lock size={14} />
                                    Lock
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Render sections */}
                    {order.map((originalIndex) => (
                        <SortableItem
                            key={originalIndex}
                            id={String(originalIndex)}
                            isLocked={isLocked}
                        >
                            {children[originalIndex]}
                        </SortableItem>
                    ))}
                </div>
            </SortableContext>
        </DndContext>
    )
}