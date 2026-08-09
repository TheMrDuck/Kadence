'use client'

import { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react'
import { Lock, Unlock, RotateCcw } from 'lucide-react'

const ORDER_KEY = 'dashboard_section_order'
const LOCK_KEY = 'dashboard_sections_unlocked'
const HIDDEN_KEY = 'dashboard_hidden_sections'
const POSITIONS_KEY = 'dashboard_section_positions'
const CANVAS_HEIGHT_KEY = 'dashboard_canvas_height'

export const DEFAULT_ORDER = [
    'todays-focus', 'daily-streak', 'progress-insights',
    'todo', 'schedule', 'habits', 'prayer', 'exams',
    'quote', 'checkin', 'mood', 'mood-checkin', 'reschedule'
]

export interface SectionPosition {
    x: number // percentage 0-100
    y: number // percentage 0-100
}

// Default positions for a two-column journal layout
const DEFAULT_POSITIONS: Record<string, SectionPosition> = {
    'todays-focus':    { x: 0, y: 0 },
    'mood-checkin':    { x: 0, y: 32 },
    'reschedule':      { x: 0, y: 40 },
    'schedule':        { x: 0, y: 48 },
    'todo':            { x: 0, y: 62 },
    'habits':          { x: 0, y: 78 },
    'daily-streak':    { x: 65, y: 0 },
    'prayer':          { x: 65, y: 18 },
    'exams':           { x: 65, y: 32 },
}

interface ReorderContextType {
    // Legacy sortable (kept for compatibility)
    isUnlocked: boolean
    toggleLock: () => void
    order: string[]
    hiddenSections: Set<string>
    toggleSectionHidden: (id: string) => void
    // Free-form layout
    isEditing: boolean
    positions: Record<string, SectionPosition>
    canvasHeight: number
    updatePosition: (id: string, pos: SectionPosition) => void
    setCanvasHeight: (h: number) => void
    resetLayout: () => void
    enterEditMode: () => void
    exitEditMode: () => void
}

const ReorderContext = createContext<ReorderContextType>({
    isUnlocked: false,
    toggleLock: () => {},
    order: DEFAULT_ORDER,
    hiddenSections: new Set(),
    toggleSectionHidden: () => {},
    isEditing: false,
    positions: DEFAULT_POSITIONS,
    canvasHeight: 0,
    updatePosition: () => {},
    setCanvasHeight: () => {},
    resetLayout: () => {},
    enterEditMode: () => {},
    exitEditMode: () => {},
})

export function useOrder() {
    return useContext(ReorderContext)
}

export function useUnlocked() {
    const { isUnlocked, isEditing } = useContext(ReorderContext)
    return isUnlocked || isEditing
}

export function ReorderProvider({ children }: { children: ReactNode }) {
    const [isUnlocked, setIsUnlocked] = useState(false)
    const [isEditing, setIsEditing] = useState(false)
    const [mounted, setMounted] = useState(false)
    const [order, setOrder] = useState<string[]>(DEFAULT_ORDER)
    const [hiddenSections, setHiddenSections] = useState<Set<string>>(new Set())
    const [positions, setPositions] = useState<Record<string, SectionPosition>>(DEFAULT_POSITIONS)
    const [canvasHeight, setCanvasHeightState] = useState(0)
    const canvasRef = useRef<HTMLDivElement | null>(null)

    useEffect(() => {
        setMounted(true)
        const storedLock = localStorage.getItem(LOCK_KEY)
        const storedOrder = localStorage.getItem(ORDER_KEY)
        const storedHidden = localStorage.getItem(HIDDEN_KEY)
        const storedPositions = localStorage.getItem(POSITIONS_KEY)
        const storedCanvasHeight = localStorage.getItem(CANVAS_HEIGHT_KEY)

        if (storedLock === 'true') setIsUnlocked(true)

        if (storedOrder) {
            try {
                const parsed = JSON.parse(storedOrder) as string[]
                setOrder(parsed)
            } catch {
                setOrder(DEFAULT_ORDER)
            }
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
                    const role = data.data?.role || 'STUDENT'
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

        if (storedPositions) {
            try {
                const parsed = JSON.parse(storedPositions) as Record<string, SectionPosition>
                // Merge with defaults so new sections get default positions
                setPositions({ ...DEFAULT_POSITIONS, ...parsed })
            } catch {
                setPositions(DEFAULT_POSITIONS)
            }
        }

        if (storedCanvasHeight) {
            try {
                setCanvasHeightState(parseInt(storedCanvasHeight))
            } catch {}
        }
    }, [])

    const toggleLock = () => {
        setIsUnlocked(!isUnlocked)
        localStorage.setItem(LOCK_KEY, String(!isUnlocked))
    }

    const enterEditMode = useCallback(() => {
        setIsEditing(true)
    }, [])

    const exitEditMode = useCallback(() => {
        setIsEditing(false)
    }, [])

    const updatePosition = useCallback((id: string, pos: SectionPosition) => {
        setPositions(prev => {
            const next = { ...prev, [id]: pos }
            localStorage.setItem(POSITIONS_KEY, JSON.stringify(next))
            return next
        })
    }, [])

    const setCanvasHeight = useCallback((h: number) => {
        setCanvasHeightState(h)
        localStorage.setItem(CANVAS_HEIGHT_KEY, String(h))
    }, [])

    const resetLayout = useCallback(() => {
        setPositions(DEFAULT_POSITIONS)
        setCanvasHeightState(0)
        setHiddenSections(new Set())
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

    const saveOrder = useCallback((newOrder: string[]) => {
        setOrder(newOrder)
        localStorage.setItem(ORDER_KEY, JSON.stringify(newOrder))
    }, [])

    if (!mounted) {
        return <>{children}</>
    }

    return (
        <ReorderContext.Provider value={{
            isUnlocked,
            toggleLock,
            order,
            hiddenSections,
            toggleSectionHidden,
            isEditing,
            positions,
            canvasHeight,
            updatePosition,
            setCanvasHeight,
            resetLayout,
            enterEditMode,
            exitEditMode,
        }}>
            {children}
        </ReorderContext.Provider>
    )
}
