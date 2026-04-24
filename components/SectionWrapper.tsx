'use client'

import { ReactNode, useEffect, useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import ErrorBoundary from './ErrorBoundary'
import { GripVertical } from 'lucide-react'
import { useUnlocked, useOrder } from './ReorderProvider'

interface SectionWrapperProps {
    children: ReactNode
    title?: string
    id?: string
}

const SECTION_ORDER = ['today-focus', 'daily-streak', 'progress', 'todo', 'schedule', 'habits', 'prayer', 'quote', 'checkin', 'mood', 'quest', 'exams']

export default function SectionWrapper({ children, title, id }: SectionWrapperProps) {
    const isUnlocked = useUnlocked()
    const { order } = useOrder()
    const sortId = id || title?.toLowerCase().replace(/\s+/g, '-') || 'unknown'
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        setMounted(true)
    }, [])

    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: sortId })

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : 1,
        zIndex: isDragging ? 50 : 'auto',
    }

    const sectionIndex = order.indexOf(sortId)
    const animationDelay = mounted ? Math.min(sectionIndex * 50, 300) : 0

    return (
        <ErrorBoundary
            fallback={
                <div className="section-card p-6">
                    <div className="text-center">
                        <span className="text-4xl mb-4 block">⚠️</span>
                        <h3 className="text-lg font-semibold text-foreground mb-2">
                            {title || 'Section'} Error
                        </h3>
                        <p className="text-muted-foreground text-sm mb-4">
                            This section encountered an error.
                        </p>
                        <button
                            onClick={() => window.location.reload()}
                            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 font-medium transition-colors"
                        >
                            Refresh
                        </button>
                    </div>
                </div>
            }
        >
            <div 
                ref={setNodeRef} 
                style={{ ...style, animationDelay: `${animationDelay}ms` }}
                className={`
                    section-card transition-all duration-200
                    ${isDragging ? 'shadow-xl ring-2 ring-primary/30' : 'hover-lift'}
                    animate-fade-in-up
                `}
                data-section-id={sortId}
            >
                {/* Section Header */}
                {title && (
                    <div className="px-4 py-3 border-b border-border/40 bg-card/30">
                        <div className="flex items-center justify-between">
                            <h2 className="font-semibold text-sm text-foreground/90 tracking-tight">
                                {title}
                            </h2>
                            {isUnlocked && (
                                <span
                                    {...attributes}
                                    {...listeners}
                                    className="cursor-grab text-muted-foreground/50 hover:text-muted-foreground p-1 -m-1 rounded transition-colors"
                                    title="Drag to reorder"
                                >
                                    <GripVertical size={14} />
                                </span>
                            )}
                        </div>
                    </div>
                )}
                
                {/* Section Content */}
                <div className={title ? 'p-4' : ''}>
                    {children}
                </div>
            </div>
        </ErrorBoundary>
    )
}