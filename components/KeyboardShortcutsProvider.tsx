'use client'

import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'

interface KeyboardShortcutsProviderProps {
    children: React.ReactNode
}

export default function KeyboardShortcutsProvider({ children }: KeyboardShortcutsProviderProps) {
    useKeyboardShortcuts({
        onMoodSelect: (mood) => {
            window.dispatchEvent(new CustomEvent('moodKeyboardSelect', { detail: { mood } }))
        },
        onAddTodo: () => {
            const todoInput = document.querySelector<HTMLInputElement>('input[aria-label="New task title"]')
            if (todoInput) {
                todoInput.focus()
            }
        },
        onAddHabit: () => {
            window.dispatchEvent(new CustomEvent('habitKeyboardAdd'))
        },
    })

    return (
        <>
            {children}
            <div className="fixed bottom-4 left-4 z-50">
                <div className="text-[10px] text-muted-foreground/40 bg-background/80 backdrop-blur-sm px-2 py-1 rounded border border-border/30">
                    <kbd className="px-1 py-0.5 bg-muted rounded text-[10px]">1</kbd>-<kbd className="px-1 py-0.5 bg-muted rounded text-[10px]">5</kbd> mood · <kbd className="px-1 py-0.5 bg-muted rounded text-[10px]">Alt</kbd>+<kbd className="px-1 py-0.5 bg-muted rounded text-[10px]">N</kbd> todo · <kbd className="px-1 py-0.5 bg-muted rounded text-[10px]">Alt</kbd>+<kbd className="px-1 py-0.5 bg-muted rounded text-[10px]">H</kbd> habit
                </div>
            </div>
        </>
    )
}
