'use client'

import { useEffect } from 'react'
import { initTheme } from './ThemeCustomizer'

/**
 * Re-applies the user's saved accent color on every page load.
 * Mount this in the root layout so theme persists across navigations.
 */
export default function ThemeInitializer() {
    useEffect(() => {
        initTheme()
    }, [])
    return null
}
