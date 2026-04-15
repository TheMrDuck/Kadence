'use client'

import { useState, useEffect, ReactNode, Children, isValidElement } from 'react'
import { Lock, Unlock, GripVertical } from 'lucide-react'

const STORAGE_KEY = 'dashboard_section_order'

interface SortableSectionProps {
    id: string
    index: number
    children: ReactNode
    isLocked: boolean
}

function SortableSection({ id, index, children, isLocked }: SortableSectionProps) {
    return (
        <div className="relative">
            {/* Drag handle - always visible when unlocked */}
            {!isLocked && (
                <span
                    className="absolute left-1 top-1/2 -translate-y-1/2 cursor-grab text-muted-foreground hover:text-foreground z-10"
                    title="Drag to reorder"
                >
                    <GripVertical size={14} />
                </span>
            )}
            {children}
        </div>
    )
}

export default function DashboardSections({ children, titles }: { children: ReactNode | ReactNode[], titles: (string | undefined)[] }) {
    const [isClient, setIsClient] = useState(false)
    const [isLocked, setIsLocked] = useState(true)

    // Handle children - extract all children from wrapper or use array
    const childArray: ReactNode[] = []
    if (children) {
        if (Array.isArray(children)) {
            Children.forEach(children, (child) => {
                if (isValidElement(child)) {
                    if ((child.props as { className?: string })?.className?.includes('grid')) {
                        Children.forEach(child.props.children, (innerChild) => {
                            if (isValidElement(innerChild)) {
                                childArray.push(innerChild)
                            }
                        })
                    } else {
                        childArray.push(child)
                    }
                }
            })
        } else if (isValidElement(children)) {
            childArray.push(children)
        }
    }

    useEffect(() => {
        setIsClient(true)
    }, [])

    // Only render with DndContext on client
    if (!isClient || childArray.length === 0) {
        return <>{children}</>
    }

    return (
        <>
            {/* Floating toggle button */}
            <button
                onClick={() => setIsLocked(!isLocked)}
                className="fixed top-20 right-4 z-40 flex items-center gap-1 px-2 py-1 text-xs bg-muted text-muted-foreground rounded hover:bg-muted/80 md:right-8"
                title={isLocked ? 'Click to unlock reordering' : 'Click to lock'}
            >
                {isLocked ? <><Unlock size={12} /> Reorder</> : <><Lock size={12} /> Lock</>}
            </button>

            {/* Render sections with handles - simpler, no drag-drop yet */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 md:gap-6">
                {childArray.map((child, idx) => (
                    <SortableSection
                        key={idx}
                        id={String(idx)}
                        index={idx}
                        isLocked={isLocked}
                    >
                        {child}
                    </SortableSection>
                ))}
            </div>
        </>
    )
}