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

export default function SectionWrapper({ children, title, id, variant = 'default' }: SectionWrapperProps) {
    const isUnlocked = useUnlocked()
    const { order, hiddenSections, toggleSectionHidden } = useOrder()
    const sortId = id || title?.toLowerCase().replace(/\s+/g, '-') || 'unknown'
    const [mounted, setMounted] = useState(false)

    useEffect(() => { setMounted(true) }, [])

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
        zIndex: isDragging ? 50 : 'auto' as const,
    }

    const sectionIndex = order.indexOf(sortId)
    const animationDelay = mounted ? Math.min(sectionIndex * 50, 250) : 0

    // V2 variant → visual class mapping
    const variantClasses: Record<string, string> = {
        'default':       'journal-card paper-grain',
        'sticky-mint':   'note-card note-sage',
        'sticky-pink':   'note-card note-blush',
        'sticky-blue':   'note-card note-sky',
        'sticky-yellow': 'note-card note-wheat',
        'sticky-peach':  'note-card note-lavender',
        'pinned':        'pinned-card journal-card paper-grain',
        'notebook':      'journal-card ruled-page paper-grain',
    }

    return (
        <ErrorBoundary
            fallback={
                <div className="journal-card p-5">
                    <div className="text-center">
                        <span className="text-2xl block mb-2">✦</span>
                        <h3 className="font-display text-base font-normal text-foreground mb-1">
                            {title || 'Section'} Error
                        </h3>
                        <p className="font-body text-sm text-muted-foreground mb-3">
                            This section encountered an error.
                        </p>
                        <button
                            onClick={() => window.location.reload()}
                            className="btn btn-secondary btn-sm"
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
                    ${variantClasses[variant] ?? variantClasses.default}
                    transition-all duration-200
                    ${isDragging ? 'shadow-modal ring-2 ring-primary/30' : ''}
                    animate-fade-in-up
                `}
                data-section-id={sortId}
            >
                {/* ── Section header ── */}
                {title && (
                    <div
                        className="flex items-center justify-between pt-3 px-5"
                    >
                        {/* Title in display type */}
                        <h2
                            className="font-display text-[0.9375rem] font-normal italic text-foreground/85 tracking-tight leading-snug"
                        >
                            {title}
                        </h2>

                        {/* Reorder / hide controls — only when unlocked */}
                        {isUnlocked && (
                            <div className="flex items-center gap-0.5">
                                <button
                                    onClick={() => toggleSectionHidden(sortId)}
                                    className="btn-icon-sm btn-ghost"
                                    title={hiddenSections.has(sortId) ? 'Show section' : 'Hide section'}
                                    aria-label={hiddenSections.has(sortId) ? `Show ${title}` : `Hide ${title}`}
                                >
                                    {hiddenSections.has(sortId)
                                        ? <EyeOff size={13} />
                                        : <Eye size={13} />
                                    }
                                </button>
                                <span
                                    {...attributes}
                                    {...listeners}
                                    className="btn-icon-sm btn-ghost cursor-grab inline-flex items-center justify-center w-8 h-8 rounded-sm"
                                    title="Drag to reorder"
                                    role="button"
                                    aria-label="Drag to reorder section"
                                    tabIndex={0}
                                >
                                    <GripVertical size={13} />
                                </span>
                            </div>
                        )}
                    </div>
                )}

                {/* Rule under title */}
                {title && (
                    <div
                        className="rule-line mx-5 mt-2"
                        role="separator"
                    />
                )}

                {/* Content */}
                <div className={title ? 'px-5 pt-3 pb-5' : 'p-5'}>
                    {children}
                </div>
            </div>
        </ErrorBoundary>
    )
}
