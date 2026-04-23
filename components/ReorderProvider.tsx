'use client'

import { createContext, useContext, useState, useEffect, ReactNode, useCallback, isValidElement, Children, cloneElement } from 'react'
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
    setOrder: (order: string[] | ((prev: string[]) => string[])) => void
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
    const [order, setOrderState] = useState<string[]>([...DEFAULT_SECTION_IDS])

    console.log('[ReorderProvider] Rendering, order:', order, 'isUnlocked:', isUnlocked)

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

        console.log('[ReorderProvider] Initializing, storedLock:', storedLock, 'storedOrder:', storedOrder)

        if (storedLock === 'true') {
            setIsUnlocked(true)
        }

        if (storedOrder) {
            try {
                const parsed = JSON.parse(storedOrder) as string[]
                console.log('[ReorderProvider] Parsed order:', parsed)
                const valid = parsed.filter(id => DEFAULT_SECTION_IDS.includes(id as typeof DEFAULT_SECTION_IDS[number]))
                const remaining = [...DEFAULT_SECTION_IDS].filter(id => !parsed.includes(id))
                const newOrder = [...valid, ...remaining]
                setOrderState(newOrder)
                console.log('[ReorderProvider] Set initial order:', newOrder)
            } catch (e) {
                console.log('[ReorderProvider] Parse error, using default')
                setOrderState([...DEFAULT_SECTION_IDS])
            }
        }
    }, [])

    const toggleLock = () => {
        const newValue = !isUnlocked
        setIsUnlocked(newValue)
        localStorage.setItem(LOCK_KEY, String(newValue))
        console.log('[ReorderProvider] Toggle lock:', newValue)
    }

    const setOrder = useCallback((newOrder: string[] | ((prev: string[]) => string[])) => {
        if (typeof newOrder === 'function') {
            setOrderState(prev => {
                const result = newOrder(prev)
                console.log('[ReorderProvider] setOrder callback result:', result)
                localStorage.setItem(ORDER_KEY, JSON.stringify(result))
                return result
            })
        } else {
            console.log('[ReorderProvider] setOrder direct:', newOrder)
            setOrderState(newOrder)
            localStorage.setItem(ORDER_KEY, JSON.stringify(newOrder))
        }
    }, [])

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event

        console.log('[ReorderProvider] DragEnd:', {
            activeId: active.id,
            overId: over?.id,
            activeIndex: order.indexOf(active.id as string),
            overIndex: over ? order.indexOf(over.id as string) : -1
        })

        if (over && active.id !== over.id) {
            const oldIndex = order.indexOf(active.id as string)
            const newIndex = order.indexOf(over.id as string)
            
            console.log('[ReorderProvider] Moving from', oldIndex, 'to', newIndex)

            const newOrder = arrayMove(order, oldIndex, newIndex)
            
            console.log('[ReorderProvider] New order array:', newOrder)
            
            setOrderState(newOrder)
            localStorage.setItem(ORDER_KEY, JSON.stringify(newOrder))

            console.log('[ReorderProvider] State updated, order is now:', newOrder)
        }
    }

    if (!mounted) {
        return <>{children}</>
    }

    // Extract children into array and reorder based on order state
    const childArray = Children.toArray(children)
    const orderedChildren = order
        .map((id) => {
            const childIndex = childArray.findIndex((child) => {
                if (isValidElement(child)) {
                    const props = child.props as { id?: string; title?: string }
                    const childId = props.id || `section-${props.title?.toLowerCase().replace(/\s+/g, '-')}`
                    return childId === id
                }
                return false
            })
            return childIndex >= 0 ? childArray[childIndex] : null
        })
        .filter(Boolean)
        .map((child) => cloneElement(child as React.ReactElement))

    // Add missing children (in case new ones were added)
    const remaining = childArray.filter((_, idx) => 
        !order.map(id => {
            const props = (childArray[idx] as any)?.props
            const childId = props?.id || `section-${props?.title?.toLowerCase().replace(/\s+/g, '-')}`
            return childId
        }).includes(idx.toString())
    )

    const finalChildren = [...orderedChildren, ...remaining]

    console.log('[ReorderProvider] Render children, order:', order, 'children count:', finalChildren.length)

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
                        {finalChildren}
                    </SortableContext>
                </DndContext>
            ) : (
                finalChildren
            )}
        </ReorderContext.Provider>
    )
}