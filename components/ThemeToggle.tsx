'use client'

import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'
import { Laptop, Moon, Sun } from 'lucide-react'
import { DrawablyButton } from 'drawably/react'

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
        <DrawablyButton
            variant="outline"
            tone="neutral"
            onClick={cycleTheme}
            className="p-1.5 cursor-pointer text-muted-foreground hover:text-foreground"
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
        </DrawablyButton>
    )
}
