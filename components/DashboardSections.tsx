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
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Lock, Unlock } from 'lucide-react'

interface DashboardSectionsProps {
    children: React.ReactNode
    titles: (string | undefined)[]
}

const STORAGE_KEY = 'dashboard_section_order'

interface SortableWrapperProps {
    children: React.ReactNode
    isLocked: boolean
}

function SortableWrapper({ children, isLocked }: SortableWrapperProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: 'dashboard-grid', disabled: isLocked })

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    }

    return (
        <div ref={setNodeRef} style={style} className={isDragging ? 'opacity-50 z-50' : ''}>
            {isLocked ? (
                children
            ) : (
                <div className="relative">
                    {/* Drag handle - always visible when unlocked */}
                    <span
                        {...attributes}
                        {...listeners}
                        className="absolute left-0 top-2 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground z-10"
                        title="Drag to reorder"
                    >
                        <GripVertical size={16} />
                    </span>
                    <div className="pl-6">{children}</div>
                </div>
            )}
        </div>
    )
}

export default function DashboardSections({ children, titles }: DashboardSectionsProps) {
    const [isClient, setIsClient] = useState(false)
    const [isLocked, setIsLocked] = useState(true)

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
        // Handle drag end if needed
    }

    if (!isClient) {
        return <>{children}</>
    }

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
        >
            <SortableContext items={['dashboard-grid']}>
                <SortableWrapper isLocked={isLocked}>
                    {/* Floating toggle button */}
                    <button
                        onClick={() => setIsLocked(!isLocked)}
                        className="fixed top-20 right-4 z-40 flex items-center gap-1 px-2 py-1 text-xs bg-muted text-muted-foreground rounded hover:bg-muted/80 md:right-8"
                        title={isLocked ? 'Click to unlock reordering' : 'Click to lock'}
                    >
                        {isLocked ? <><Unlock size={12} /> Reorder</> : <><Lock size={12} /> Lock</>}
                    </button>

                    {children}
                </SortableWrapper>
            </SortableContext>
        </DndContext>
    )
}