'use client'

import { useEffect, useRef, useCallback } from 'react'

export function useFocusTrap(isActive: boolean) {
    const containerRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!isActive || !containerRef.current) return

        const container = containerRef.current
        const focusableElements = container.querySelectorAll<HTMLElement>(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
        const firstElement = focusableElements[0]
        const lastElement = focusableElements[focusableElements.length - 1]

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key !== 'Tab') return

            if (e.shiftKey && document.activeElement === firstElement) {
                e.preventDefault()
                lastElement?.focus()
            } else if (!e.shiftKey && document.activeElement === lastElement) {
                e.preventDefault()
                firstElement?.focus()
            }
        }

        container.addEventListener('keydown', handleKeyDown)
        firstElement?.focus()

        return () => container.removeEventListener('keydown', handleKeyDown)
    }, [isActive])

    return containerRef
}

export function useAnnounce() {
    const announceRef = useRef<HTMLDivElement>(null)

    const announce = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
        if (announceRef.current) {
            announceRef.current.setAttribute('aria-live', priority)
            announceRef.current.textContent = message
            setTimeout(() => {
                if (announceRef.current) announceRef.current.textContent = ''
            }, 1000)
        }
    }, [])

    return { announceRef, announce }
}

export function AccessibilityAnnouncer() {
    const { announceRef } = useAnnounce()

    return (
        <div
            ref={announceRef}
            aria-live="polite"
            aria-atomic="true"
            className="sr-only"
        />
    )
}

export function SkipLink() {
    return (
        <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2"
        >
            Skip to main content
        </a>
    )
}

interface FocusRingProps {
    children: React.ReactNode
    className?: string
}

export function FocusRing({ children, className = '' }: FocusRingProps) {
    return (
        <div className={`focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 focus-within:ring-offset-background rounded-lg ${className}`}>
            {children}
        </div>
    )
}

export function VisuallyHidden({ children }: { children: React.ReactNode }) {
    return (
        <span className="sr-only">
            {children}
        </span>
    )
}
