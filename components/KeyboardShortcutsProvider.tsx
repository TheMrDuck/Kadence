'use client'

import { useKeyboardShortcuts, KeyboardShortcutsHelp } from '@/hooks/useKeyboardShortcuts'

interface KeyboardShortcutsProviderProps {
    children: React.ReactNode
}

export default function KeyboardShortcutsProvider({ children }: KeyboardShortcutsProviderProps) {
    const { showHelp, setShowHelp, shortcuts } = useKeyboardShortcuts({
        enabled: true,
    })

    return (
        <>
            {children}

            {/* Clean, compact Help shortcut trigger (replaces overflowing pill) */}
            <div className="fixed bottom-4 left-4 z-40 hidden sm:block">
                <button
                    onClick={() => setShowHelp(true)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-card/90 hover:bg-secondary border border-border text-muted-foreground hover:text-foreground shadow-resting backdrop-blur-md transition-[colors,transform] hover:scale-105"
                    title="Keyboard shortcuts (Shift + ?)"
                    aria-label="Keyboard shortcuts"
                >
                    <span className="text-[11px] md:text-xs font-medium">Shortcuts</span>
                    <kbd className="px-1.5 py-0.5 bg-secondary text-[10px] md:text-sm font-mono rounded border border-border text-foreground">
                        Shift + ?
                    </kbd>
                </button>
            </div>

            {/* Keyboard Shortcuts Help Modal */}
            <KeyboardShortcutsHelp
                isOpen={showHelp}
                onClose={() => setShowHelp(false)}
                shortcuts={shortcuts}
            />
        </>
    )
}

