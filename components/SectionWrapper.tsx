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
    variant?: 'default' | 'sticky-mint' | 'sticky-pink' | 'sticky-blue' | 'sticky-yellow' | 'sticky-peach' | 'pinned' | 'notebook'
}

const SECTION_ORDER = ['today-focus', 'daily-streak', 'progress', 'todo', 'schedule', 'habits', 'prayer', 'quote', 'checkin', 'mood', 'exams']

export default function SectionWrapper({ children, title, id, variant = 'default' }: SectionWrapperProps) {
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
    const animationDelay = mounted ? Math.min(sectionIndex * 60, 300) : 0

    const variantClasses = {
        default:        'section-card paper-grain',
        'sticky-mint':  'sticky-note sticky-note--mint',
        'sticky-pink':  'sticky-note sticky-note--pink',
        'sticky-blue':  'sticky-note sticky-note--blue',
        'sticky-yellow':'sticky-note sticky-note--yellow',
        'sticky-peach': 'sticky-note sticky-note--peach',
        pinned:         'pinned-note section-card paper-grain',
        notebook:       'notebook-section section-card paper-grain',
    }

    return (
        <ErrorBoundary
            fallback={
                <div className="section-card p-4">
                    <div className="text-center">
                        <span className="text-3xl mb-3 block">⚠️</span>
                        <h3 className="font-semibold text-base text-foreground mb-1">
                            {title || 'Section'} Error
                        </h3>
                        <p className="text-muted-foreground text-sm mb-3">
                            This section encountered an error.
                        </p>
                        <button
                            onClick={() => window.location.reload()}
                            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-sans text-sm font-medium transition-colors"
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
                    ${variantClasses[variant]} transition-all duration-200
                    ${isDragging ? 'shadow-xl ring-2 ring-primary/30' : 'hover-lift'}
                    animate-fade-in-up
                `}
                data-section-id={sortId}
            >
                {/* Section Header — compact on mobile, editorial on desktop */}
                {title && (
                    <div className="px-3 py-2 md:px-5 md:py-3 flex items-center justify-between">
                        <h2
                            className="font-serif text-sm md:text-base text-foreground/90 italic"
                            style={{ fontFamily: "'Instrument Serif', serif" }}
                        >
                            {title}
                        </h2>
                        {isUnlocked && (
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => toggleSectionHidden(sortId)}
                                    className="cursor-pointer text-muted-foreground/40 hover:text-muted-foreground touch-target-sm rounded transition-colors"
                                    title={hiddenSections.has(sortId) ? 'Show section' : 'Hide section'}
                                    aria-label={hiddenSections.has(sortId) ? `Show ${title}` : `Hide ${title}`}
                                    style={{ minWidth: 32, minHeight: 32 }}
                                >
                                    {hiddenSections.has(sortId) ? <EyeOff size={13} /> : <Eye size={13} />}
                                </button>
                                <span
                                    {...attributes}
                                    {...listeners}
                                    className="cursor-grab text-muted-foreground/40 hover:text-muted-foreground touch-target-sm rounded transition-colors"
                                    title="Drag to reorder"
                                    role="button"
                                    aria-label="Drag to reorder section"
                                    tabIndex={0}
                                    style={{ minWidth: 32, minHeight: 32, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                                >
                                    <GripVertical size={13} />
                                </span>
                            </div>
                        )}
                    </div>
                )}

                {/* Decorative Rule */}
                {title && <div className="rule-line mx-3 md:mx-5" />}

                {/* Section Content */}
                <div className={title ? 'p-3 md:p-5' : ''}>
                    {children}
                </div>
            </div>
        </ErrorBoundary>
    )
}
