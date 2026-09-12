'use client'

import { ReactNode, useEffect, useState, useRef, useCallback, useMemo } from 'react'
import ErrorBoundary from './ErrorBoundary'
import SectionCustomizer from './SectionCustomizer'
import { GripVertical, Eye, EyeOff, Move, Palette } from 'lucide-react'
import { useOrder, SectionPosition, AttachmentType, SectionAttachment } from './ReorderProvider'

interface SectionWrapperProps {
    children: ReactNode
    title?: string
    id?: string
    variant?: 'default' | 'sticky-wheat' | 'sticky-sage' | 'sticky-rose' | 'pinned' | 'notebook'
}

// Smart alignment constants
const SNAP_THRESHOLD = 1.5 // % — soft snap when within this distance
const GUIDE_COLOR = 'hsl(var(--guide-color))'

interface AlignmentGuide {
    type: 'vertical' | 'horizontal'
    position: number // percentage
    label?: string
}

export default function SectionWrapper({ children, title, id, variant = 'default' }: SectionWrapperProps) {
    const { isEditing, positions, updatePosition, persistPositions, hiddenSections, toggleSectionHidden, sectionBounds, getSectionAppearance, getSectionAttachment, setIsDragging: setGlobalDragging, animationsEnabled } = useOrder()
    const sortId = id || title?.toLowerCase().replace(/\s+/g, '-') || 'unknown'
    const [mounted, setMounted] = useState(false)
    const [isDragging, setIsDragging] = useState(false)
    const [dragZIndex, setDragZIndex] = useState(10)
    const [guides, setGuides] = useState<AlignmentGuide[]>([])
    const [showCustomizer, setShowCustomizer] = useState(false)
    const customizeRef = useRef<HTMLButtonElement | null>(null)
    const dragStartRef = useRef<{ x: number; y: number; startX: number; startY: number; pointerId: number } | null>(null)
    const hasMoved = useRef(false)
    const elementRef = useRef<HTMLDivElement | null>(null)
    const canvasRef = useRef<HTMLElement | null>(null)
    const selfWidthRef = useRef<number>(46)
    const prevAttachmentTypeRef = useRef<AttachmentType>('none')
    const washiAnimatingRef = useRef(false)
    const pinAnimatingRef = useRef(false)
    const isDraggingRef = useRef(false)

    const appearance = getSectionAppearance(sortId)
    const attachment = getSectionAttachment(sortId)
    const [isMobile, setIsMobile] = useState(false)

    useEffect(() => {
        setMounted(true)
        const checkMobile = () => setIsMobile(window.innerWidth < 768)
        checkMobile()
        window.addEventListener('resize', checkMobile)
        return () => window.removeEventListener('resize', checkMobile)
    }, [])

    // ── Attachment animation orchestration ──
    // Orchestrates enter/exit animations when attachment type or color changes.
    // Sequence: old attachment animates out → 100ms gap → new attachment animates in
    useEffect(() => {
        if (!animationsEnabled || !mounted) return

        const oldType = prevAttachmentTypeRef.current
        const newType = attachment.type

        if (oldType === newType) {
            // Same type — only color changed (CSS transition handles it)
            prevAttachmentTypeRef.current = newType
            return
        }

        const orchestrate = () => {
            const washiEl = elementRef.current?.querySelector('.section-attachment-washi') as HTMLElement | null
            const pinEl = elementRef.current?.querySelector('.section-attachment-pin') as HTMLElement | null

            const removeEl = oldType === 'washi' ? washiEl : oldType === 'pin' ? pinEl : null
            const enterEl = newType === 'washi' ? washiEl : newType === 'pin' ? pinEl : null

            if (!removeEl) {
                // Going to 'none' — just animate out the existing element
                if (enterEl) {
                    enterEl.style.display = 'none'
                    enterEl.setAttribute('data-animating', '')
                }
                prevAttachmentTypeRef.current = newType
                return
            }

            // Animate old element out
            removeEl.style.display = 'block'
            removeEl.setAttribute('data-animating', 'exit')

            const removeDuration = oldType === 'washi' ? 300 : 250

            setTimeout(() => {
                if (newType === 'none') {
                    removeEl.style.display = 'none'
                    removeEl.setAttribute('data-animating', '')
                } else if (enterEl) {
                    // Animate new element in after gap
                    enterEl.style.display = 'block'
                    enterEl.setAttribute('data-animating', 'enter')
                    // Clean up after animation completes
                    setTimeout(() => {
                        enterEl.setAttribute('data-animating', '')
                    }, 600)
                }
                removeEl.setAttribute('data-animating', '')
                prevAttachmentTypeRef.current = newType
            }, removeDuration + 100)
        }

        orchestrate()
    }, [attachment.type, animationsEnabled, mounted])

    // Ensure attachment elements have correct initial display state
    useEffect(() => {
        if (!mounted) return
        const washiEl = elementRef.current?.querySelector('.section-attachment-washi') as HTMLElement | null
        const pinEl = elementRef.current?.querySelector('.section-attachment-pin') as HTMLElement | null

        if (washiEl) washiEl.style.display = attachment.type === 'washi' ? 'block' : 'none'
        if (pinEl) pinEl.style.display = attachment.type === 'pin' ? 'block' : 'none'

        // On first mount with an attachment, trigger enter animation
        if (animationsEnabled && prevAttachmentTypeRef.current === 'none') {
            if (attachment.type === 'washi' && washiEl) {
                washiEl.setAttribute('data-animating', 'enter')
                setTimeout(() => washiEl.setAttribute('data-animating', ''), 500)
            } else if (attachment.type === 'pin' && pinEl) {
                pinEl.setAttribute('data-animating', 'enter')
                setTimeout(() => pinEl.setAttribute('data-animating', ''), 600)
            }
        }
        prevAttachmentTypeRef.current = attachment.type
    }, [attachment.type, animationsEnabled, mounted])

    // Find canvas container for coordinate calculations
    useEffect(() => {
        if (isEditing) {
            canvasRef.current = elementRef.current?.closest('.journal-canvas') || null
        }
    }, [isEditing])

    // Measure self and register bounds for alignment
    useEffect(() => {
        if (!mounted || !elementRef.current) return
        const el = elementRef.current
        const canvas = el.closest('.journal-canvas')
        if (!canvas) return

        const measure = () => {
            const canvasRect = canvas.getBoundingClientRect()
            const elRect = el.getBoundingClientRect()
            if (canvasRect.width > 0 && canvasRect.height > 0) {
                const widthPct = (elRect.width / canvasRect.width) * 100
                const heightPct = (elRect.height / canvasRect.height) * 100
                selfWidthRef.current = widthPct
                sectionBounds.current?.set(sortId, { width: widthPct, height: heightPct })
            }
        }

        measure()
        const ro = new ResizeObserver(measure)
        ro.observe(el)
        return () => ro.disconnect()
    }, [mounted, sortId, sectionBounds])

    const pos = useMemo(() => positions[sortId] || { x: 2, y: 2 }, [positions, sortId])

    const clampPosition = useCallback((x: number, y: number): SectionPosition => ({
        x: Math.max(0, Math.min(92, x)),
        y: Math.max(0, Math.min(92, y)),
    }), [])

    // Compute alignment snaps against all other sections
    const computeAlignment = useCallback((dragX: number, dragY: number): { snapped: SectionPosition; guides: AlignmentGuide[] } => {
        const selfBounds = sectionBounds.current?.get(sortId)
        const selfW = selfBounds?.width || selfWidthRef.current || 46
        const selfH = selfBounds?.height || 20 // fallback

        // Self edges
        const selfLeft = dragX
        const selfCenterX = dragX + selfW / 2
        const selfRight = dragX + selfW
        const selfTop = dragY
        const selfCenterY = dragY + selfH / 2
        const selfBottom = dragY + selfH

        let snappedX = dragX
        let snappedY = dragY
        const newGuides: AlignmentGuide[] = []
        let bestDX = Infinity
        let bestDY = Infinity

        // Check against all other sections
        for (const [otherId, otherPos] of Object.entries(positions)) {
            if (otherId === sortId) continue
            const otherBounds = sectionBounds.current?.get(otherId)
            const otherW = otherBounds?.width || 46
            const otherH = otherBounds?.height || 20

            const otherLeft = otherPos.x
            const otherCenterX = otherPos.x + otherW / 2
            const otherRight = otherPos.x + otherW
            const otherTop = otherPos.y
            const otherCenterY = otherPos.y + otherH / 2
            const otherBottom = otherPos.y + otherH

            // Vertical alignment (x-axis)
            const vChecks: Array<{ self: number; target: number; label: string }> = [
                { self: selfLeft, target: otherLeft, label: 'left' },
                { self: selfLeft, target: otherRight, label: 'left' },
                { self: selfRight, target: otherLeft, label: 'right' },
                { self: selfRight, target: otherRight, label: 'right' },
                { self: selfCenterX, target: otherCenterX, label: 'center-x' },
            ]

            for (const check of vChecks) {
                const dist = Math.abs(check.self - check.target)
                if (dist < SNAP_THRESHOLD && dist < bestDX) {
                    bestDX = dist
                    snappedX = dragX + (check.target - check.self)
                    // Remove old vertical guides, add new one
                    newGuides.push({ type: 'vertical', position: check.target })
                }
            }

            // Horizontal alignment (y-axis)
            const hChecks: Array<{ self: number; target: number; label: string }> = [
                { self: selfTop, target: otherTop, label: 'top' },
                { self: selfTop, target: otherBottom, label: 'top' },
                { self: selfBottom, target: otherTop, label: 'bottom' },
                { self: selfBottom, target: otherBottom, label: 'bottom' },
                { self: selfCenterY, target: otherCenterY, label: 'center-y' },
            ]

            for (const check of hChecks) {
                const dist = Math.abs(check.self - check.target)
                if (dist < SNAP_THRESHOLD && dist < bestDY) {
                    bestDY = dist
                    snappedY = dragY + (check.target - check.self)
                    newGuides.push({ type: 'horizontal', position: check.target })
                }
            }
        }

        // Deduplicate guides
        const uniqueGuides = newGuides.filter((g, i, arr) =>
            arr.findIndex(x => x.type === g.type && Math.abs(x.position - g.position) < 0.1) === i
        )

        return {
            snapped: clampPosition(snappedX, snappedY),
            guides: uniqueGuides,
        }
    }, [sortId, positions, sectionBounds, clampPosition])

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

        // Set dragging state FIRST before any position updates to prevent feedback loop
        setIsDragging(true)
        setGlobalDragging(true)
        setDragZIndex(100)
        // Set ref synchronously to prevent race conditions with position updates
        isDraggingRef.current = true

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

            // Smart alignment: snap to nearby edges/centers of other sections
            const { snapped, guides: newGuides } = computeAlignment(newX, newY)
            setGuides(newGuides)
            updatePosition(sortId, snapped)

            // isDragging is already true from handlePointerDown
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
                setGlobalDragging(false)
                setDragZIndex(10)
                setGuides([])
                persistPositions()
            }
            isDraggingRef.current = false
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
            setGlobalDragging(false)
            setDragZIndex(10)
            setGuides([])
            isDraggingRef.current = false
            dragStartRef.current = null
            hasMoved.current = false
        }

        el.addEventListener('pointermove', onPointerMove)
        el.addEventListener('pointerup', onPointerUp)
        el.addEventListener('pointercancel', onPointerCancel)
        document.body.style.userSelect = 'none'
        document.body.style.cursor = 'grabbing'
    }, [isEditing, pos, sortId, updatePosition, persistPositions, computeAlignment, setGlobalDragging])

    const variantClasses: Record<string, string> = {
        'default':       'journal-card paper-grain',
        'sticky-wheat':  'note-card note-wheat',
        'sticky-sage':   'note-card note-sage',
        'sticky-rose':   'note-card note-rose',
        'pinned':        'pinned-card journal-card paper-grain',
        'notebook':      'journal-card ruled-page paper-grain',
    }

    const stickyColorClasses: Record<string, string> = {
        wheat:    'note-wheat',
        cream:    'note-cream',
        blush:    'note-blush',
        sky:      'note-sky',
        sage:     'note-sage',
        orange:   'note-orange',
        lavender: 'note-lavender',
        rose:     'note-rose',
    }

    const effectiveVariantClass = appearance.variant === 'sticky'
        ? `note-card section-appearance-note ${stickyColorClasses[appearance.color || 'wheat'] || 'note-wheat'}`
        : variantClasses[variant] ?? variantClasses.default

    // Allow overflow for attachments (washi tape, pin) positioned outside the card bounds
    const hasAttachment = attachment.type !== 'none'

    // Responsive positioning: on mobile (<768px) and not editing, flow naturally in a single column
    // In edit mode or on desktop (>=768px), use percentage-based free-form positioning
    const isFreeForm = !isMobile || isEditing

    const sectionStyle: React.CSSProperties = isFreeForm ? {
        position: 'absolute',
        left: `${pos.x}%`,
        top: `${pos.y}%`,
        width: isMobile ? 'calc(100% - 1rem)' : 'min(46%, 420px)',
        zIndex: isDragging ? dragZIndex : 1,
        cursor: isEditing ? (isDragging ? 'grabbing' : 'grab') : 'default',
        touchAction: isEditing ? 'none' : 'auto',
        userSelect: isEditing ? 'none' : 'auto',
        transition: isDragging ? 'none' : 'box-shadow 200ms cubic-bezier(0.16, 1, 0.3, 1), transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
        // Allow attachments to render outside card bounds (they use negative top positioning)
        overflow: hasAttachment ? 'visible' : 'hidden',
    } : {
        position: 'relative',
        width: '100%',
        marginBottom: '1.25rem',
        zIndex: 1,
        overflow: hasAttachment ? 'visible' : 'hidden',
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
                    ${effectiveVariantClass}
                    transition-[colors,shadow,transform] duration-200
                    ${isDragging ? 'shadow-modal ring-2 ring-primary/30 scale-[1.02] origin-center' : ''}
                    ${isEditing ? 'section-editing' : 'animate-fade-in-up'}
                `}
                data-section-id={sortId}
                data-journal-section={isEditing || undefined}
                data-dragging={isDragging || undefined}
                data-attachment={attachment.type}
            >
                {/* ── Alignment guides (visible only while dragging) ── */}
                {isDragging && guides.map((guide, i) => (
                    <div
                        key={`${guide.type}-${i}`}
                        className="alignment-guide"
                        style={guide.type === 'vertical' ? {
                            position: 'absolute',
                            left: `${guide.position}%`,
                            top: 0,
                            bottom: 0,
                            width: '1px',
                            background: GUIDE_COLOR,
                            pointerEvents: 'none',
                            zIndex: 200,
                        } : {
                            position: 'absolute',
                            top: `${guide.position}%`,
                            left: 0,
                            right: 0,
                            height: '1px',
                            background: GUIDE_COLOR,
                            pointerEvents: 'none',
                            zIndex: 200,
                        }}
                    />
                ))}
                {/* ── Attachment decoration ── */}
                <div
                    className={`section-attachment-washi ${attachment.type === 'washi' ? 'block' : 'hidden'}`}
                    data-color={attachment.type === 'washi' ? (attachment.washiColor || 'primary') : (attachment.washiColor || 'primary')}
                />
                <div
                    className={`section-attachment-pin ${attachment.type === 'pin' ? 'block' : 'hidden'}`}
                    data-color={attachment.type === 'pin' ? (attachment.pinColor || 'red') : (attachment.pinColor || 'red')}
                />
                {/* ── Section header ── */}
                {title && (
                    <div className="flex items-center justify-between pt-3 px-5">
                        <h2 className="font-display text-[0.9375rem] font-normal italic text-current opacity-[0.85] tracking-tight leading-snug">
                            {title}
                        </h2>

                        {isEditing && (
                            <div className="flex items-center gap-0.5">
                                <button
                                    onClick={() => toggleSectionHidden(sortId)}
                                    className="btn-icon-sm btn-ghost"
                                    data-no-drag
                                    title={hiddenSections.has(sortId) ? 'Show section (hidden)' : 'Hide section'}
                                    aria-label={hiddenSections.has(sortId) ? `Show ${title}` : `Hide ${title}`}
                                >
                                    {hiddenSections.has(sortId)
                                        ? <EyeOff size={13} />
                                        : <Eye size={13} />
                                    }
                                </button>
                                <button
                                    ref={customizeRef}
                                    onClick={() => setShowCustomizer(prev => !prev)}
                                    className="btn-icon-sm btn-ghost"
                                    data-no-drag
                                    title="Customize appearance"
                                    aria-label={`Customize ${title} appearance`}
                                >
                                    <Palette size={13} />
                                </button>
                                <span
                                    className="btn-icon-sm btn-ghost cursor-grab inline-flex items-center justify-center w-11 h-11 rounded-sm"
                                    data-no-drag
                                    title="Drag to reposition"
                                    role="button"
                                    aria-label={`Drag ${title} to reposition`}
                                    tabIndex={0}
                                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); } }}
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

                {showCustomizer && (
                    <SectionCustomizer
                        sectionId={sortId}
                        triggerRef={customizeRef}
                        onClose={() => setShowCustomizer(false)}
                    />
                )}
            </div>
        </ErrorBoundary>
    )
}
