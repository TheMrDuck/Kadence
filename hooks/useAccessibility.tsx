'use client'

import { useEffect, useRef, useCallback, useState } from 'react'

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
            style={{
                position: 'absolute',
                left: '-9999px',
                zIndex: 9999,
                padding: '8px 16px',
                background: 'var(--primary)',
                color: 'var(--primary-foreground)',
                textDecoration: 'none',
                borderRadius: '8px',
                fontWeight: 500,
            }}
            className="skip-link"
            onFocus={(e) => {
                e.currentTarget.style.left = '16px'
                e.currentTarget.style.top = '16px'
            }}
            onBlur={(e) => {
                e.currentTarget.style.left = '-9999px'
            }}
        >
            Skip to main content
        </a>
    )
}

export function useReducedMotion(): boolean {
    const [reducedMotion, setReducedMotion] = useState(false)

    useEffect(() => {
        if (typeof window === 'undefined') return

        const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
        setReducedMotion(mediaQuery.matches)

        const handler = (event: MediaQueryListEvent) => setReducedMotion(event.matches)
        mediaQuery.addEventListener('change', handler)

        return () => mediaQuery.removeEventListener('change', handler)
    }, [])

    return reducedMotion
}

export function useHighContrast(): boolean {
    const [highContrast, setHighContrast] = useState(false)

    useEffect(() => {
        if (typeof window === 'undefined') return

        const mediaQuery = window.matchMedia('(prefers-contrast: high)')
        setHighContrast(mediaQuery.matches)

        const handler = (event: MediaQueryListEvent) => setHighContrast(event.matches)
        mediaQuery.addEventListener('change', handler)

        return () => mediaQuery.removeEventListener('change', handler)
    }, [])

    return highContrast
}

export function useFocusVisible() {
    const [focusVisible, setFocusVisible] = useState(false)

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Tab') setFocusVisible(true)
        }

        const handleMouseDown = () => setFocusVisible(false)

        document.addEventListener('keydown', handleKeyDown)
        document.addEventListener('mousedown', handleMouseDown)

        return () => {
            document.removeEventListener('keydown', handleKeyDown)
            document.removeEventListener('mousedown', handleMouseDown)
        }
    }, [])

    return focusVisible
}

export function useKeyboardNavigation() {
    const handleArrowNavigation = useCallback((
        e: React.KeyboardEvent,
        items: HTMLElement[],
        currentIndex: number,
        onChange: (index: number) => void,
        orientation: 'horizontal' | 'vertical' | 'both' = 'vertical'
    ) => {
        let newIndex = currentIndex

        if (orientation === 'vertical' || orientation === 'both') {
            if (e.key === 'ArrowDown') {
                e.preventDefault()
                newIndex = (currentIndex + 1) % items.length
            } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                newIndex = (currentIndex - 1 + items.length) % items.length
            }
        }

        if (orientation === 'horizontal' || orientation === 'both') {
            if (e.key === 'ArrowRight') {
                e.preventDefault()
                newIndex = (currentIndex + 1) % items.length
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault()
                newIndex = (currentIndex - 1 + items.length) % items.length
            }
        }

        if (e.key === 'Home') {
            e.preventDefault()
            newIndex = 0
        } else if (e.key === 'End') {
            e.preventDefault()
            newIndex = items.length - 1
        }

        if (newIndex !== currentIndex) {
            onChange(newIndex)
            items[newIndex]?.focus()
        }
    }, [])

    return { handleArrowNavigation }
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

export function getAriaDescribedBy(...ids: (string | undefined)[]): string | undefined {
    const filtered = ids.filter(Boolean)
    return filtered.length > 0 ? filtered.join(' ') : undefined
}

export function useAriaDescribedBy(baseId: string) {
    const errorId = `${baseId}-error`
    const hintId = `${baseId}-hint`
    const descriptionId = `${baseId}-description`

    return { errorId, hintId, descriptionId }
}

export function generateId(prefix: string = 'kadence'): string {
    return `${prefix}-${Math.random().toString(36).substring(2, 9)}`
}
