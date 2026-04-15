'use client'

import { useState, useEffect } from 'react'
import { GripVertical, Lock, Unlock } from 'lucide-react'

interface DashboardSectionsProps {
    children: React.ReactNode
    titles: (string | undefined)[]
}

const STORAGE_KEY = 'dashboard_section_order'

export default function DashboardSections({ children, titles }: DashboardSectionsProps) {
    const [isClient, setIsClient] = useState(false)
    const [isLocked, setIsLocked] = useState(true)

    useEffect(() => {
        setIsClient(true)
    }, [])

    const resetOrder = () => {
        try {
            localStorage.removeItem(STORAGE_KEY)
        } catch (e) {
            console.error('Failed to reset:', e)
        }
    }

    if (!isClient) {
        return <>{children}</>
    }

    return (
        <div className="relative">
            {/* Floating toggle button */}
            <button
                onClick={() => setIsLocked(!isLocked)}
                className="fixed top-20 right-4 z-40 flex items-center gap-1 px-2 py-1 text-xs bg-muted text-muted-foreground rounded hover:bg-muted/80 md:right-8"
                title={isLocked ? 'Click to unlock reordering' : 'Click to lock'}
            >
                {isLocked ? <><Unlock size={12} /> Reorder</> : <><Lock size={12} /> Lock</>}
            </button>

            {/* Children with wrapper */}
            {children}
        </div>
    )
}