'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { Lock, Unlock } from 'lucide-react'

const STORAGE_KEY = 'dashboard_sections_unlocked'

const UnlockedContext = createContext<boolean>(false)

export function useUnlocked() {
    return useContext(UnlockedContext)
}

export function ReorderProvider({ children }: { children: ReactNode }) {
    const [isUnlocked, setIsUnlocked] = useState(false)
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        setMounted(true)
        const stored = localStorage.getItem(STORAGE_KEY)
        setIsUnlocked(stored === 'true')
    }, [])

    const toggle = () => {
        const newValue = !isUnlocked
        setIsUnlocked(newValue)
        localStorage.setItem(STORAGE_KEY, String(newValue))
    }

    if (!mounted) {
        return <>{children}</>
    }

    return (
        <UnlockedContext.Provider value={isUnlocked}>
            <button
                onClick={toggle}
                className="fixed top-20 right-4 z-40 flex items-center gap-1 px-3 py-2 text-sm bg-muted text-muted-foreground rounded-lg hover:bg-muted/80 transition-colors md:right-8 shadow-lg border border-border"
                title={isUnlocked ? 'Lock sections' : 'Unlock reordering'}
            >
                {isUnlocked ? <Lock size={14} /> : <Unlock size={14} />}
                <span>{isUnlocked ? 'Lock' : 'Reorder'}</span>
            </button>
            {children}
        </UnlockedContext.Provider>
    )
}