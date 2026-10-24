'use client'

import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { DrawablyButton } from 'drawably/react'

export default function ThemeToggle() {
    const { theme, setTheme, resolvedTheme } = useTheme()
    const [mounted, setMounted] = useState(false)

    useEffect(() => setMounted(true), [])

    if (!mounted) {
        return (
            <div className="h-8 w-8" aria-hidden="true" />
        )
    }

    const currentTheme = resolvedTheme || theme || 'dark'
    const isDark = currentTheme === 'dark'

    const toggleTheme = () => {
        setTheme(isDark ? 'light' : 'dark')
    }

    const nextLabel = isDark ? 'Switch to light theme' : 'Switch to dark theme'
    const activeLabel = isDark ? 'Dark theme active' : 'Light theme active'

    return (
        <DrawablyButton
            variant="outline"
            tone="neutral"
            onClick={toggleTheme}
            className="h-8 w-8 p-0 cursor-pointer text-muted-foreground hover:text-foreground flex items-center justify-center"
            aria-label={`${activeLabel}. ${nextLabel}.`}
            title={nextLabel}
        >
            {isDark ? (
                <Sun size={15} className="text-amber-400" />
            ) : (
                <Moon size={15} className="text-amber-600" />
            )}
        </DrawablyButton>
    )
}
