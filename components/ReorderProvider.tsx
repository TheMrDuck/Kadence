'use client'

import { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react'

const ORDER_KEY = 'dashboard_section_order'
const LOCK_KEY = 'dashboard_sections_unlocked'
const HIDDEN_KEY = 'dashboard_hidden_sections'
const PAGES_KEY = 'dashboard_section_pages'
export const DEFAULT_PAGE_ASSIGNMENTS: Record<string, 'left' | 'right'> = {
    'todays-focus': 'left',
    'daily-streak': 'left',
    'mood-checkin': 'left',
    'prayer': 'left',
    'exams': 'left',
    'todo': 'right',
    'habits': 'right',
    'smart-suggestions': 'right',
}
// Obsolete keys from the free-form 2D canvas era — removed on mount and on reset
const OBSOLETE_POSITIONS_KEY = 'dashboard_section_positions'
const OBSOLETE_CANVAS_HEIGHT_KEY = 'dashboard_canvas_height'
const APPEARANCES_KEY = 'dashboard_section_appearances'
const ATTACHMENTS_KEY = 'dashboard_section_attachments'
const ANIMATIONS_KEY = 'dashboard_animations_enabled'
const LAYOUT_READY_KEY = 'dashboard_layout_ready'

export const DEFAULT_ORDER = [
    'todays-focus',
    'daily-streak', 'mood-checkin',
    'todo',
    'habits', 'smart-suggestions',
    'schedule',
    'prayer', 'exams',
    'quote', 'checkin', 'mood', 'progress-insights'
]

export type StickyColor = 'sage' | 'blush' | 'sky' | 'wheat' | 'lavender' | 'cream' | 'orange'

export interface SectionAppearance {
    variant: 'card' | 'sticky'
    color?: StickyColor
}

const DEFAULT_APPEARANCES: Record<string, SectionAppearance> = {
    'daily-streak': { variant: 'card' },
    'prayer':       { variant: 'card' },
}

export type AttachmentType = 'none' | 'washi' | 'pin'
export type WashiColor = 'primary' | 'ochre' | 'rose' | 'sage' | 'sky' | 'lavender' | 'peach'
export type PinColor = 'red' | 'blue' | 'yellow' | 'green' | 'pink' | 'black' | 'white'

export interface SectionAttachment {
    type: AttachmentType
    washiColor?: WashiColor
    pinColor?: PinColor
}

// Validate a stored order array and append any DEFAULT_ORDER sections missing from it
function normalizeOrder(stored: unknown): string[] {
    const clean = Array.isArray(stored)
        ? stored.filter((id): id is string => typeof id === 'string')
        : []
    const seen = new Set(clean)
    return [...clean, ...DEFAULT_ORDER.filter(id => !seen.has(id))]
}

interface ReorderContextType {
    isEditing: boolean
    isDragging: boolean
    setIsDragging: (v: boolean) => void
    resetLayout: () => void
    enterEditMode: () => void
    exitEditMode: () => void
    cancelEditMode: () => void
    order: string[]
    moveSection: (id: string, direction: -1 | 1) => void
    hiddenSections: Set<string>
    toggleSectionHidden: (id: string) => void
    sectionAppearances: Record<string, SectionAppearance>
    getSectionAppearance: (id: string) => SectionAppearance
    setSectionAppearance: (id: string, appearance: SectionAppearance) => void
    sectionAttachments: Record<string, SectionAttachment>
    getSectionAttachment: (id: string) => SectionAttachment
    setSectionAttachment: (id: string, attachment: SectionAttachment) => void
    // Page assignments (two-page living notebook)
    pageAssignments: Record<string, 'left' | 'right'>
    getSectionPage: (id: string) => 'left' | 'right'
    toggleSectionPage: (id: string) => void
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
    resetLayout: () => {},
    enterEditMode: () => {},
    exitEditMode: () => {},
    cancelEditMode: () => {},
    order: DEFAULT_ORDER,
    moveSection: () => {},
    hiddenSections: new Set(),
    toggleSectionHidden: () => {},
    sectionAppearances: DEFAULT_APPEARANCES,
    getSectionAppearance: () => ({ variant: 'card' }),
    setSectionAppearance: () => {},
    sectionAttachments: {},
    getSectionAttachment: () => ({ type: 'none' }),
    setSectionAttachment: () => {},
    pageAssignments: DEFAULT_PAGE_ASSIGNMENTS,
    getSectionPage: (id: string) => DEFAULT_PAGE_ASSIGNMENTS[id] ?? 'left',
    toggleSectionPage: () => {},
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

export function ReorderProvider({ children }: { children: ReactNode }) {
    const [isEditing, setIsEditing] = useState(false)
    const [isDragging, setIsDragging] = useState(false)
    const [mounted, setMounted] = useState(false)
    const [layoutReady, setLayoutReady] = useState(false)
    const [order, setOrderState] = useState<string[]>(DEFAULT_ORDER)
    const [hiddenSections, setHiddenSections] = useState<Set<string>>(new Set())
    const [sectionAppearances, setSectionAppearancesState] = useState<Record<string, SectionAppearance>>(DEFAULT_APPEARANCES)
    const [sectionAttachments, setSectionAttachmentsState] = useState<Record<string, SectionAttachment>>({})
    const [animationsEnabled, setAnimationsEnabledState] = useState(true)
    const [pageAssignments, setPageAssignmentsState] = useState<Record<string, 'left' | 'right'>>(DEFAULT_PAGE_ASSIGNMENTS)
    // Snapshot of section order when entering edit mode (for cancel)
    const preEditOrderRef = useRef<string[] | null>(null)

    useEffect(() => {
        setMounted(true)
        const storedPages = localStorage.getItem(PAGES_KEY)
        if (storedPages) {
            try {
                setPageAssignmentsState({ ...DEFAULT_PAGE_ASSIGNMENTS, ...JSON.parse(storedPages) })
            } catch {}
        }
        const storedHidden = localStorage.getItem(HIDDEN_KEY)

        // Purge obsolete free-form canvas keys (deprecated in Phase 2)
        localStorage.removeItem(OBSOLETE_POSITIONS_KEY)
        localStorage.removeItem(OBSOLETE_CANVAS_HEIGHT_KEY)

        // Restore persisted section order (primary order truth)
        const storedOrder = localStorage.getItem(ORDER_KEY)
        if (storedOrder) {
            try {
                setOrderState(normalizeOrder(JSON.parse(storedOrder)))
            } catch {
                setOrderState(DEFAULT_ORDER)
            }
        }

        // Mark layout as ready after order is loaded
        setLayoutReady(true)

        const PRAYER_MIGRATED_KEY = 'dashboard_prayer_default_visible_v1'
        if (storedHidden) {
            try {
                let parsed = JSON.parse(storedHidden) as string[]
                if (!localStorage.getItem(PRAYER_MIGRATED_KEY)) {
                    parsed = parsed.filter(id => id !== 'prayer')
                    localStorage.setItem(HIDDEN_KEY, JSON.stringify(parsed))
                    localStorage.setItem(PRAYER_MIGRATED_KEY, 'true')
                }
                setHiddenSections(new Set(parsed))
            } catch {}
        } else {
            const defaults = new Set<string>()
            setHiddenSections(defaults)
            localStorage.setItem(HIDDEN_KEY, JSON.stringify([]))
            localStorage.setItem(PRAYER_MIGRATED_KEY, 'true')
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

    // Persist order to localStorage (immediate write per move)
    const persistOrder = useCallback((next: string[]) => {
        localStorage.setItem(ORDER_KEY, JSON.stringify(next))
    }, [])

    // Discrete slot reordering: swap the section with its nearest visible
    // (non-hidden) sibling in the given direction, then persist immediately.
    const moveSection = useCallback((id: string, direction: -1 | 1) => {
        setOrderState(prev => {
            const idx = prev.indexOf(id)
            if (idx === -1) return prev

            let target = idx + direction
            while (target >= 0 && target < prev.length && hiddenSections.has(prev[target])) {
                target += direction
            }
            if (target < 0 || target >= prev.length) return prev

            const next = [...prev]
            const tmp = next[idx]
            next[idx] = next[target]
            next[target] = tmp
            persistOrder(next)
            return next
        })
    }, [hiddenSections, persistOrder])

    const getSectionPage = useCallback((id: string): 'left' | 'right' => {
        return pageAssignments[id] ?? DEFAULT_PAGE_ASSIGNMENTS[id] ?? 'left'
    }, [pageAssignments])

    const toggleSectionPage = useCallback((id: string) => {
        setPageAssignmentsState(prev => {
            const current = prev[id] ?? DEFAULT_PAGE_ASSIGNMENTS[id] ?? 'left'
            const targetPage: 'left' | 'right' = current === 'left' ? 'right' : 'left'
            const next: Record<string, 'left' | 'right'> = { ...prev, [id]: targetPage }
            localStorage.setItem(PAGES_KEY, JSON.stringify(next))
            return next
        })
    }, [])
    const enterEditMode = useCallback(() => {
        preEditOrderRef.current = [...order]
        setIsEditing(true)
    }, [order])

    const exitEditMode = useCallback(() => {
        setIsEditing(false)
        preEditOrderRef.current = null
    }, [])

    const cancelEditMode = useCallback(() => {
        if (preEditOrderRef.current) {
            setOrderState(preEditOrderRef.current)
            persistOrder(preEditOrderRef.current)
        }
        setIsEditing(false)
        preEditOrderRef.current = null
    }, [persistOrder])

    const resetLayout = useCallback(() => {
        setOrderState(DEFAULT_ORDER)
        setHiddenSections(new Set())
        setSectionAppearancesState(DEFAULT_APPEARANCES)
        setSectionAttachmentsState({})
        setAnimationsEnabledState(true)
        persistOrder(DEFAULT_ORDER)
        localStorage.removeItem(OBSOLETE_POSITIONS_KEY)
        localStorage.removeItem(OBSOLETE_CANVAS_HEIGHT_KEY)
        setPageAssignmentsState(DEFAULT_PAGE_ASSIGNMENTS)
        localStorage.removeItem(PAGES_KEY)
        localStorage.removeItem(HIDDEN_KEY)
        localStorage.removeItem(APPEARANCES_KEY)
        localStorage.removeItem(ATTACHMENTS_KEY)
        localStorage.removeItem(ANIMATIONS_KEY)
    }, [persistOrder])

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
            resetLayout,
            enterEditMode,
            exitEditMode,
            cancelEditMode,
            order,
            moveSection,
            hiddenSections,
            toggleSectionHidden,
            sectionAppearances,
            getSectionAppearance,
            setSectionAppearance,
            sectionAttachments,
            getSectionAttachment,
            setSectionAttachment,
            pageAssignments,
            getSectionPage,
            toggleSectionPage,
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
