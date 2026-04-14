'use client'

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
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
    verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, X } from 'lucide-react'

interface SortableSectionProps {
    id: string
    children: React.ReactNode
    title?: string
}

function SortableSection({ id, children, title }: SortableSectionProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id })

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    }

    return (
        <div ref={setNodeRef} style={style} className={`relative ${isDragging ? 'z-50' : ''}`}>
            {title && (
                <div className="flex items-center gap-2 mb-2">
                    <button
                        {...attributes}
                        {...listeners}
                        className="cursor-grab active:cursor-grabbing p-1 text-muted-foreground hover:text-foreground"
                        title="Drag to reorder"
                    >
                        <GripVertical size={16} />
                    </button>
                    <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                        {title}
                    </h2>
                </div>
            )}
            {children}
        </div>
    )
}

interface DashboardSectionsProps {
    children: React.ReactNode[]
    titles: (string | undefined)[]
}

const STORAGE_KEY = 'dashboard_section_order'

export default function DashboardSections({ children, titles }: DashboardSectionsProps) {
    const [isClient, setIsClient] = useState(false)
    const [isEditing, setIsEditing] = useState(false)
    const [mounted, setMounted] = useState(false)

    // Initialize order from localStorage or use default
    const [order, setOrder] = useState(() => {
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

    useEffect(() => {
        setMounted(true)
        setIsClient(true)
    }, [])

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

    // Handle drag end
    function handleDragEnd(event: DragEndEvent) {
        const { active, over } = event

        if (over && active.id !== over.id) {
            setOrder((items: number[]) => {
                const oldIndex = items.indexOf(Number(active.id))
                const newIndex = items.indexOf(Number(over.id))
                const newOrder = arrayMove(items, oldIndex, newIndex)
                
                // Save to localStorage
                try {
                    localStorage.setItem(STORAGE_KEY, JSON.stringify(newOrder))
                } catch (e) {
                    console.error('Failed to save order:', e)
                }
                
                return newOrder
            })
        }
    }

    // Reset to default order
    function handleReset() {
        const defaultOrder = children.map((_, i) => i)
        setOrder(defaultOrder)
        try {
            localStorage.removeItem(STORAGE_KEY)
        } catch (e) {
            console.error('Failed to reset:', e)
        }
    }

    const sectionIds: string[] = order.map((n: number, i: number) => String(i))

    if (!mounted || !isClient) {
        // Render default order during SSR
        return (
            <div className="space-y-6">
                {children}
            </div>
        )
    }

    return (
        <>
            {/* Edit Mode Toggle */}
            <div className="flex justify-end mb-4">
                {isEditing ? (
                    <div className="flex gap-2">
                        <button
                            onClick={handleReset}
                            className="px-3 py-1.5 text-sm bg-muted text-muted-foreground rounded-lg hover:bg-muted/80"
                        >
                            Reset Order
                        </button>
                        <button
                            onClick={() => setIsEditing(false)}
                            className="px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
                        >
                            Done
                        </button>
                    </div>
                ) : (
                    <button
                        onClick={() => setIsEditing(true)}
                        className="px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
                    >
                        Reorder Sections
                    </button>
                )}
            </div>

            {isEditing ? (
                <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                >
                    <SortableContext
                        items={sectionIds}
                        strategy={verticalListSortingStrategy}
                    >
                        <div className="space-y-6">
                            {order.map((idx: number) => (
                                <SortableSection
                                    key={String(idx)}
                                    id={String(idx)}
                                    title={titles[idx]}
                                >
                                    {children[idx]}
                                </SortableSection>
                            ))}
                        </div>
                    </SortableContext>
                </DndContext>
            ) : (
                <div className="space-y-6">
                    {order.map((idx: number) => (
                        <div key={idx}>
                            {children[idx]}
                        </div>
                    ))}
                </div>
            )}
        </>
    )
}