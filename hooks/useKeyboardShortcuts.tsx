'use client'

import { useEffect, useCallback, useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'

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
            { key: 'k', description: 'Search / Command palette', action: () => { window.dispatchEvent(new CustomEvent('openCommandPalette')) }, ctrl: true },
            { key: '?', description: 'Show keyboard shortcuts', action: () => setShowHelp(prev => !prev), shift: true },
            { key: 'g', description: 'Go to Goals', action: () => router.push('/goals'), alt: true },
            { key: 'w', description: 'Go to Week', action: () => router.push('/week'), alt: true },
            { key: 'h', description: 'Go to Home', action: () => router.push('/'), alt: true },
            { key: 's', description: 'Go to Stats', action: () => router.push('/stats'), alt: true },
            { key: 'f', description: 'Go to Focus', action: () => router.push('/focus'), alt: true },
            { key: '1', description: 'Select mood (1-5)', action: () => {} },
            { key: 'n', description: 'New task', action: () => { const el = document.querySelector<HTMLInputElement>('input[aria-label="New task title"]'); el?.focus() }, alt: true },
            { key: 'h', description: 'New habit', action: () => { window.dispatchEvent(new CustomEvent('habitKeyboardAdd')) }, alt: true },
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

        const shortcut = shortcuts.find(s => {
            // For ? key, check the actual character
            if (s.key === '?') {
                return event.key === '?'
            }
            const keyMatch = (s.key || '').toLowerCase() === (event.key || '').toLowerCase()
            const ctrlMatch = s.ctrl ? event.ctrlKey || event.metaKey : !event.ctrlKey && !event.metaKey
            const shiftMatch = s.shift ? event.shiftKey : !event.shiftKey
            const altMatch = s.alt ? event.altKey : !event.altKey
            return keyMatch && ctrlMatch && shiftMatch && altMatch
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
    if (!isOpen) return null

    return (
        <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
            onClick={onClose}
        >
            <div
                className="bg-card border border-border rounded-2xl p-6 max-w-md w-full shadow-2xl animate-scale-in"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-foreground flex items-center gap-3">
                        <span className="text-2xl">⌨️</span>
                        Keyboard Shortcuts
                    </h2>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 rounded-lg bg-secondary hover:bg-secondary/80 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                    >
                        ✕
                    </button>
                </div>

                <div className="space-y-1">
                    {shortcuts.map((shortcut, index) => (
                        <div
                            key={shortcut.key}
                            className="flex items-center justify-between py-3 px-2 rounded-lg hover:bg-secondary/50 transition-colors"
                            style={{ animationDelay: `${index * 50}ms` }}
                        >
                            <span className="text-muted-foreground">
                                {shortcut.description}
                            </span>
                            <kbd className="px-3 py-1.5 bg-secondary rounded-lg text-sm font-mono text-foreground border border-border shadow-sm">
                                {shortcut.ctrl && (
                                    <span className="text-muted-foreground mr-1">Ctrl</span>
                                )}
                                {shortcut.alt && (
                                    <span className="text-muted-foreground mr-1">Alt</span>
                                )}
                                {shortcut.shift && (
                                    <span className="text-muted-foreground mr-1">Shift</span>
                                )}
                                {shortcut.key === '?' ? '?' : shortcut.key === '1' ? '1-5' : shortcut.key.toUpperCase()}
                            </kbd>
                        </div>
                    ))}
                </div>

                <div className="mt-6 pt-4 border-t border-border">
                    <p className="text-muted-foreground text-sm text-center">
                        <kbd className="px-2 py-0.5 bg-secondary rounded text-xs font-mono">Ctrl</kbd> + <kbd className="px-2 py-0.5 bg-secondary rounded text-xs font-mono">K</kbd> to search
                    </p>
                </div>
            </div>
        </div>
    )
}
