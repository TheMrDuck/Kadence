'use client'

import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'

/**
 * Auto theme scheduling - switches between light and dark mode based on time of day
 */
export default function ThemeScheduler({ embedded = false }: { embedded?: boolean }) {
    const { setTheme, theme } = useTheme()
    const [autoSchedule, setAutoSchedule] = useState(false)
    const [lightStart, setLightStart] = useState(7) // 7 AM
    const [darkStart, setDarkStart] = useState(19)  // 7 PM

    useEffect(() => {
        // Load settings from localStorage
        const savedAutoSchedule = localStorage.getItem('themeAutoSchedule')
        const savedLightStart = localStorage.getItem('themeLightStart')
        const savedDarkStart = localStorage.getItem('themeDarkStart')

        if (savedAutoSchedule === 'true') {
            setAutoSchedule(true)
        }
        if (savedLightStart) setLightStart(parseInt(savedLightStart))
        if (savedDarkStart) setDarkStart(parseInt(savedDarkStart))
    }, [])

    useEffect(() => {
        if (!autoSchedule) return

        const checkAndUpdateTheme = () => {
            const hour = new Date().getHours()
            const shouldBeLight = hour >= lightStart && hour < darkStart
            const newTheme = shouldBeLight ? 'light' : 'dark'

            if (theme !== newTheme) {
                setTheme(newTheme)
            }
        }

        // Check immediately
        checkAndUpdateTheme()

        // Check every minute
        const interval = setInterval(checkAndUpdateTheme, 60000)
        return () => clearInterval(interval)
    }, [autoSchedule, lightStart, darkStart, theme, setTheme])

    const toggleAutoSchedule = () => {
        const newValue = !autoSchedule
        setAutoSchedule(newValue)
        localStorage.setItem('themeAutoSchedule', newValue.toString())
    }

    const updateLightStart = (hour: number) => {
        setLightStart(hour)
        localStorage.setItem('themeLightStart', hour.toString())
    }

    const updateDarkStart = (hour: number) => {
        setDarkStart(hour)
        localStorage.setItem('themeDarkStart', hour.toString())
    }

    const content = (
        <>
            <h2 className="text-xl font-semibold flex items-center gap-2">
                🌗 Auto Theme
            </h2>

            <div className="flex items-center justify-between">
                <div>
                    <span className="text-sm">Schedule theme changes</span>
                    <p className="text-xs text-muted-foreground">Uses your device&apos;s local time</p>
                </div>
                <span className="touch-target-sm">
                    <button
                        onClick={toggleAutoSchedule}
                        className={`relative w-12 h-6 rounded-full transition-colors ${autoSchedule ? 'bg-primary' : 'bg-muted'
                            }`}
                        aria-label={autoSchedule ? 'Disable auto theme scheduling' : 'Enable auto theme scheduling'}
                        role="switch"
                        aria-checked={autoSchedule}
                    >
                        <span
                            className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${autoSchedule ? 'translate-x-6' : ''
                                }`}
                        />
                    </button>
                </span>
            </div>

            {autoSchedule && (
                <div className="grid grid-cols-2 gap-4 pt-2">
                    <div>
                        <label htmlFor="light-mode-time" className="block text-xs text-muted-foreground mb-1">
                            ☀️ Light mode at
                        </label>
                        <select
                            id="light-mode-time"
                            value={lightStart}
                            onChange={(e) => updateLightStart(parseInt(e.target.value))}
                            className="w-full p-2 rounded-lg bg-secondary border border-border text-sm"
                        >
                            {Array.from({ length: 12 }, (_, i) => i + 5).map(hour => (
                                <option key={hour} value={hour}>
                                    {hour === 12 ? '12:00 PM' : hour > 12 ? `${hour - 12}:00 PM` : `${hour}:00 AM`}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="dark-mode-time" className="block text-xs text-muted-foreground mb-1">
                            🌙 Dark mode at
                        </label>
                        <select
                            id="dark-mode-time"
                            value={darkStart}
                            onChange={(e) => updateDarkStart(parseInt(e.target.value))}
                            className="w-full p-2 rounded-lg bg-secondary border border-border text-sm"
                        >
                            {Array.from({ length: 8 }, (_, i) => i + 17).map(hour => (
                                <option key={hour} value={hour}>
                                    {hour === 24 ? '12:00 AM' : hour > 12 ? `${hour - 12}:00 PM` : `${hour}:00 PM`}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            )}
        </>
    )

    if (embedded) {
        return <div className="space-y-4">{content}</div>
    }

    return (
        <div className="space-y-4 bg-card p-6 rounded-xl border border-border">
            {content}
        </div>
    )
}
