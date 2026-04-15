'use client'

import { useState, useEffect } from 'react'

interface DashboardSectionsProps {
    children: React.ReactNode[]
    titles: (string | undefined)[]
}

const STORAGE_KEY = 'dashboard_section_order'

export default function DashboardSections({ children, titles }: DashboardSectionsProps) {
    const [isClient, setIsClient] = useState(false)
    const [isEditing, setIsEditing] = useState(false)
    const [order, setOrder] = useState<number[]>(() => {
        if (typeof window === 'undefined') return children.map((_, i) => i)
        const saved = localStorage.getItem(STORAGE_KEY)
        if (saved) {
            try {
                return JSON.parse(saved)
            } catch {
                return children.map((_, i) => i)
            }
        }
        return children.map((_, i) => i)
    })

    useEffect(() => {
        setIsClient(true)
    }, [])

    const moveSection = (fromIndex: number, direction: 'up' | 'down') => {
        const newOrder = [...order]
        const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1
        if (toIndex < 0 || toIndex >= newOrder.length) return
        
        ;[newOrder[fromIndex], newOrder[toIndex]] = [newOrder[toIndex], newOrder[fromIndex]]
        setOrder(newOrder)
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(newOrder))
        } catch (e) {
            console.error('Failed to save order:', e)
        }
    }

    const resetOrder = () => {
        const defaultOrder = children.map((_, i) => i)
        setOrder(defaultOrder)
        try {
            localStorage.removeItem(STORAGE_KEY)
        } catch (e) {
            console.error('Failed to reset:', e)
        }
    }

    if (!isClient) {
        return (
            <div className="space-y-6">
                {children}
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Edit Mode Toggle */}
            <div className="flex justify-end mb-2">
                {isEditing ? (
                    <div className="flex gap-2">
                        <button
                            onClick={resetOrder}
                            className="px-3 py-1.5 text-sm bg-muted text-muted-foreground rounded-lg hover:bg-muted/80"
                        >
                            Reset
                        </button>
                        <button
                            onClick={() => setIsEditing(false)}
                            className="px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
                        >
                            Done
                        </button>
                    </div>
                ) : (
                    <button
                        onClick={() => setIsEditing(true)}
                        className="px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
                    >
                        Reorder Sections
                    </button>
                )}
            </div>

            {/* Render sections with reorder controls */}
            {order.map((originalIndex, displayIndex) => {
                const title = titles[originalIndex]
                return (
                    <div key={originalIndex} className="relative group">
                        {/* Reorder buttons - show in edit mode */}
                        {isEditing && (
                            <div className="absolute -left-10 top-1/2 -translate-y-1/2 flex flex-col gap-1 z-10">
                                <button
                                    onClick={() => moveSection(displayIndex, 'up')}
                                    disabled={displayIndex === 0}
                                    className="w-8 h-8 flex items-center justify-center bg-muted rounded hover:bg-muted/80 disabled:opacity-30 disabled:cursor-not-allowed"
                                    title="Move up"
                                >
                                    ↑
                                </button>
                                <button
                                    onClick={() => moveSection(displayIndex, 'down')}
                                    disabled={displayIndex === order.length - 1}
                                    className="w-8 h-8 flex items-center justify-center bg-muted rounded hover:bg-muted/80 disabled:opacity-30 disabled:cursor-not-allowed"
                                    title="Move down"
                                >
                                    ↓
                                </button>
                            </div>
                        )}
                        {children[originalIndex]}
                    </div>
                )
            })}
        </div>
    )
}