'use client'

import { ReactNode } from 'react'

interface CardProps {
    children: ReactNode
    className?: string
}

interface CardHeaderProps {
    icon?: ReactNode
    title: string
    action?: ReactNode
}

interface CardContentProps {
    children: ReactNode
    className?: string
}

/**
 * Consistent glass-card container for dashboard sections
 */
export function Card({ children, className = '' }: CardProps) {
    return (
        <div className={`glass-card rounded-xl p-6 animate-slide-up ${className}`}>
            {children}
        </div>
    )
}

/**
 * Standardized card header with icon, title, and optional action
 */
export function CardHeader({ icon, title, action }: CardHeaderProps) {
    return (
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                {icon && <span className="text-3xl">{icon}</span>}
                {title}
            </h2>
            {action}
        </div>
    )
}

/**
 * Card content wrapper
 */
export function CardContent({ children, className = '' }: CardContentProps) {
    return (
        <div className={className}>
            {children}
        </div>
    )
}
