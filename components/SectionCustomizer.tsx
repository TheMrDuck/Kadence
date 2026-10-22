'use client'

import { useRef, useEffect, useCallback } from 'react'
import { useOrder, StickyColor, SectionAppearance, AttachmentType, WashiColor, PinColor, SectionAttachment } from './ReorderProvider'
import Portal from './Portal'
import { DrawablyButton } from 'drawably/react'

const NOTE_COLORS: Array<{ value: StickyColor; label: string; cssClass: string }> = [
    { value: 'wheat',   label: 'Yellow',  cssClass: 'bg-[hsl(var(--note-wheat-bg))]' },
    { value: 'cream',   label: 'Cream',   cssClass: 'bg-[hsl(var(--note-cream-bg))]' },
    { value: 'blush',   label: 'Pink',    cssClass: 'bg-[hsl(var(--note-blush-bg))]' },
    { value: 'sky',     label: 'Blue',    cssClass: 'bg-[hsl(var(--note-sky-bg))]' },
    { value: 'sage',    label: 'Green',   cssClass: 'bg-[hsl(var(--note-sage-bg))]' },
    { value: 'orange',  label: 'Orange',  cssClass: 'bg-[hsl(var(--note-orange-bg))]' },
    { value: 'lavender', label: 'Purple', cssClass: 'bg-[hsl(var(--note-lavender-bg))]' },
]

const COLOR_ring: Record<StickyColor, string> = {
    wheat:   'ring-[hsl(var(--note-wheat-ring))]',
    cream:   'ring-[hsl(var(--note-cream-ring))]',
    blush:   'ring-[hsl(var(--note-blush-ring))]',
    sky:     'ring-[hsl(var(--note-sky-ring))]',
    sage:    'ring-[hsl(var(--note-sage-ring))]',
    orange:  'ring-[hsl(var(--note-orange-ring))]',
    lavender: 'ring-[hsl(var(--note-lavender-ring))]',
}

const WASHI_COLORS: Array<{ value: WashiColor; label: string; cssClass: string }> = [
    { value: 'primary', label: 'Primary', cssClass: 'bg-blue-500/40' },
    { value: 'ochre',   label: 'Ochre',   cssClass: 'bg-amber-600/40' },
    { value: 'rose',    label: 'Rose',    cssClass: 'bg-rose-400/40' },
    { value: 'sage',    label: 'Sage',    cssClass: 'bg-emerald-500/40' },
    { value: 'sky',     label: 'Sky',     cssClass: 'bg-sky-400/40' },
    { value: 'lavender',label: 'Lavender',cssClass: 'bg-purple-400/40' },
    { value: 'peach',   label: 'Peach',   cssClass: 'bg-orange-400/40' },
]

const PIN_COLORS: Array<{ value: PinColor; label: string; cssClass: string }> = [
    { value: 'red',    label: 'Red',    cssClass: 'bg-red-500' },
    { value: 'blue',   label: 'Blue',   cssClass: 'bg-blue-500' },
    { value: 'yellow', label: 'Yellow', cssClass: 'bg-yellow-400' },
    { value: 'green',  label: 'Green',  cssClass: 'bg-green-500' },
    { value: 'pink',   label: 'Pink',   cssClass: 'bg-pink-400' },
    { value: 'black',  label: 'Black',  cssClass: 'bg-gray-800' },
    { value: 'white',  label: 'White',  cssClass: 'bg-gray-100 border border-gray-300' },
]

interface SectionCustomizerProps {
    sectionId: string
    triggerRef: React.RefObject<HTMLElement | null>
    onClose: () => void
}

