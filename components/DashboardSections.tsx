'use client'

import { useState, useEffect, ReactNode, Children, isValidElement } from 'react'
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
import { GripVertical, Lock, Unlock, X } from 'lucide-react'

const STORAGE_KEY = 'dashboard_section_order'

interface SortableSectionProps {
    id: string
    index: number
    children: ReactNode
    isLocked: boolean
}

function SortableSection({ id, index, children, isLocked }: SortableSectionProps) {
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
    }

    return (
        <div ref={setNodeRef} style={style} className={`${isDragging ? 'opacity-50 z-50' : ''}`}>
            {/* Drag handle - always visible when unlocked */}
            {!isLocked && (
                <span
                    {...attributes}
                    {...listeners}
                    className="inline-flex cursor-grab active:cursor-grabbing mr-1 text-muted-foreground hover:text-foreground align-top"
                    title="Drag to reorder"
                >
                    <GripVertical size={14} />
                </span>
            )}
            {children}
        </div>
    )
}

export default function DashboardSections({ children, titles }: { children: ReactNode | ReactNode[], titles: (string | undefined)[] }) {
    // Handle children - extract all children from wrapper or use array
    const childArray: ReactNode[] = []
    if (children) {
        if (Array.isArray(children)) {
            Children.forEach(children, (child) => {
                if (isValidElement(child)) {
                    // If it's a wrapper div with children inside, extract those
                    if ((child.props as { className?: string })?.className?.includes('grid')) {
                        Children.forEach(child.props.children, (innerChild) => {
                            if (isValidElement(innerChild)) {
                                childArray.push(innerChild)
                            }
                        })
                    } else {
                        childArray.push(child)
                    }
                }
            })
        } else if (isValidElement(children)) {
            childArray.push(children)
        }
    }
    const [isClient, setIsClient] = useState(false)
    const [isLocked, setIsLocked] = useState(true)
    const [order, setOrder] = useState<number[]>([])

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

    // Initialize order from localStorage or default
    useEffect(() => {
        if (!isClient) {
            setIsClient(true)
            return
        }
        
        const saved = localStorage.getItem(STORAGE_KEY)
        if (saved) {
            try {
                setOrder(JSON.parse(saved))
            } catch {
                setOrder(childArray.map((_: ReactNode, i: number) => i))
            }
        } else {
            setOrder(childArray.map((_: ReactNode, i: number) => i))
        }
    }, [isClient])

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event

        if (over && active.id !== over.id) {
            setOrder((items) => {
                const oldIndex = items.indexOf(Number(active.id))
                const newIndex = items.indexOf(Number(over.id))
                if (oldIndex === -1 || newIndex === -1) return items
                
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

    if (!isClient || order.length === 0) {
        return <>{children}</>
    }

    const sectionIds = order.map(String)

    return (
        <>
            {/* Floating toggle button */}
            <button
                onClick={() => setIsLocked(!isLocked)}
                className="fixed top-20 right-4 z-40 flex items-center gap-1 px-2 py-1 text-xs bg-muted text-muted-foreground rounded hover:bg-muted/80 md:right-8"
                title={isLocked ? 'Click to unlock reordering' : 'Click to lock'}
            >
                {isLocked ? <><Unlock size={12} /> Reorder</> : <><Lock size={12} /> Lock</>}
            </button>

            {/* Draggable sections */}
            <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
            >
                <SortableContext items={sectionIds} strategy={verticalListSortingStrategy}>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 md:gap-6">
                        {order.map((originalIndex, displayIndex) => (
                            <SortableSection
                                key={originalIndex}
                                id={String(originalIndex)}
                                index={displayIndex}
                                isLocked={isLocked}
                            >
                                {childArray[originalIndex]}
                            </SortableSection>
                        ))}
                    </div>
                </SortableContext>
            </DndContext>
        </>
    )
}