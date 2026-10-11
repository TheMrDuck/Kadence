'use client'

import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'
import { Laptop, Moon, Sun } from 'lucide-react'

export default function ThemeToggle() {
    const { theme, setTheme } = useTheme()
    const [mounted, setMounted] = useState(false)

    useEffect(() => setMounted(true), [])

    if (!mounted) return null

    const cycleTheme = () => {
        if (theme === 'dark') setTheme('light')
        else if (theme === 'light') setTheme('system')
        else setTheme('dark')
    }

    const nextLabel =
        theme === 'dark' ? 'Switch to light theme'
        : theme === 'light' ? 'Switch to dark theme'
        : 'Switch to dark theme'

    const activeLabel =
        theme === 'dark' ? 'Dark theme active'
        : theme === 'light' ? 'Light theme active'
        : 'System theme active'

    return (
        <button
            onClick={cycleTheme}
            className="touch-target-sm rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
            aria-label={`${activeLabel}. ${nextLabel}.`}
            title={nextLabel}
        >
            {theme === 'dark' ? (
                <Moon size={15} className="text-amber-200" />
            ) : theme === 'light' ? (
                <Sun size={15} className="text-amber-500" />
            ) : (
                <Laptop size={15} className="text-muted-foreground" />
            )}
        </button>
    )
}
