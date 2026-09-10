'use client'

import { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react'

const ORDER_KEY = 'dashboard_section_order'
const LOCK_KEY = 'dashboard_sections_unlocked'
const HIDDEN_KEY = 'dashboard_hidden_sections'
const POSITIONS_KEY = 'dashboard_section_positions'
const CANVAS_HEIGHT_KEY = 'dashboard_canvas_height'
const APPEARANCES_KEY = 'dashboard_section_appearances'
const ATTACHMENTS_KEY = 'dashboard_section_attachments'
const ANIMATIONS_KEY = 'dashboard_animations_enabled'
const LAYOUT_READY_KEY = 'dashboard_layout_ready'

export const DEFAULT_ORDER = [
    'todays-focus', 'daily-streak', 'progress-insights',
    'todo', 'schedule', 'habits', 'prayer', 'exams',
    'quote', 'checkin', 'mood', 'mood-checkin', 'smart-suggestions'
]

export interface SectionPosition {
    x: number // percentage 0-100
    y: number // percentage 0-100
}

export interface SectionBounds {
    width: number // percentage 0-100
    height: number // percentage 0-100
}

export type StickyColor = 'sage' | 'blush' | 'sky' | 'wheat' | 'lavender' | 'cream' | 'orange'

export interface SectionAppearance {
    variant: 'card' | 'sticky'
    color?: StickyColor
}

const DEFAULT_APPEARANCES: Record<string, SectionAppearance> = {
    'daily-streak': { variant: 'sticky', color: 'wheat' },
    'prayer':       { variant: 'sticky', color: 'sky' },
}

export type AttachmentType = 'none' | 'washi' | 'pin'
export type WashiColor = 'primary' | 'ochre' | 'rose' | 'sage' | 'sky' | 'lavender' | 'peach'
export type PinColor = 'red' | 'blue' | 'yellow' | 'green' | 'pink' | 'black' | 'white'

export interface SectionAttachment {
    type: AttachmentType
    washiColor?: WashiColor
    pinColor?: PinColor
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
    isDragging: boolean
    setIsDragging: (v: boolean) => void
    positions: Record<string, SectionPosition>
    canvasHeight: number
    updatePosition: (id: string, pos: SectionPosition) => void
    persistPositions: () => void
    setCanvasHeight: (h: number) => void
    resetLayout: () => void
    enterEditMode: () => void
    exitEditMode: () => void
    cancelEditMode: () => void
    order: string[]
    hiddenSections: Set<string>
    toggleSectionHidden: (id: string) => void
    sectionBounds: React.RefObject<Map<string, SectionBounds>>
    sectionAppearances: Record<string, SectionAppearance>
    getSectionAppearance: (id: string) => SectionAppearance
    setSectionAppearance: (id: string, appearance: SectionAppearance) => void
    sectionAttachments: Record<string, SectionAttachment>
    getSectionAttachment: (id: string) => SectionAttachment
    setSectionAttachment: (id: string, attachment: SectionAttachment) => void
    // Animation control
    animationsEnabled: boolean
    setAnimationsEnabled: (enabled: boolean) => void
    // Layout stability
    layoutReady: boolean
    // Legacy
    isUnlocked: boolean
    toggleLock: () => void
}

const ReorderContext = createContext<ReorderContextType>({
    isEditing: false,
    isDragging: false,
    setIsDragging: () => {},
    positions: DEFAULT_POSITIONS,
    canvasHeight: 0,
    updatePosition: () => {},
    persistPositions: () => {},
    setCanvasHeight: () => {},
    resetLayout: () => {},
    enterEditMode: () => {},
    exitEditMode: () => {},
    cancelEditMode: () => {},
    order: DEFAULT_ORDER,
    hiddenSections: new Set(),
    toggleSectionHidden: () => {},
    sectionBounds: { current: new Map() },
    sectionAppearances: DEFAULT_APPEARANCES,
    getSectionAppearance: () => ({ variant: 'card' }),
    setSectionAppearance: () => {},
    sectionAttachments: {},
    getSectionAttachment: () => ({ type: 'none' }),
    setSectionAttachment: () => {},
    animationsEnabled: true,
    setAnimationsEnabled: () => {},
    isUnlocked: false,
    toggleLock: () => {},
    layoutReady: false,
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
    const [isDragging, setIsDragging] = useState(false)
    const [mounted, setMounted] = useState(false)
    const [layoutReady, setLayoutReady] = useState(false)
    const [positions, setPositions] = useState<Record<string, SectionPosition>>(DEFAULT_POSITIONS)
    const [canvasHeight, setCanvasHeightState] = useState(0)
    const [hiddenSections, setHiddenSections] = useState<Set<string>>(new Set())
    const [order] = useState<string[]>(DEFAULT_ORDER)
    const [sectionAppearances, setSectionAppearancesState] = useState<Record<string, SectionAppearance>>(DEFAULT_APPEARANCES)
    const [sectionAttachments, setSectionAttachmentsState] = useState<Record<string, SectionAttachment>>({})
    const [animationsEnabled, setAnimationsEnabledState] = useState(true)
    // Section bounds for alignment — updated by each SectionWrapper after measurement
    const sectionBoundsRef = useRef<Map<string, SectionBounds>>(new Map())
    // Snapshot of positions when entering edit mode (for cancel)
    const preEditPositionsRef = useRef<Record<string, SectionPosition> | null>(null)

    useEffect(() => {
        setMounted(true)
        const storedPositions = localStorage.getItem(POSITIONS_KEY)
        const storedHidden = localStorage.getItem(HIDDEN_KEY)
        const storedCanvasHeight = localStorage.getItem(CANVAS_HEIGHT_KEY)

        // Restore canvas height from localStorage to prevent layout shift on hard refresh/offline
        if (storedCanvasHeight) {
            const parsedHeight = parseInt(storedCanvasHeight, 10)
            if (!isNaN(parsedHeight) && parsedHeight > 0) {
                setCanvasHeightState(parsedHeight)
            }
        }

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

        // Mark layout as ready after positions are loaded
        setLayoutReady(true)

        // Canvas height IS restored from localStorage to prevent layout shift on
        // hard refresh/offline. DashboardCanvas.recalcCanvasHeight only runs
        // on initial mount when no persisted height exists (canvasHeight === 0),
        // so the analytical formula computes the correct height from a clean slate.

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

        const storedAppearances = localStorage.getItem(APPEARANCES_KEY)
        if (storedAppearances) {
            try {
                const parsed = JSON.parse(storedAppearances) as Record<string, SectionAppearance>
                setSectionAppearancesState({ ...DEFAULT_APPEARANCES, ...parsed })
            } catch {
                setSectionAppearancesState(DEFAULT_APPEARANCES)
            }
        }

        const storedAttachments = localStorage.getItem(ATTACHMENTS_KEY)
        if (storedAttachments) {
            try {
                const parsed = JSON.parse(storedAttachments) as Record<string, SectionAttachment>
                setSectionAttachmentsState(parsed)
            } catch {}
        }

        const storedAnimations = localStorage.getItem(ANIMATIONS_KEY)
        if (storedAnimations !== null) {
            setAnimationsEnabledState(storedAnimations !== 'false')
        }

        // Listen for changes from settings page (same tab or other tabs)
        const onStorage = (e: StorageEvent) => {
            if (e.key === ANIMATIONS_KEY) {
                setAnimationsEnabledState(e.newValue !== 'false')
            }
        }
        window.addEventListener('storage', onStorage)
        return () => window.removeEventListener('storage', onStorage)
    }, [])

    const enterEditMode = useCallback(() => {
        preEditPositionsRef.current = { ...positions }
        setIsEditing(true)
    }, [positions])

    const exitEditMode = useCallback(() => {
        setIsEditing(false)
        draftPositions = null
        preEditPositionsRef.current = null
    }, [])

    const cancelEditMode = useCallback(() => {
        if (preEditPositionsRef.current) {
            setPositions(preEditPositionsRef.current)
            localStorage.setItem(POSITIONS_KEY, JSON.stringify(preEditPositionsRef.current))
        }
        setIsEditing(false)
        draftPositions = null
        preEditPositionsRef.current = null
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
        // Persist canvas height to localStorage to prevent layout shift on hard refresh/offline
        if (h > 0) {
            localStorage.setItem(CANVAS_HEIGHT_KEY, h.toString())
        }
    }, [])

    const resetLayout = useCallback(() => {
        setPositions(DEFAULT_POSITIONS)
        setCanvasHeightState(0)
        setHiddenSections(new Set())
        setSectionAppearancesState(DEFAULT_APPEARANCES)
        setSectionAttachmentsState({})
        setAnimationsEnabledState(true)
        draftPositions = null
        localStorage.removeItem(POSITIONS_KEY)
        localStorage.removeItem(CANVAS_HEIGHT_KEY)
        localStorage.removeItem(HIDDEN_KEY)
        localStorage.removeItem(APPEARANCES_KEY)
        localStorage.removeItem(ATTACHMENTS_KEY)
        localStorage.removeItem(ANIMATIONS_KEY)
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

    const getSectionAppearance = useCallback((id: string): SectionAppearance => {
        return sectionAppearances[id] || { variant: 'card' }
    }, [sectionAppearances])

    const setSectionAppearance = useCallback((id: string, appearance: SectionAppearance) => {
        setSectionAppearancesState(prev => {
            const next = { ...prev, [id]: appearance }
            localStorage.setItem(APPEARANCES_KEY, JSON.stringify(next))
            return next
        })
    }, [])

    const getSectionAttachment = useCallback((id: string): SectionAttachment => {
        return sectionAttachments[id] || { type: 'none' }
    }, [sectionAttachments])

    const setSectionAttachment = useCallback((id: string, attachment: SectionAttachment) => {
        setSectionAttachmentsState(prev => {
            const next = { ...prev, [id]: attachment }
            localStorage.setItem(ATTACHMENTS_KEY, JSON.stringify(next))
            return next
        })
    }, [])

    const setAnimationsEnabled = useCallback((enabled: boolean) => {
        setAnimationsEnabledState(enabled)
        localStorage.setItem(ANIMATIONS_KEY, enabled.toString())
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
            isDragging,
            setIsDragging,
            positions,
            canvasHeight,
            updatePosition,
            persistPositions,
            setCanvasHeight,
            resetLayout,
            enterEditMode,
            exitEditMode,
            cancelEditMode,
            order,
            hiddenSections,
            toggleSectionHidden,
            sectionBounds: sectionBoundsRef,
            sectionAppearances,
            getSectionAppearance,
            setSectionAppearance,
            sectionAttachments,
            getSectionAttachment,
            setSectionAttachment,
            animationsEnabled,
            setAnimationsEnabled,
            // Legacy
            isUnlocked,
            toggleLock,
            layoutReady,
        }}>
            {children}
        </ReorderContext.Provider>
    )
}
