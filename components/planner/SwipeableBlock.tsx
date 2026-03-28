'use client'

import { useState, useRef, ReactNode } from 'react'
import { useHaptics } from '@/hooks/useHaptics'

interface SwipeableBlockProps {
    children: ReactNode
    onSwipeComplete?: () => void
    onSwipeLeft?: () => void
    onSwipeRight?: () => void
    disabled?: boolean
}

const SWIPE_THRESHOLD = 75

export function SwipeableBlock({ 
    children, 
    onSwipeComplete, 
    onSwipeLeft, 
    onSwipeRight,
    disabled = false 
}: SwipeableBlockProps) {
    const [translateX, setTranslateX] = useState(0)
    const [isDragging, setIsDragging] = useState(false)
    const startX = useRef(0)
    const { hapticMedium, hapticSuccess } = useHaptics()

    const handleTouchStart = (e: React.TouchEvent) => {
        if (disabled) return
        startX.current = e.touches[0].clientX
        setIsDragging(true)
    }

    const handleTouchMove = (e: React.TouchEvent) => {
        if (disabled || !isDragging) return
        
        const currentX = e.touches[0].clientX
        const diff = currentX - startX.current
        const clampedDiff = Math.max(-120, Math.min(120, diff))
        setTranslateX(clampedDiff)
    }

    const handleTouchEnd = () => {
        if (disabled || !isDragging) return
        
        setIsDragging(false)
        
        if (translateX > SWIPE_THRESHOLD) {
            hapticSuccess()
            onSwipeComplete?.()
        } else if (translateX < -SWIPE_THRESHOLD) {
            hapticMedium()
            onSwipeLeft?.()
        }
        
        setTranslateX(0)
    }

    const handleMouseDown = (e: React.MouseEvent) => {
        if (disabled) return
        startX.current = e.clientX
        setIsDragging(true)
    }

    const handleMouseMove = (e: React.MouseEvent) => {
        if (disabled || !isDragging) return
        
        const currentX = e.clientX
        const diff = currentX - startX.current
        const clampedDiff = Math.max(-120, Math.min(120, diff))
        setTranslateX(clampedDiff)
    }

    const handleMouseUp = () => {
        if (disabled || !isDragging) return
        
        setIsDragging(false)
        
        if (translateX > SWIPE_THRESHOLD) {
            hapticSuccess()
            onSwipeComplete?.()
        } else if (translateX < -SWIPE_THRESHOLD) {
            hapticMedium()
            onSwipeLeft?.()
        }
        
        setTranslateX(0)
    }

    const handleMouseLeave = () => {
        if (isDragging) {
            setIsDragging(false)
            setTranslateX(0)
        }
    }

    if (disabled) {
        return <>{children}</>
    }

    return (
        <div 
            className="relative touch-none"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
        >
            {/* Swipe indicators */}
            <div 
                className={`absolute inset-y-0 left-0 flex items-center pl-3 transition-opacity ${
                    translateX > 20 ? 'opacity-100' : 'opacity-0'
                }`}
            >
                <span className="text-green-500 text-xl">✓</span>
            </div>
            <div 
                className={`absolute inset-y-0 right-0 flex items-center pr-3 transition-opacity ${
                    translateX < -20 ? 'opacity-100' : 'opacity-0'
                }`}
            >
                <span className="text-amber-500 text-xl">→</span>
            </div>
            
            {/* Content */}
            <div 
                className="transition-transform duration-150"
                style={{ 
                    transform: `translateX(${translateX}px)`,
                }}
            >
                {children}
            </div>
        </div>
    )
}
