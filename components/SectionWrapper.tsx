'use client'

import { ReactNode, useEffect, useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import ErrorBoundary from './ErrorBoundary'
import { GripVertical, Eye, EyeOff } from 'lucide-react'
import { useUnlocked, useOrder } from './ReorderProvider'

interface SectionWrapperProps {
    children: ReactNode
    title?: string
    id?: string
}

const SECTION_ORDER = ['today-focus', 'daily-streak', 'progress', 'todo', 'schedule', 'habits', 'prayer', 'quote', 'checkin', 'mood', 'quest', 'exams']

export default function SectionWrapper({ children, title, id }: SectionWrapperProps) {
    const isUnlocked = useUnlocked()
    const { order, hiddenSections, toggleSectionHidden } = useOrder()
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
    const animationDelay = mounted ? Math.min(sectionIndex * 80, 400) : 0

    return (
        <ErrorBoundary
            fallback={
                <div className="section-card p-6">
                    <div className="text-center">
                        <span className="text-4xl mb-4 block">⚠️</span>
                        <h3 className="font-serif text-lg text-foreground mb-2">
                            {title || 'Section'} Error
                        </h3>
                        <p className="text-muted-foreground text-sm mb-4">
                            This section encountered an error.
                        </p>
                        <button
                            onClick={() => window.location.reload()}
                            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 font-sans text-sm font-medium transition-colors"
                            aria-label="Refresh page"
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
                {/* Section Header — Editorial Style */}
                {title && (
                    <div className="px-4 py-2.5 flex items-center justify-between">
                        <h2 className="font-serif text-base text-foreground/90 italic">
                            {title}
                        </h2>
                        {isUnlocked && (
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => toggleSectionHidden(sortId)}
                                    className="cursor-pointer text-muted-foreground/40 hover:text-muted-foreground touch-target-sm rounded transition-colors"
                                    title={hiddenSections.has(sortId) ? 'Show section' : 'Hide section'}
                                    aria-label={hiddenSections.has(sortId) ? `Show ${title}` : `Hide ${title}`}
                                >
                                    {hiddenSections.has(sortId) ? <EyeOff size={14} /> : <Eye size={14} />}
                                </button>
                                <span
                                    {...attributes}
                                    {...listeners}
                                    className="cursor-grab text-muted-foreground/40 hover:text-muted-foreground touch-target-sm rounded transition-colors"
                                    title="Drag to reorder"
                                    role="button"
                                    aria-label="Drag to reorder section"
                                    tabIndex={0}
                                >
                                    <GripVertical size={14} />
                                </span>
                            </div>
                        )}
                    </div>
                )}

                {/* Decorative Rule */}
                {title && <div className="rule-line mx-4" />}

                {/* Section Content */}
                <div className={title ? 'p-4' : ''}>
                    {children}
                </div>
            </div>
        </ErrorBoundary>
    )
}
