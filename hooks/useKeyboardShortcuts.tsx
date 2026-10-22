'use client'

import { useEffect, useCallback, useState, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Keyboard, X } from 'lucide-react'
import { DrawablyButton } from 'drawably/react'

interface KeyboardShortcut {
    key: string
    description: string
    action: () => void
    ctrl?: boolean
    shift?: boolean
    alt?: boolean
}

interface UseKeyboardShortcutsOptions {
    enabled?: boolean
    onComplete?: () => void
}

export function useKeyboardShortcuts(options: UseKeyboardShortcutsOptions = {}) {
    const { enabled = true, onComplete } = options
    const router = useRouter()
    const [showHelp, setShowHelp] = useState(false)

    const shortcuts: KeyboardShortcut[] = useMemo(() => {
        const base: KeyboardShortcut[] = [
            { key: 'k', description: 'Search / Command palette', action: () => { window.dispatchEvent(new CustomEvent('openCommandPalette')) }, alt: true },
            { key: '?', description: 'Show keyboard shortcuts', action: () => setShowHelp(prev => !prev), shift: true },
            { key: 'g', description: 'Go to Goals', action: () => router.push('/goals'), alt: true },
            { key: 'w', description: 'Go to Week', action: () => router.push('/week'), alt: true },
            { key: 'e', description: 'Go to Home', action: () => router.push('/'), alt: true },
            { key: 's', description: 'Go to Stats', action: () => router.push('/stats'), alt: true },
            { key: 'f', description: 'Go to Focus', action: () => router.push('/focus'), alt: true },
            { key: 'n', description: 'New task', action: () => { const el = document.querySelector<HTMLInputElement>('input[aria-label="New task title"]'); el?.focus() }, alt: true },
            { key: 'h', description: 'New habit', action: () => { window.dispatchEvent(new CustomEvent('habitKeyboardAdd')) }, alt: true },
            { key: 't', description: 'Add task (Ctrl+T)', action: () => { window.dispatchEvent(new CustomEvent('habitKeyboardAdd', { detail: { type: 'todo' } })) }, ctrl: true },
            { key: 'h', description: 'Add habit (Ctrl+H)', action: () => { window.dispatchEvent(new CustomEvent('habitKeyboardAdd')) }, ctrl: true },
            { key: 'n', description: 'New journal note (Ctrl+N)', action: () => { window.dispatchEvent(new CustomEvent('openJournalCreator')) }, ctrl: true },
            { key: '1-5', description: 'Quick mood rating', action: () => {} },
            { key: 'Escape', description: 'Close modals / Help', action: () => setShowHelp(false) },
        ]
        if (onComplete) {
            base.push({ key: 'c', description: 'Complete focused block', action: onComplete, alt: true })
        }
        return base
    }, [onComplete, router, setShowHelp])

    const handleKeyDown = useCallback((event: KeyboardEvent) => {
        // Escape always works — close help or blur active element
        if (event.key === 'Escape') {
            if (showHelp) {
                setShowHelp(false)
            } else if (document.activeElement instanceof HTMLElement) {
                document.activeElement.blur()
            }
            return
        }

        // Don't trigger ANY shortcuts when typing in inputs/textareas
        // Check both document.activeElement and event.target (for Portal inputs)
        // Also walk up the DOM tree from event.target to catch nested inputs in Portals
        // Also check for CommandPalette search input specifically (rendered in Portal) via global flag
        const target = event.target as HTMLElement | null
        const isTargetInput = target && (
            target instanceof HTMLInputElement ||
            target instanceof HTMLTextAreaElement ||
            target instanceof HTMLSelectElement ||
            (target instanceof HTMLElement && target.isContentEditable) ||
            target.closest('input, textarea, select, [contenteditable="true"]') !== null
        )
        // Also check for CommandPalette search input specifically (rendered in Portal) via global flag
        const isCommandPaletteInputFocused = (typeof window !== 'undefined' && (window as any).__commandPaletteInputFocused) === true
        const isInputActive =
            document.activeElement instanceof HTMLInputElement ||
            document.activeElement instanceof HTMLTextAreaElement ||
            document.activeElement instanceof HTMLSelectElement ||
            (document.activeElement instanceof HTMLElement && document.activeElement.isContentEditable) ||
            isTargetInput ||
            isCommandPaletteInputFocused

        // If we're in an input/textarea, don't trigger ANY shortcuts
        // (including Shift+?, Alt+K, etc.) — let the input handle the keystroke
        if (isInputActive) {
            // Only allow Escape to close modals/blur
            if (event.key === 'Escape') {
                if (showHelp) {
                    setShowHelp(false)
                } else if (document.activeElement instanceof HTMLElement) {
                    document.activeElement.blur()
                }
            }
            return
        }

        // Escape always works — close help or blur active element
        if (event.key === 'Escape') {
            if (showHelp) {
                setShowHelp(false)
            } else if (document.activeElement instanceof HTMLElement) {
                document.activeElement.blur()
            }
            return
        }

        // Dedicated check for Shift + ? / ? — but NOT when typing in an input/textarea
        const isShiftQuestion = event.key === '?' || (event.key === '/' && event.shiftKey)
        if (isShiftQuestion && !isInputActive) {
            event.preventDefault()
            setShowHelp(prev => !prev)
            return
        }

        // Direct Alt + K (without Shift) opens Search
        const isK = (event.key || '').toLowerCase() === 'k' || event.code === 'KeyK'
        if (event.altKey && !event.shiftKey && isK) {
            event.preventDefault()
            window.dispatchEvent(new CustomEvent('openCommandPalette'))
            return
        }

        // Mood keys 1-5 (only when not in input)
        if (!isInputActive && event.key >= '1' && event.key <= '5' && !event.altKey && !event.ctrlKey && !event.metaKey) {
            const mood = parseInt(event.key)
            window.dispatchEvent(new CustomEvent('moodKeyboardSelect', { detail: { mood } }))
            return
        }

        const shortcut = shortcuts.find(s => {
            if (s.key === '?') {
                return event.key === '?' || (event.key === '/' && event.shiftKey)
            }

            if (s.key === 'k') {
                return (event.altKey && !event.shiftKey && isK) || ((event.ctrlKey || event.metaKey) && isK)
            }

            if (s.key === '1-5') {
                return false
            }

            const keyLower = (s.key || '').toLowerCase()
            const eventKeyLower = (event.key || '').toLowerCase()
            const keyMatch = keyLower === eventKeyLower || event.code === `Key${keyLower.toUpperCase()}`
            
            const ctrlMatch = s.ctrl ? (event.ctrlKey || event.metaKey) : (!event.ctrlKey && !event.metaKey)
            const altMatch = s.alt ? event.altKey : !event.altKey
            const shiftMatch = s.shift ? event.shiftKey : !event.shiftKey

            return keyMatch && ctrlMatch && altMatch && shiftMatch
        })

        if (shortcut) {
            event.preventDefault()
            // Release focus from any input before navigating
            if (document.activeElement instanceof HTMLElement) {
                document.activeElement.blur()
            }
            shortcut.action()
        }
    }, [shortcuts, showHelp])

    useEffect(() => {
        if (!enabled) return

        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [enabled, handleKeyDown])

    return { showHelp, setShowHelp, shortcuts }
}

// Keyboard Shortcuts Help Modal
export function KeyboardShortcutsHelp({
    isOpen,
    onClose,
    shortcuts
}: {
    isOpen: boolean
    onClose: () => void
    shortcuts: KeyboardShortcut[]
}) {
    const modalRef = useRef<HTMLDivElement>(null)
    const previousActiveElementRef = useRef<HTMLElement | null>(null)
    const closeButtonRef = useRef<HTMLButtonElement>(null)

    // Focus trap & focus restoration
    useEffect(() => {
        if (!isOpen) return

        // Save element that was focused before opening
        previousActiveElementRef.current = (document.activeElement as HTMLElement) || null

        // Move focus into the modal
        const focusTimer = setTimeout(() => {
            closeButtonRef.current?.focus()
        }, 30)

        const handleModalKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault()
                onClose()
                return
            }

            if (e.key === 'Tab' && modalRef.current) {
                const focusable = modalRef.current.querySelectorAll<HTMLElement>(
                    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
                )
                if (focusable.length === 0) {
                    e.preventDefault()
                    return
                }

                const firstEl = focusable[0]
                const lastEl = focusable[focusable.length - 1]

                if (e.shiftKey) {
                    if (document.activeElement === firstEl || !modalRef.current.contains(document.activeElement)) {
                        e.preventDefault()
                        lastEl.focus()
                    }
                } else {
                    if (document.activeElement === lastEl || !modalRef.current.contains(document.activeElement)) {
                        e.preventDefault()
                        firstEl.focus()
                    }
                }
            }
        }

        document.addEventListener('keydown', handleModalKeyDown)

        return () => {
            clearTimeout(focusTimer)
            document.removeEventListener('keydown', handleModalKeyDown)
            // Restore focus when closing (after DOM unmount tick)
            setTimeout(() => {
                const prev = previousActiveElementRef.current
                if (prev && prev !== document.body && typeof prev.focus === 'function' && document.body.contains(prev)) {
                    prev.focus()
                } else {
                    const triggerBtn = document.querySelector<HTMLElement>('button[aria-label="Keyboard shortcuts"]')
                    triggerBtn?.focus()
                }
            }, 50)
        }
    }, [isOpen, onClose])

    if (!isOpen) return null

    return (
        <div
            className="fixed inset-0 bg-scrim/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
            onClick={onClose}
            role="presentation"
        >
            <div
                ref={modalRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="shortcuts-modal-title"
                className="bg-card border border-border/80 rounded-xl p-6 max-w-md w-full shadow-2xl animate-scale-in paper-grain relative"
                onClick={e => e.stopPropagation()}
            >
                {/* Washi tape header marker */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-16 h-2.5 bg-primary/25 rounded-b-xs border-b border-primary/40 pointer-events-none" />

                <div className="flex items-center justify-between mb-5">
                    <h2 id="shortcuts-modal-title" className="text-lg font-serif font-bold text-foreground flex items-center gap-2.5">
                        <Keyboard size={20} className="text-primary" />
                        Journal Desk Shortcuts
                    </h2>
                    <DrawablyButton
                        ref={closeButtonRef}
                        variant="outline"
                        tone="neutral"
                        onClick={onClose}
                        aria-label="Close keyboard shortcuts modal"
                        title="Close (Escape)"
                        className="p-1.5 cursor-pointer text-muted-foreground hover:text-foreground"
                    >
                        <X size={16} />
                    </DrawablyButton>
                </div>

                <div className="space-y-0.5">
                    {shortcuts.map((shortcut, index) => (
                        <div
                            key={`${shortcut.key}-${shortcut.description}`}
                            className="flex items-center justify-between py-2.5 px-2 rounded-md hover:bg-secondary/40 transition-colors border-b border-dashed border-border/30 last:border-0"
                            style={{ animationDelay: `${index * 50}ms` }}
                        >
                            <span className="text-xs text-muted-foreground font-body">
                                {shortcut.description}
                            </span>
                            <kbd className="px-2.5 py-1 bg-secondary/60 rounded text-xs font-mono text-foreground border border-border/60">
                                {shortcut.ctrl && (
                                    <span className="text-muted-foreground mr-1">Ctrl</span>
                                )}
                                {shortcut.alt && (
                                    <span className="text-muted-foreground mr-1">Alt</span>
                                )}
                                {shortcut.shift && (
                                    <span className="text-muted-foreground mr-1">Shift</span>
                                )}
                                {shortcut.key === '?' ? '?' : shortcut.key === '1-5' ? '1-5' : shortcut.key.toUpperCase()}
                            </kbd>
                        </div>
                    ))}
                </div>

                <div className="mt-5 pt-3 border-t border-dashed border-border/50">
                    <p className="text-muted-foreground/80 text-xs text-center font-body italic">
                        <kbd className="px-1.5 py-0.5 bg-secondary/50 border border-border/40 rounded text-[10px] font-mono">Alt</kbd> + <kbd className="px-1.5 py-0.5 bg-secondary/50 border border-border/40 rounded text-[10px] font-mono">K</kbd> to search anywhere
                    </p>
                </div>
            </div>
        </div>
    )
}
