'use client'

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react'
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
    DragOverEvent,
    DragStartEvent,
} from '@dnd-kit/core'
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { Lock, Unlock } from 'lucide-react'

const ORDER_KEY = 'dashboard_section_order'
const LOCK_KEY = 'dashboard_sections_unlocked'
const HIDDEN_KEY = 'dashboard_hidden_sections'

export const DEFAULT_ORDER = [
    'todays-focus', 'daily-streak', 'progress-insights',
    'todo', 'schedule', 'habits', 'prayer', 'exams',
    'quote', 'checkin', 'mood'
]

interface ReorderContextType {
    isUnlocked: boolean
    toggleLock: () => void
    order: string[]
    hiddenSections: Set<string>
    toggleSectionHidden: (id: string) => void
}

const ReorderContext = createContext<ReorderContextType>({
    isUnlocked: false,
    toggleLock: () => {},
    order: DEFAULT_ORDER,
    hiddenSections: new Set(),
    toggleSectionHidden: () => {},
})

export function useOrder() {
    return useContext(ReorderContext)
}

export function useUnlocked() {
    const { isUnlocked } = useContext(ReorderContext)
    return isUnlocked
}

export function ReorderProvider({ children }: { children: ReactNode }) {
    const [isUnlocked, setIsUnlocked] = useState(false)
    const [mounted, setMounted] = useState(false)
    const [order, setOrder] = useState<string[]>(DEFAULT_ORDER)
    const [hiddenSections, setHiddenSections] = useState<Set<string>>(new Set())

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    )

    useEffect(() => {
        setMounted(true)
        const storedLock = localStorage.getItem(LOCK_KEY)
        const storedOrder = localStorage.getItem(ORDER_KEY)
        const storedHidden = localStorage.getItem(HIDDEN_KEY)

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
            // First-time users: set role-based defaults
            fetch('/api/settings')
                .then(res => res.json())
                .then(data => {
                    const role = data.data?.role || 'STUDENT'
                    const defaults = new Set<string>(['prayer'])
                    setHiddenSections(defaults)
                    localStorage.setItem(HIDDEN_KEY, JSON.stringify([...defaults]))
                })
                .catch(() => {
                    // Fallback: hide prayer by default
                    const defaults = new Set<string>(['prayer'])
                    setHiddenSections(defaults)
                    localStorage.setItem(HIDDEN_KEY, JSON.stringify([...defaults]))
                })
        }
    }, [])

    const toggleLock = () => {
        setIsUnlocked(!isUnlocked)
        localStorage.setItem(LOCK_KEY, String(!isUnlocked))
    }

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

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event

        if (over && active.id !== over.id) {
            const oldIndex = order.indexOf(active.id as string)
            const newIndex = order.indexOf(over.id as string)

            if (oldIndex !== -1 && newIndex !== -1) {
                saveOrder(arrayMove(order, oldIndex, newIndex))
            }
        }
    }

    if (!mounted) {
        return <>{children}</>
    }

    return (
        <ReorderContext.Provider value={{ isUnlocked, toggleLock, order, hiddenSections, toggleSectionHidden }}>
            <button
                onClick={toggleLock}
                className="fixed top-20 right-4 z-50 flex items-center gap-1 px-3 py-2 text-sm bg-muted text-muted-foreground rounded-lg hover:bg-muted/80 transition-colors md:right-8 shadow-lg border border-border min-h-[44px]"
                aria-label={isUnlocked ? 'Lock section order' : 'Unlock section order for reordering'}
            >
                {isUnlocked ? <Lock size={14} /> : <Unlock size={14} />}
                <span>{isUnlocked ? 'Lock' : 'Reorder'}</span>
            </button>

            {isUnlocked ? (
                <DndContext
                    id="dashboard-reorder-dnd"
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                >

                    <SortableContext items={order} strategy={verticalListSortingStrategy}>
                        {children}
                    </SortableContext>
                </DndContext>
            ) : (
                children
            )}
        </ReorderContext.Provider>
    )
}