export default function SectionCustomizer({ sectionId, triggerRef, onClose }: SectionCustomizerProps) {
    const { getSectionAppearance, setSectionAppearance, getSectionAttachment, setSectionAttachment } = useOrder()
    const panelRef = useRef<HTMLDivElement>(null)
    const current = getSectionAppearance(sectionId)
    const attachment = getSectionAttachment(sectionId)

    const handleClickOutside = useCallback((e: MouseEvent) => {
        // Check if click is outside the panel and trigger
        // Use a more robust check that works with Portals
        const clickedInsidePanel = panelRef.current?.contains(e.target as Node) ?? false
        const clickedInsideTrigger = triggerRef.current?.contains(e.target as Node) ?? false
        
        if (!clickedInsidePanel && !clickedInsideTrigger) {
            onClose()
        }
    }, [onClose, triggerRef])

    useEffect(() => {
        // Use capture phase to catch clicks before they're stopped by other handlers
        document.addEventListener('mousedown', handleClickOutside, true)
        return () => document.removeEventListener('mousedown', handleClickOutside, true)
    }, [handleClickOutside])

    useEffect(() => {
        const modal = panelRef.current
        if (!modal) return
        const focusable = modal.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
        focusable?.focus()
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') { onClose(); return }
            if (e.key === 'Tab') {
                const focusables = modal.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
                const first = focusables[0], last = focusables[focusables.length - 1]
                if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
                else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
            }
        }
        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [onClose])

    const handleVariantChange = (variant: 'card' | 'sticky') => {
        const update: SectionAppearance = { variant }
        if (variant === 'sticky') {
            update.color = current.color || 'wheat'
        }
        setSectionAppearance(sectionId, update)
    }

    const handleColorChange = (color: StickyColor) => {
        setSectionAppearance(sectionId, { variant: 'sticky', color })
    }

    const handleAttachmentChange = (type: AttachmentType) => {
        const update: SectionAttachment = { type }
        if (type === 'washi') {
            update.washiColor = attachment.washiColor || 'primary'
        } else if (type === 'pin') {
            update.pinColor = attachment.pinColor || 'red'
        }
        setSectionAttachment(sectionId, update)
    }

    const handleWashiColorChange = (washiColor: WashiColor) => {
        setSectionAttachment(sectionId, { ...attachment, type: 'washi', washiColor })
    }

    const handlePinColorChange = (pinColor: PinColor) => {
        setSectionAttachment(sectionId, { ...attachment, type: 'pin', pinColor })
    }

    const panelStyle: React.CSSProperties = triggerRef.current
        ? (() => {
              const rect = triggerRef.current.getBoundingClientRect()
              return { top: rect.bottom + 8, right: window.innerWidth - rect.right }
          })()
        : { top: 100, right: 100 }

    return (
        <Portal>
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-label="Section customizer"
                className="fixed z-[200] bg-card border border-border rounded-xl shadow-modal p-4 w-56 animate-fade-in"
                style={panelStyle}
            >
                {/* ── Style ── */}
                <p className="text-xs font-medium text-muted-foreground/60 uppercase tracking-wider mb-2.5">Style</p>
                <div className="flex gap-1.5 mb-4">
                    <DrawablyButton
                        variant={current.variant === 'card' ? 'solid' : 'outline'}
                        tone={current.variant === 'card' ? undefined : 'neutral'}
                        onClick={() => handleVariantChange('card')}
                        className="flex-1 text-xs py-1 cursor-pointer"
                    >
                        Card
                    </DrawablyButton>
                    <DrawablyButton
                        variant={current.variant === 'sticky' ? 'solid' : 'outline'}
                        tone={current.variant === 'sticky' ? undefined : 'neutral'}
                        onClick={() => handleVariantChange('sticky')}
                        className="flex-1 text-xs py-1 cursor-pointer"
                    >
                        Sticky
                    </DrawablyButton>
                </div>

                {current.variant === 'sticky' && (
                    <>
                        <p className="text-xs font-medium text-muted-foreground/60 uppercase tracking-wider mb-2.5">Color</p>
                        <div className="flex gap-2 flex-wrap mb-4">
                            {NOTE_COLORS.map((c) => (
                                <button
                                    key={c.value}
                                    onClick={() => handleColorChange(c.value)}
                                    className={`w-11 h-11 rounded-full transition-[colors,transform] ${c.cssClass} ${
                                        current.color === c.value
                                            ? `ring-2 ${COLOR_ring[c.value]} ring-offset-2 ring-offset-card scale-110`
                                            : 'hover:scale-110'
                                    }`}
                                    title={c.label}
                                    aria-label={`Color: ${c.label}`}
                                />
                            ))}
                        </div>
                    </>
                )}

                {/* ── Divider ── */}
                <div className="border-t border-border/40 my-3" />

                {/* ── Attachment ── */}
                <p className="text-xs font-medium text-muted-foreground/60 uppercase tracking-wider mb-2.5">Attachment</p>
                <div className="flex gap-1.5 mb-3">
                    {(['none', 'washi', 'pin'] as const).map((type) => (
                        <DrawablyButton
                            key={type}
                            variant={attachment.type === type ? 'solid' : 'outline'}
                            tone={attachment.type === type ? undefined : 'neutral'}
                            onClick={() => handleAttachmentChange(type)}
                            className="flex-1 text-xs py-1 cursor-pointer"
                        >
                            {type === 'none' ? 'None' : type === 'washi' ? 'Tape' : 'Pin'}
                        </DrawablyButton>
                    ))}
                </div>

                {attachment.type === 'washi' && (
                    <>
                        <p className="text-xs font-medium text-muted-foreground/60 uppercase tracking-wider mb-2">Tape Color</p>
                        <div className="flex gap-2 flex-wrap mb-2">
                            {WASHI_COLORS.map((c) => (
                                <button
                                    key={c.value}
                                    onClick={() => handleWashiColorChange(c.value)}
                                    className={`w-11 h-11 rounded-full transition-[colors,transform] ${c.cssClass} ${
                                        attachment.washiColor === c.value
                                            ? 'ring-2 ring-primary ring-offset-2 ring-offset-card scale-110'
                                            : 'hover:scale-110'
                                    }`}
                                    title={c.label}
                                    aria-label={`Tape color: ${c.label}`}
                                />
                            ))}
                        </div>
                    </>
                )}

                {attachment.type === 'pin' && (
                    <>
                        <p className="text-xs font-medium text-muted-foreground/60 uppercase tracking-wider mb-2">Pin Color</p>
                        <div className="flex gap-2 flex-wrap mb-2">
                            {PIN_COLORS.map((c) => (
                                <button
                                    key={c.value}
                                    onClick={() => handlePinColorChange(c.value)}
                                    className={`w-11 h-11 rounded-full transition-[colors,transform] ${c.cssClass} ${
                                        attachment.pinColor === c.value
                                            ? 'ring-2 ring-primary ring-offset-2 ring-offset-card scale-110'
                                            : 'hover:scale-110'
                                    }`}
                                    title={c.label}
                                    aria-label={`Pin color: ${c.label}`}
                                />
                            ))}
                        </div>
                    </>
                )}
            </div>
        </Portal>
    )
}
