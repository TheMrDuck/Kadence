'use client'

import { ReactNode } from 'react'
import { useKeyboardShortcuts, KeyboardShortcutsHelp } from '@/hooks/useKeyboardShortcuts'

interface KeyboardShortcutsProviderProps {
    children: ReactNode
}

export default function KeyboardShortcutsProvider({ children }: KeyboardShortcutsProviderProps) {
    const { showHelp, setShowHelp, shortcuts } = useKeyboardShortcuts()

    return (
        <>
            {children}
            <KeyboardShortcutsHelp
                isOpen={showHelp}
                onClose={() => setShowHelp(false)}
                shortcuts={shortcuts}
            />
        </>
    )
}
