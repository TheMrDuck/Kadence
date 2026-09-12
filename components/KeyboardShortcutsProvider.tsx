'use client'

import { useEffect } from 'react'
import { useKeyboardShortcuts, KeyboardShortcutsHelp } from '@/hooks/useKeyboardShortcuts'

interface KeyboardShortcutsProviderProps {
    children: React.ReactNode
}

export default function KeyboardShortcutsProvider({ children }: KeyboardShortcutsProviderProps) {
    const { showHelp, setShowHelp, shortcuts } = useKeyboardShortcuts({
        enabled: true,
    })

    useEffect(() => {
        const handleOpen = () => setShowHelp(true)
        window.addEventListener('openKeyboardShortcuts', handleOpen)
        return () => window.removeEventListener('openKeyboardShortcuts', handleOpen)
    }, [setShowHelp])

    return (
        <>
            {children}

            {/* Keyboard Shortcuts Help Modal */}
            <KeyboardShortcutsHelp
                isOpen={showHelp}
                onClose={() => setShowHelp(false)}
                shortcuts={shortcuts}
            />
        </>
    )
}

