'use client'

import { useEffect, useCallback } from 'react'

interface KeyboardShortcuts {
    onMoodSelect?: (mood: number) => void
    onHabitToggle?: (habitId: string) => void
    onTodoToggle?: (todoId: string) => void
    onAddTodo?: () => void
    onAddHabit?: () => void
}

export function useKeyboardShortcuts(shortcuts: KeyboardShortcuts) {
    const handleKeyDown = useCallback((e: KeyboardEvent) => {
        // Don't trigger shortcuts when typing in inputs
        if (
            e.target instanceof HTMLInputElement ||
            e.target instanceof HTMLTextAreaElement ||
            e.target instanceof HTMLSelectElement ||
            (e.target instanceof HTMLElement && e.target.isContentEditable)
        ) {
            return
        }

        // Mood shortcuts: 1-5
        if (e.key >= '1' && e.key <= '5' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            const mood = parseInt(e.key)
            if (shortcuts.onMoodSelect) {
                e.preventDefault()
                shortcuts.onMoodSelect(mood)
            }
            return
        }

        // Todo shortcuts (Alt+N)
        if (e.key === 'n' && e.altKey && !e.ctrlKey && !e.metaKey) {
            if (shortcuts.onAddTodo) {
                e.preventDefault()
                shortcuts.onAddTodo()
            }
            return
        }

        // Habit shortcuts (Alt+H)
        if (e.key === 'h' && e.altKey && !e.ctrlKey && !e.metaKey) {
            if (shortcuts.onAddHabit) {
                e.preventDefault()
                shortcuts.onAddHabit()
            }
            return
        }
    }, [shortcuts])

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [handleKeyDown])
}
