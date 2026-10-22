'use client'

import { ReactNode, useEffect, useState, useRef } from 'react'
import ErrorBoundary from './ErrorBoundary'
import SectionCustomizer from './SectionCustomizer'
import { Eye, EyeOff, Palette, ChevronUp, ChevronDown } from 'lucide-react'
import { useOrder, AttachmentType } from './ReorderProvider'

interface SectionWrapperProps {
    children: ReactNode
    title?: string
    id?: string
    variant?: 'default' | 'sticky-wheat' | 'sticky-sage' | 'sticky-rose' | 'pinned' | 'notebook'
}

// ── Semantic responsive grid spans (Phase 8 contract §4.1) ─────────────────────
// Hero / high-density sections: full-width on tablet, full-width (12 of 12) desktop columns.
// Compact widgets: half-width on tablet, half-width (6 of 12) desktop columns.
const HERO_SPAN = 'col-span-1 md:col-span-2 lg:col-span-12 xl:col-span-12'
const COMPACT_SPAN = 'col-span-1 md:col-span-1 lg:col-span-6 xl:col-span-6'

// ── Journal Chapters Metadata (Living Journal Visual Language) ───────────────
const SECTION_CHAPTERS: Record<string, { roman: string; rubric: string }> = {
    'todays-focus':      { roman: '§ I',   rubric: 'Focal Points' },
    'schedule':          { roman: '§ II',  rubric: 'Daily Chronicle' },
    'todo':              { roman: '§ III', rubric: 'Intentions & Tasks' },
    'habits':            { roman: '§ IV',  rubric: 'Daily Rhythms' },
    'mood-checkin':      { roman: '§ V',   rubric: 'Daily Affect' },
    'daily-streak':      { roman: '§ VI',  rubric: 'Continuity' },
    'prayer':            { roman: '§ VII', rubric: 'Celestial Hours' },
    'exams':             { roman: '§ VIII',rubric: 'Chapter Markers' },
    'smart-suggestions': { roman: '§ IX',  rubric: 'Reflections' },
}

const GRID_SPANS: Record<string, string> = {
    'todays-focus':      HERO_SPAN,
    'schedule':          HERO_SPAN,
    'todo':              HERO_SPAN,
    'mood-checkin':      COMPACT_SPAN,
    'daily-streak':      COMPACT_SPAN,
    'habits':            COMPACT_SPAN,
    'prayer':            COMPACT_SPAN,
    'exams':             COMPACT_SPAN,
    'smart-suggestions': COMPACT_SPAN,
}

export default function SectionWrapper({ children, title, id, variant = 'default' }: SectionWrapperProps) {
    const { isEditing, moveSection, hiddenSections, toggleSectionHidden, getSectionAppearance, getSectionAttachment, animationsEnabled } = useOrder()
    const sortId = id || title?.toLowerCase().replace(/\s+/g, '-') || 'unknown'
    const [mounted, setMounted] = useState(false)
    const [showCustomizer, setShowCustomizer] = useState(false)
    const customizeRef = useRef<HTMLButtonElement | null>(null)
    const elementRef = useRef<HTMLDivElement | null>(null)
    const prevAttachmentTypeRef = useRef<AttachmentType>('none')

    const appearance = getSectionAppearance(sortId)
    const attachment = getSectionAttachment(sortId)

    const gridSpan = GRID_SPANS[sortId] ?? 'col-span-1 md:col-span-2 lg:col-span-12'

    useEffect(() => {
        setMounted(true)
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

    // Grid cell: content-driven height, natural downward flow — never absolute.
    // CRITICAL: overflow must stay 'visible' when an attachment exists so washi
    // tape / push pins protruding above the card top are never clipped.
    const sectionStyle: React.CSSProperties = {
        position: 'relative',
        height: 'auto',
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
                style={sectionStyle}
                className={`
                    ${effectiveVariantClass}
                    ${gridSpan}
                    transition-[colors,shadow,transform] duration-200
                    ${isEditing ? 'section-editing ring-2 ring-primary/40' : 'animate-fade-in-up'}
                `}
                data-section-id={sortId}
                data-attachment={attachment.type}
            >
                {/* ── Attachment decoration ── */}
                <div
                    className={`section-attachment-washi ${attachment.type === 'washi' ? 'block' : 'hidden'}`}
                    data-color={attachment.washiColor || 'primary'}
                />
                <div
                    className={`section-attachment-pin ${attachment.type === 'pin' ? 'block' : 'hidden'}`}
                    data-color={attachment.pinColor || 'red'}
                />
                {/* ── Section header ── */}
                {title && (
                    <div className="flex items-center justify-between pt-3.5 px-5">
                        <div className="flex items-center gap-2">
                            {SECTION_CHAPTERS[sortId] && (
                                <span className="chapter-badge-roman" aria-hidden="true">
                                    {SECTION_CHAPTERS[sortId].roman}
                                </span>
                            )}
                            <h2 className="font-display text-[1rem] font-normal italic text-current opacity-[0.9] tracking-tight leading-snug">
                                {title}
                            </h2>
                        </div>

                        {isEditing && (
                            <div className="flex items-center gap-0.5">
                                <button
                                    onClick={() => moveSection(sortId, -1)}
                                    className="btn-icon-sm btn-ghost"
                                    title="Move section up"
                                    aria-label={`Move ${title} up`}
                                >
                                    <ChevronUp size={13} />
                                </button>
                                <button
                                    onClick={() => moveSection(sortId, 1)}
                                    className="btn-icon-sm btn-ghost"
                                    title="Move section down"
                                    aria-label={`Move ${title} down`}
                                >
                                    <ChevronDown size={13} />
                                </button>
                                <button
                                    onClick={() => toggleSectionHidden(sortId)}
                                    className="btn-icon-sm btn-ghost"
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
                                    title="Customize appearance"
                                    aria-label={`Customize ${title} appearance`}
                                >
                                    <Palette size={13} />
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {title && (
                    <div className="mx-5 mt-2 flex items-center justify-center opacity-30" role="separator" aria-hidden="true">
                        <svg className="w-full h-1.5 text-current" preserveAspectRatio="none" viewBox="0 0 100 4">
                            <path d="M0,2 Q25,0.5 50,2 T100,2" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
                        </svg>
                    </div>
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
