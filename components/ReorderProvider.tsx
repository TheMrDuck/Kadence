'use client'

import { createContext, useContext, useState, useEffect, ReactNode, useCallback, Children, isValidElement } from 'react'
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
import { Lock, Unlock } from 'lucide-react'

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

export function useUnlocked() {
    const { isUnlocked } = useContext(ReorderContext)
    return isUnlocked
}

export function useOrder() {
    const { order } = useContext(ReorderContext)
    return order
}

function getChildId(child: React.ReactElement): string {
    const props = child.props as { id?: string; title?: string }
    return props.id || `section-${props.title?.toLowerCase().replace(/\s+/g, '-')}`
}

function ReorderChildren({ children, order }: { children: ReactNode; order: string[] }) {
    const childArray = Children.toArray(children)
    
    // Create a map of id -> child
    const childMap = new Map<string, React.ReactElement>()
    childArray.forEach((child) => {
        if (isValidElement(child)) {
            const id = getChildId(child as React.ReactElement)
            childMap.set(id, child as React.ReactElement)
        }
    })
    
    // Render in order
    const orderedChildren = order
        .map(id => childMap.get(id))
        .filter(Boolean)
    
    return <>{orderedChildren}</>
}

export function ReorderProvider({ children }: { children: ReactNode }) {
    const [isUnlocked, setIsUnlocked] = useState(false)
    const [mounted, setMounted] = useState(false)
    const [order, setOrder] = useState<string[]>([...DEFAULT_SECTION_IDS])

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    )

    useEffect(() => {
        setMounted(true)
        const storedLock = localStorage.getItem(LOCK_KEY)
        const storedOrder = localStorage.getItem(ORDER_KEY)

        if (storedLock === 'true') setIsUnlocked(true)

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
        setIsUnlocked(!isUnlocked)
        localStorage.setItem(LOCK_KEY, String(!isUnlocked))
    }

    const setOrderHandler = useCallback((newOrder: string[]) => {
        setOrder(newOrder)
        localStorage.setItem(ORDER_KEY, JSON.stringify(newOrder))
    }, [])

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event
        console.log('[ReorderProvider] DragEnd:', { active: active.id, over: over?.id })

        if (over && active.id !== over.id) {
            const oldIndex = order.indexOf(active.id as string)
            const newIndex = order.indexOf(over.id as string)
            console.log('[ReorderProvider] Moving from', oldIndex, 'to', newIndex)
            
            if (oldIndex !== -1 && newIndex !== -1) {
                const newOrder = arrayMove(order, oldIndex, newIndex)
                console.log('[ReorderProvider] New order:', newOrder)
                setOrderHandler(newOrder)
            }
        }
    }

    if (!mounted) {
        return <>{children}</>
    }

    return (
        <ReorderContext.Provider value={{ isUnlocked, toggleLock, order, setOrder: setOrderHandler }}>
            <button
                onClick={toggleLock}
                className="fixed top-20 right-4 z-50 flex items-center gap-1 px-3 py-2 text-sm bg-muted text-muted-foreground rounded-lg hover:bg-muted/80 transition-colors md:right-8 shadow-lg border border-border"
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
                    <SortableContext items={order} strategy={verticalListSortingStrategy}>
                        <ReorderChildren children={children} order={order} />
                    </SortableContext>
                </DndContext>
            ) : (
                <ReorderChildren children={children} order={order} />
            )}
        </ReorderContext.Provider>
    )
}