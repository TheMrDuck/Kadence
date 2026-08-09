'use client'

import { useState, useCallback, useRef, useEffect } from 'react'

export interface DragPosition {
    x: number // percentage 0-100
    y: number // percentage 0-100
}

interface UseFreeDragOptions {
    initialPosition: DragPosition
    containerRef: React.RefObject<HTMLElement | null>
    onDragEnd?: (pos: DragPosition) => void
    enabled?: boolean
}

export function useFreeDrag({
    initialPosition,
    containerRef,
    onDragEnd,
    enabled = true,
}: UseFreeDragOptions) {
    const [position, setPosition] = useState<DragPosition>(initialPosition)
    const [isDragging, setIsDragging] = useState(false)
    const dragStartRef = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null)
    const elementRef = useRef<HTMLDivElement | null>(null)
    const hasMoved = useRef(false)

    // Update position when initialPosition changes (e.g., from localStorage)
    useEffect(() => {
        if (!isDragging) {
            setPosition(initialPosition)
        }
    }, [initialPosition.x, initialPosition.y, isDragging])

    const clampPosition = useCallback((x: number, y: number): DragPosition => {
        return {
            x: Math.max(0, Math.min(95, x)),
            y: Math.max(0, Math.min(90, y)),
        }
    }, [])

    const handlePointerDown = useCallback((e: React.PointerEvent) => {
        if (!enabled) return
        // Only drag from the handle, not from buttons/inputs
        const target = e.target as HTMLElement
        if (target.closest('button, input, textarea, select, a, [role="button"]')) return

        e.preventDefault()
        e.stopPropagation()

        const container = containerRef.current
        if (!container) return

        const rect = container.getBoundingClientRect()
        dragStartRef.current = {
            x: e.clientX,
            y: e.clientY,
            startX: position.x,
            startY: position.y,
        }
        hasMoved.current = false

        const onPointerMove = (ev: PointerEvent) => {
            if (!dragStartRef.current) return

            const dx = ev.clientX - dragStartRef.current.x
            const dy = ev.clientY - dragStartRef.current.y

            // Require minimum movement before activating drag
            if (!hasMoved.current && Math.abs(dx) < 4 && Math.abs(dy) < 4) return
            hasMoved.current = true

            const containerWidth = rect.width
            const containerHeight = rect.height

            const dxPercent = (dx / containerWidth) * 100
            const dyPercent = (dy / containerHeight) * 100

            const newX = dragStartRef.current.startX + dxPercent
            const newY = dragStartRef.current.startY + dyPercent

            setPosition(clampPosition(newX, newY))
            setIsDragging(true)
        }

        const onPointerUp = () => {
            document.removeEventListener('pointermove', onPointerMove)
            document.removeEventListener('pointerup', onPointerUp)
            document.body.style.userSelect = ''
            document.body.style.cursor = ''

            if (hasMoved.current && dragStartRef.current) {
                setIsDragging(false)
                const finalPos = clampPosition(
                    position.x,
                    position.y
                )
                setPosition(finalPos)
                onDragEnd?.(finalPos)
            }
            dragStartRef.current = null
            hasMoved.current = false
        }

        document.addEventListener('pointermove', onPointerMove)
        document.addEventListener('pointerup', onPointerUp)
        document.body.style.userSelect = 'none'
        document.body.style.cursor = 'grabbing'
    }, [enabled, position, containerRef, onDragEnd, clampPosition])

    const setElementRef = useCallback((el: HTMLDivElement | null) => {
        elementRef.current = el
    }, [])

    return {
        position,
        isDragging,
        setElementRef,
        handlePointerDown,
        setPosition,
    }
}

/**
 * Clamp a timer position to remain within the viewport.
 * Uses percentage-based coordinates for responsiveness.
 */
export function clampTimerPosition(x: number, y: number, elWidth: number, elHeight: number): DragPosition {
    const vw = window.innerWidth
    const vh = window.innerHeight

    // Convert percentage to pixels for clamping
    const pxX = (x / 100) * vw
    const pxY = (y / 100) * vh

    // Clamp with safe margins
    const minX = 8
    const maxX = vw - elWidth - 8
    const minY = 8
    const maxY = vh - elHeight - 8

    const clampedX = Math.max(minX, Math.min(maxX, pxX))
    const clampedY = Math.max(minY, Math.min(maxY, pxY))

    return {
        x: (clampedX / vw) * 100,
        y: (clampedY / vh) * 100,
    }
}
