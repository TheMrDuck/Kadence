'use client'

import { useEffect, useCallback, useState } from 'react'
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

    const shortcuts: KeyboardShortcut[] = [
        { key: '?', description: 'Show keyboard shortcuts', action: () => setShowHelp(prev => !prev), shift: true },
        { key: 'g', description: 'Go to Goals', action: () => router.push('/goals') },
        { key: 'w', description: 'Go to Week', action: () => router.push('/week') },
        { key: 'h', description: 'Go to Home', action: () => router.push('/') },
        { key: 's', description: 'Go to Stats', action: () => router.push('/stats') },
        { key: 'Escape', description: 'Close modals / Help', action: () => setShowHelp(false) },
    ]

    if (onComplete) {
        shortcuts.push({ key: 'c', description: 'Complete focused block', action: onComplete })
    }

    const handleKeyDown = useCallback((event: KeyboardEvent) => {
        // Ignore if typing in an input
        if (
            event.target instanceof HTMLInputElement ||
            event.target instanceof HTMLTextAreaElement ||
            event.target instanceof HTMLSelectElement
        ) {
            return
        }

        const shortcut = shortcuts.find(s => {
            // For ? key, check the actual character
            if (s.key === '?') {
                return event.key === '?'
            }
            const keyMatch = s.key.toLowerCase() === event.key.toLowerCase()
            const ctrlMatch = s.ctrl ? event.ctrlKey || event.metaKey : !event.ctrlKey && !event.metaKey
            const shiftMatch = s.shift ? event.shiftKey : !event.shiftKey
            const altMatch = s.alt ? event.altKey : !event.altKey
            return keyMatch && ctrlMatch && shiftMatch && altMatch
        })

        if (shortcut) {
            event.preventDefault()
            shortcut.action()
        }
    }, [shortcuts])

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
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={onClose}
        >
            <div
                className="bg-background border border-border rounded-2xl p-6 max-w-md w-full shadow-xl"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                        ⌨️ Keyboard Shortcuts
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-muted-foreground hover:text-foreground text-xl"
                    >
                        ✕
                    </button>
                </div>

                <div className="space-y-2">
                    {shortcuts.map(shortcut => (
                        <div
                            key={shortcut.key}
                            className="flex items-center justify-between py-2 border-b border-border/50 last:border-0"
                        >
                            <span className="text-muted-foreground text-sm">
                                {shortcut.description}
                            </span>
                            <kbd className="px-2 py-1 bg-secondary rounded text-xs font-mono text-foreground">
                                {shortcut.ctrl && 'Ctrl + '}
                                {shortcut.alt && 'Alt + '}
                                {shortcut.key === '?' ? '?' : shortcut.key.toUpperCase()}
                            </kbd>
                        </div>
                    ))}
                </div>

                <p className="text-muted-foreground text-xs mt-4 text-center">
                    Press <kbd className="px-1 bg-secondary rounded">?</kbd> to toggle this help
                </p>
            </div>
        </div>
    )
}
