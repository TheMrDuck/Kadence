'use client'

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react'

const ORDER_KEY = 'dashboard_section_order'
const LOCK_KEY = 'dashboard_sections_unlocked'
const HIDDEN_KEY = 'dashboard_hidden_sections'
const POSITIONS_KEY = 'dashboard_section_positions'
const CANVAS_HEIGHT_KEY = 'dashboard_canvas_height'

export const DEFAULT_ORDER = [
    'todays-focus', 'daily-streak', 'progress-insights',
    'todo', 'schedule', 'habits', 'prayer', 'exams',
    'quote', 'checkin', 'mood', 'mood-checkin', 'smart-suggestions'
]

export interface SectionPosition {
    x: number // percentage 0-100
    y: number // percentage 0-100
}

// Default positions — free-form journal canvas (all values are PERCENTAGES)
const DEFAULT_POSITIONS: Record<string, SectionPosition> = {
    'todays-focus':      { x: 2, y: 1 },
    'mood-checkin':      { x: 2, y: 28 },
    'schedule':          { x: 2, y: 40 },
    'todo':              { x: 2, y: 56 },
    'habits':            { x: 2, y: 72 },
    'daily-streak':      { x: 52, y: 1 },
    'prayer':            { x: 52, y: 18 },
    'exams':             { x: 52, y: 34 },
    'smart-suggestions': { x: 52, y: 52 },
}

interface ReorderContextType {
    isEditing: boolean
    positions: Record<string, SectionPosition>
    canvasHeight: number
    updatePosition: (id: string, pos: SectionPosition) => void
    persistPositions: () => void
    setCanvasHeight: (h: number) => void
    resetLayout: () => void
    enterEditMode: () => void
    exitEditMode: () => void
    order: string[]
    hiddenSections: Set<string>
    toggleSectionHidden: (id: string) => void
    // Legacy
    isUnlocked: boolean
    toggleLock: () => void
}

const ReorderContext = createContext<ReorderContextType>({
    isEditing: false,
    positions: DEFAULT_POSITIONS,
    canvasHeight: 0,
    updatePosition: () => {},
    persistPositions: () => {},
    setCanvasHeight: () => {},
    resetLayout: () => {},
    enterEditMode: () => {},
    exitEditMode: () => {},
    order: DEFAULT_ORDER,
    hiddenSections: new Set(),
    toggleSectionHidden: () => {},
    isUnlocked: false,
    toggleLock: () => {},
})

export function useOrder() {
    return useContext(ReorderContext)
}

export function useUnlocked() {
    const { isEditing } = useContext(ReorderContext)
    return isEditing
}

// Draft positions during drag (not persisted until pointerup)
let draftPositions: Record<string, SectionPosition> | null = null

export function ReorderProvider({ children }: { children: ReactNode }) {
    const [isEditing, setIsEditing] = useState(false)
    const [mounted, setMounted] = useState(false)
    const [positions, setPositions] = useState<Record<string, SectionPosition>>(DEFAULT_POSITIONS)
    const [canvasHeight, setCanvasHeightState] = useState(0)
    const [hiddenSections, setHiddenSections] = useState<Set<string>>(new Set())
    const [order] = useState<string[]>(DEFAULT_ORDER)

    useEffect(() => {
        setMounted(true)
        const storedPositions = localStorage.getItem(POSITIONS_KEY)
        const storedCanvasHeight = localStorage.getItem(CANVAS_HEIGHT_KEY)
        const storedHidden = localStorage.getItem(HIDDEN_KEY)

        if (storedPositions) {
            try {
                const parsed = JSON.parse(storedPositions) as Record<string, SectionPosition>
                // Validate and merge with defaults
                const validated: Record<string, SectionPosition> = {}
                for (const [key, val] of Object.entries({ ...DEFAULT_POSITIONS, ...parsed })) {
                    if (val && typeof val.x === 'number' && typeof val.y === 'number') {
                        validated[key] = {
                            x: Math.max(0, Math.min(95, val.x)),
                            y: Math.max(0, Math.min(95, val.y)),
                        }
                    } else {
                        validated[key] = DEFAULT_POSITIONS[key] || { x: 0, y: 0 }
                    }
                }
                setPositions(validated)
            } catch {
                setPositions(DEFAULT_POSITIONS)
            }
        }

        if (storedCanvasHeight) {
            try {
                const h = parseInt(storedCanvasHeight)
                if (h > 0) setCanvasHeightState(h)
            } catch {}
        }

        if (storedHidden) {
            try {
                const parsed = JSON.parse(storedHidden) as string[]
                setHiddenSections(new Set(parsed))
            } catch {}
        } else {
            fetch('/api/settings')
                .then(res => res.json())
                .then(data => {
                    const defaults = new Set<string>(['prayer'])
                    setHiddenSections(defaults)
                    localStorage.setItem(HIDDEN_KEY, JSON.stringify([...defaults]))
                })
                .catch(() => {
                    const defaults = new Set<string>(['prayer'])
                    setHiddenSections(defaults)
                    localStorage.setItem(HIDDEN_KEY, JSON.stringify([...defaults]))
                })
        }
    }, [])

    const enterEditMode = useCallback(() => {
        setIsEditing(true)
    }, [])

    const exitEditMode = useCallback(() => {
        setIsEditing(false)
        draftPositions = null
    }, [])

    // Update position during drag — does NOT write localStorage
    const updatePosition = useCallback((id: string, pos: SectionPosition) => {
        setPositions(prev => {
            const next = { ...prev, [id]: pos }
            draftPositions = next
            return next
        })
    }, [])

    // Persist draft positions to localStorage (called on pointerup)
    const persistPositions = useCallback(() => {
        if (draftPositions) {
            localStorage.setItem(POSITIONS_KEY, JSON.stringify(draftPositions))
        }
    }, [])

    const setCanvasHeight = useCallback((h: number) => {
        setCanvasHeightState(h)
        localStorage.setItem(CANVAS_HEIGHT_KEY, String(h))
    }, [])

    const resetLayout = useCallback(() => {
        setPositions(DEFAULT_POSITIONS)
        setCanvasHeightState(0)
        setHiddenSections(new Set())
        draftPositions = null
        localStorage.removeItem(POSITIONS_KEY)
        localStorage.removeItem(CANVAS_HEIGHT_KEY)
        localStorage.removeItem(HIDDEN_KEY)
    }, [])

    const toggleSectionHidden = useCallback((id: string) => {
        setHiddenSections(prev => {
            const next = new Set(prev)
            if (next.has(id)) {
                next.delete(id)
            } else {
                next.add(id)
            }
            localStorage.setItem(HIDDEN_KEY, JSON.stringify([...next]))
            return next
        })
    }, [])

    // Legacy compatibility
    const toggleLock = useCallback(() => {
        setIsEditing(prev => !prev)
    }, [])

    const isUnlocked = isEditing

    if (!mounted) {
        return <>{children}</>
    }

    return (
        <ReorderContext.Provider value={{
            isEditing,
            positions,
            canvasHeight,
            updatePosition,
            persistPositions,
            setCanvasHeight,
            resetLayout,
            enterEditMode,
            exitEditMode,
            order,
            hiddenSections,
            toggleSectionHidden,
            isUnlocked,
            toggleLock,
        }}>
            {children}
        </ReorderContext.Provider>
    )
}
