'use client'

import { useEffect } from 'react'

export default function KeyboardShortcuts() {
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Only trigger with Ctrl/Cmd modifier
            if (!e.ctrlKey && !e.metaKey) return

            // Ctrl+T: Add new todo
            if (e.key === 't' || e.key === 'T') {
                e.preventDefault()
                window.dispatchEvent(new CustomEvent('habitKeyboardAdd', { detail: { type: 'todo' } }))
            }

            // Ctrl+H: Add new habit
            if (e.key === 'h' || e.key === 'H') {
                e.preventDefault()
                window.dispatchEvent(new CustomEvent('habitKeyboardAdd'))
            }

            // Ctrl+N: Add new journal note
            if (e.key === 'n' || e.key === 'N') {
                e.preventDefault()
                window.dispatchEvent(new CustomEvent('openJournalCreator'))
            }
        }

        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [])

    return null
}
