'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from '@dnd-kit/core'
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { Lock, Unlock, GripVertical } from 'lucide-react'

const ORDER_KEY = 'dashboard_section_order'
const LOCK_KEY = 'dashboard_sections_unlocked'

export const DEFAULT_SECTION_IDS = [
    'todo', 'schedule', 'habits', 'prayer',
    'quote', 'checkin', 'mood', 'quest', 'exams'
] as const

interface ReorderContextType {
    isUnlocked: boolean
    toggleLock: () => void
    order: string[]
    setOrder: (order: string[]) => void
}

const ReorderContext = createContext<ReorderContextType>({
    isUnlocked: false,
    toggleLock: () => {},
    order: [...DEFAULT_SECTION_IDS],
    setOrder: () => {},
})

export function useReorder() {
    return useContext(ReorderContext)
}

export function useUnlocked() {
    const { isUnlocked } = useContext(ReorderContext)
    return isUnlocked
}

export function ReorderProvider({ children }: { children: ReactNode }) {
    const [isUnlocked, setIsUnlocked] = useState(false)
    const [mounted, setMounted] = useState(false)
    const [order, setOrder] = useState<string[]>([...DEFAULT_SECTION_IDS])

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    )

    useEffect(() => {
        setMounted(true)
        const storedLock = localStorage.getItem(LOCK_KEY)
        const storedOrder = localStorage.getItem(ORDER_KEY)

        if (storedLock === 'true') {
            setIsUnlocked(true)
        }

        if (storedOrder) {
            try {
                const parsed = JSON.parse(storedOrder) as string[]
                const valid = parsed.filter(id => DEFAULT_SECTION_IDS.includes(id as typeof DEFAULT_SECTION_IDS[number]))
                const remaining = [...DEFAULT_SECTION_IDS].filter(id => !parsed.includes(id))
                setOrder([...valid, ...remaining])
            } catch {
                setOrder([...DEFAULT_SECTION_IDS])
            }
        }
    }, [])

    const toggleLock = () => {
        const newValue = !isUnlocked
        setIsUnlocked(newValue)
        localStorage.setItem(LOCK_KEY, String(newValue))
    }

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event

        if (over && active.id !== over.id) {
            const oldIndex = order.indexOf(active.id as string)
            const newIndex = order.indexOf(over.id as string)
            const newOrder = arrayMove(order, oldIndex, newIndex)

            setOrder(newOrder)
            localStorage.setItem(ORDER_KEY, JSON.stringify(newOrder))

            console.log('[Reorder] New order:', newOrder)
        }
    }

    if (!mounted) {
        return <>{children}</>
    }

    return (
        <ReorderContext.Provider value={{ isUnlocked, toggleLock, order, setOrder }}>
            <button
                onClick={toggleLock}
                className="fixed top-20 right-4 z-50 flex items-center gap-1 px-3 py-2 text-sm bg-muted text-muted-foreground rounded-lg hover:bg-muted/80 transition-colors md:right-8 shadow-lg border border-border"
                title={isUnlocked ? 'Lock sections' : 'Unlock reordering'}
            >
                {isUnlocked ? <Lock size={14} /> : <Unlock size={14} />}
                <span>{isUnlocked ? 'Lock' : 'Reorder'}</span>
            </button>

            {isUnlocked ? (
                <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                >
                    <SortableContext
                        items={order}
                        strategy={verticalListSortingStrategy}
                    >
                        {children}
                    </SortableContext>
                </DndContext>
            ) : (
                children
            )}
        </ReorderContext.Provider>
    )
}