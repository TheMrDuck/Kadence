'use client'

import { ReactNode, useEffect, useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import ErrorBoundary from './ErrorBoundary'
import { GripVertical } from 'lucide-react'
import { useUnlocked } from './ReorderProvider'

interface SectionWrapperProps {
    children: ReactNode
    title?: string
    id?: string
}

export default function SectionWrapper({ children, title, id }: SectionWrapperProps) {
    const isUnlocked = useUnlocked()
    
    const sortId = id || `section-${title?.toLowerCase().replace(/\s+/g, '-') || 'unknown'}`
    
    useEffect(() => {
        console.log('[SectionWrapper] Rendered:', sortId, 'isUnlocked:', isUnlocked)
    }, [sortId, isUnlocked])

    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: sortId })

    useEffect(() => {
        if (isDragging) {
            console.log('[SectionWrapper] Dragging:', id)
        }
    }, [id, isDragging])

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        zIndex: isDragging ? 50 : 'auto',
    }

    return (
        <ErrorBoundary
            fallback={
                <div className="bg-card rounded-xl p-6 border border-destructive/50 shadow-md">
                    <div className="text-center">
                        <span className="text-4xl mb-4 block">⚠️</span>
                        <h3 className="text-lg font-semibold text-foreground mb-2">
                            {title || 'Section'} Error
                        </h3>
                        <p className="text-muted-foreground text-sm mb-4">
                            This section encountered an error. Try refreshing the page.
                        </p>
                        <button
                            onClick={() => window.location.reload()}
                            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-semibold"
                        >
                            Refresh Page
                        </button>
                    </div>
                </div>
            }
        >
            <div
                ref={setNodeRef}
                style={style}
                className="relative"
            >
                {isUnlocked && (
                    <span
                        {...attributes}
                        {...listeners}
                        className="absolute left-1 top-2 cursor-grab text-muted-foreground hover:text-foreground z-10 touch-none"
                        title="Drag to reorder"
                    >
                        <GripVertical size={16} />
                    </span>
                )}
                {children}
            </div>
        </ErrorBoundary>
    )
}