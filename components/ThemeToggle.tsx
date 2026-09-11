'use client'

import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'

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

    const label = theme === 'dark' ? 'Dark mode' : theme === 'light' ? 'Light mode' : 'System preference'

    return (
        <button
            onClick={cycleTheme}
            className="touch-target-sm rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
            aria-label={`Theme: ${label}. Click to cycle.`}
            title={label}
        >
            <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                className="transition-transform duration-200"
            >
                {theme === 'dark' ? (
                    <path
                        d="M8 1C4.5 1 1.5 4 1.5 8C1.5 11 3.5 13.5 6.5 14L5 16H8.5C12 16 14.5 13 14.5 8.5C14.5 5 12 1 8 1Z"
                        stroke="currentColor"
                        strokeWidth="1.25"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                ) : theme === 'light' ? (
                    <circle cx="8" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.25" />
                ) : (
                    <>
                        <rect x="2" y="3" width="12" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.25" />
                        <path d="M5 15H11" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
                        <path d="M8 12V15" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
                    </>
                )}
            </svg>
        </button>
    )
}
