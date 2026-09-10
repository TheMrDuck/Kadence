'use client'

import { useRef, useEffect, useCallback } from 'react'
import { useOrder, StickyColor, SectionAppearance, AttachmentType, WashiColor, PinColor, SectionAttachment } from './ReorderProvider'
import Portal from './Portal'

const NOTE_COLORS: Array<{ value: StickyColor; label: string; cssClass: string }> = [
    { value: 'wheat',   label: 'Yellow',  cssClass: 'bg-[hsl(48,85%,86%)]' },
    { value: 'cream',   label: 'Cream',   cssClass: 'bg-[hsl(45,60%,91%)]' },
    { value: 'blush',   label: 'Pink',    cssClass: 'bg-[hsl(350,70%,90%)]' },
    { value: 'sky',     label: 'Blue',    cssClass: 'bg-[hsl(205,65%,88%)]' },
    { value: 'sage',    label: 'Green',   cssClass: 'bg-[hsl(145,42%,87%)]' },
    { value: 'orange',  label: 'Orange',  cssClass: 'bg-[hsl(25,75%,87%)]' },
    { value: 'lavender', label: 'Purple', cssClass: 'bg-[hsl(270,55%,89%)]' },
]

const COLOR_ring: Record<StickyColor, string> = {
    wheat:   'ring-[hsl(48,85%,60%)]',
    cream:   'ring-[hsl(45,60%,65%)]',
    blush:   'ring-[hsl(350,70%,65%)]',
    sky:     'ring-[hsl(205,65%,60%)]',
    sage:    'ring-[hsl(145,42%,55%)]',
    orange:  'ring-[hsl(25,75%,60%)]',
    lavender: 'ring-[hsl(270,55%,60%)]',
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

    return (
        <Portal>
            <div
                ref={panelRef}
                className="fixed z-[200] bg-card border border-border rounded-xl shadow-modal p-4 w-56 animate-fade-in"
                style={{
                    top: triggerRef.current
                        ? triggerRef.current.getBoundingClientRect().bottom + 8
                        : 100,
                    right: triggerRef.current
                        ? window.innerWidth - triggerRef.current.getBoundingClientRect().right
                        : 100,
                }}
            >
                {/* ── Style ── */}
                <p className="text-xs font-medium text-muted-foreground/60 uppercase tracking-wider mb-2.5">Style</p>
                <div className="flex gap-1.5 mb-4">
                    <button
                        onClick={() => handleVariantChange('card')}
                        className={`flex-1 h-9 rounded-lg text-xs font-medium transition-colors ${
                            current.variant === 'card'
                                ? 'bg-primary text-primary-foreground shadow-resting'
                                : 'bg-muted text-muted-foreground hover:bg-muted/80'
                        }`}
                    >
                        Card
                    </button>
                    <button
                        onClick={() => handleVariantChange('sticky')}
                        className={`flex-1 h-9 rounded-lg text-xs font-medium transition-colors ${
                            current.variant === 'sticky'
                                ? 'bg-primary text-primary-foreground shadow-resting'
                                : 'bg-muted text-muted-foreground hover:bg-muted/80'
                        }`}
                    >
                        Sticky
                    </button>
                </div>

                {current.variant === 'sticky' && (
                    <>
                        <p className="text-xs font-medium text-muted-foreground/60 uppercase tracking-wider mb-2.5">Color</p>
                        <div className="flex gap-2 flex-wrap mb-4">
                            {NOTE_COLORS.map((c) => (
                                <button
                                    key={c.value}
                                    onClick={() => handleColorChange(c.value)}
                                    className={`w-7 h-7 rounded-full transition-[colors,transform] ${c.cssClass} ${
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
                        <button
                            key={type}
                            onClick={() => handleAttachmentChange(type)}
className={`flex-1 h-9 rounded-lg text-xs font-medium transition-colors ${
                                attachment.type === type
                                    ? 'bg-primary text-primary-foreground shadow-resting'
                                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                            }`}
                        >
                            {type === 'none' ? 'None' : type === 'washi' ? 'Tape' : 'Pin'}
                        </button>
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
                                    className={`w-7 h-7 rounded-full transition-[colors,transform] ${c.cssClass} ${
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
                                    className={`w-7 h-7 rounded-full transition-[colors,transform] ${c.cssClass} ${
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
