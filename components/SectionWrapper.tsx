'use client'

import { ReactNode, useEffect, useState, useRef, useCallback } from 'react'
import ErrorBoundary from './ErrorBoundary'
import { GripVertical, Eye, EyeOff, Move } from 'lucide-react'
import { useOrder, SectionPosition } from './ReorderProvider'

interface SectionWrapperProps {
    children: ReactNode
    title?: string
    id?: string
    variant?: 'default' | 'sticky-mint' | 'sticky-pink' | 'sticky-blue' | 'sticky-yellow' | 'sticky-peach' | 'pinned' | 'notebook'
}

export default function SectionWrapper({ children, title, id, variant = 'default' }: SectionWrapperProps) {
    const { isEditing, positions, updatePosition, persistPositions, hiddenSections, toggleSectionHidden } = useOrder()
    const sortId = id || title?.toLowerCase().replace(/\s+/g, '-') || 'unknown'
    const [mounted, setMounted] = useState(false)
    const [isDragging, setIsDragging] = useState(false)
    const [dragZIndex, setDragZIndex] = useState(10)
    const dragStartRef = useRef<{ x: number; y: number; startX: number; startY: number; pointerId: number } | null>(null)
    const hasMoved = useRef(false)
    const elementRef = useRef<HTMLDivElement | null>(null)
    const canvasRef = useRef<HTMLElement | null>(null)

    useEffect(() => { setMounted(true) }, [])

    // Find canvas container for coordinate calculations
    useEffect(() => {
        if (isEditing) {
            canvasRef.current = elementRef.current?.closest('.journal-canvas') || null
        }
    }, [isEditing])

    const pos = positions[sortId] || { x: 2, y: 2 }

    const clampPosition = useCallback((x: number, y: number): SectionPosition => {
        return {
            x: Math.max(0, Math.min(92, x)),
            y: Math.max(0, Math.min(92, y)),
        }
    }, [])

    const handlePointerDown = useCallback((e: React.PointerEvent) => {
        if (!isEditing) return
        // Don't drag from buttons, inputs, links, or interactive elements
        const target = e.target as HTMLElement
        if (target.closest('button, input, textarea, select, a, [role="button"], [data-no-drag]')) return

        e.preventDefault()
        e.stopPropagation()

        const el = elementRef.current
        const canvas = canvasRef.current
        if (!el || !canvas) return

        // Capture pointer
        el.setPointerCapture(e.pointerId)

        const canvasRect = canvas.getBoundingClientRect()

        dragStartRef.current = {
            x: e.clientX,
            y: e.clientY,
            startX: pos.x,
            startY: pos.y,
            pointerId: e.pointerId,
        }
        hasMoved.current = false

        const onPointerMove = (ev: PointerEvent) => {
            if (!dragStartRef.current) return

            const dx = ev.clientX - dragStartRef.current.x
            const dy = ev.clientY - dragStartRef.current.y

            if (!hasMoved.current && Math.abs(dx) < 4 && Math.abs(dy) < 4) return
            hasMoved.current = true

            const canvasWidth = canvasRect.width
            const canvasHeight = canvasRect.height || window.innerHeight * 0.8

            const dxPercent = (dx / canvasWidth) * 100
            const dyPercent = (dy / canvasHeight) * 100

            const newX = dragStartRef.current.startX + dxPercent
            const newY = dragStartRef.current.startY + dyPercent

            const clamped = clampPosition(newX, newY)
            updatePosition(sortId, clamped)

            if (!isDragging) {
                setIsDragging(true)
                setDragZIndex(100)
            }
        }

        const onPointerUp = (ev: PointerEvent) => {
            el.removeEventListener('pointermove', onPointerMove)
            el.removeEventListener('pointerup', onPointerUp)
            el.removeEventListener('pointercancel', onPointerCancel)

            try { el.releasePointerCapture(ev.pointerId) } catch {}

            document.body.style.userSelect = ''
            document.body.style.cursor = ''

            if (hasMoved.current) {
                setIsDragging(false)
                setDragZIndex(10)
                persistPositions()
            }
            dragStartRef.current = null
            hasMoved.current = false
        }

        const onPointerCancel = (ev: PointerEvent) => {
            el.removeEventListener('pointermove', onPointerMove)
            el.removeEventListener('pointerup', onPointerUp)
            el.removeEventListener('pointercancel', onPointerCancel)

            try { el.releasePointerCapture(ev.pointerId) } catch {}

            document.body.style.userSelect = ''
            document.body.style.cursor = ''
            setIsDragging(false)
            setDragZIndex(10)
            dragStartRef.current = null
            hasMoved.current = false
        }

        el.addEventListener('pointermove', onPointerMove)
        el.addEventListener('pointerup', onPointerUp)
        el.addEventListener('pointercancel', onPointerCancel)
        document.body.style.userSelect = 'none'
        document.body.style.cursor = 'grabbing'
    }, [isEditing, pos, sortId, updatePosition, persistPositions, clampPosition, isDragging])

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

    // Always use percentage-based absolute positioning (positions are persisted)
    const sectionStyle: React.CSSProperties = {
        position: 'absolute',
        left: `${pos.x}%`,
        top: `${pos.y}%`,
        width: 'min(46%, 420px)',
        zIndex: isDragging ? dragZIndex : 1,
        cursor: isEditing ? (isDragging ? 'grabbing' : 'grab') : 'default',
        touchAction: isEditing ? 'none' : 'auto',
        userSelect: isEditing ? 'none' : 'auto',
        transition: isDragging ? 'none' : 'box-shadow 200ms ease, transform 200ms ease',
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
                ref={elementRef}
                style={{
                    ...sectionStyle,
                }}
                onPointerDown={isEditing ? handlePointerDown : undefined}
                className={`
                    ${variantClasses[variant] ?? variantClasses.default}
                    transition-all duration-200
                    ${isDragging ? 'shadow-modal ring-2 ring-primary/30 scale-[1.02]' : ''}
                    ${isEditing ? 'section-editing' : 'animate-fade-in-up'}
                `}
                data-section-id={sortId}
                data-journal-section={isEditing || undefined}
                data-dragging={isDragging || undefined}
            >
                {/* ── Section header ── */}
                {title && (
                    <div className="flex items-center justify-between pt-3 px-5">
                        <h2 className="font-display text-[0.9375rem] font-normal italic text-foreground/85 tracking-tight leading-snug">
                            {title}
                        </h2>

                        {isEditing && (
                            <div className="flex items-center gap-0.5">
                                <button
                                    onClick={() => toggleSectionHidden(sortId)}
                                    className="btn-icon-sm btn-ghost"
                                    data-no-drag
                                    title={hiddenSections.has(sortId) ? 'Show section' : 'Hide section'}
                                    aria-label={hiddenSections.has(sortId) ? `Show ${title}` : `Hide ${title}`}
                                >
                                    {hiddenSections.has(sortId)
                                        ? <EyeOff size={13} />
                                        : <Eye size={13} />
                                    }
                                </button>
                                <span
                                    className="btn-icon-sm btn-ghost cursor-grab inline-flex items-center justify-center w-8 h-8 rounded-sm"
                                    data-no-drag
                                    title="Drag to reposition"
                                    role="button"
                                    aria-label={`Drag ${title} to reposition`}
                                    tabIndex={0}
                                >
                                    <Move size={13} />
                                </span>
                            </div>
                        )}
                    </div>
                )}

                {title && (
                    <div className="rule-line mx-5 mt-2" role="separator" />
                )}

                <div className={title ? 'px-5 pt-3 pb-5' : 'p-5'}>
                    {children}
                </div>
            </div>
        </ErrorBoundary>
    )
}
