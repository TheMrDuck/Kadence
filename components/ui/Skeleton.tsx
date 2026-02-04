'use client'

interface SkeletonProps {
    className?: string
}

/**
 * Skeleton loading placeholder
 */
export function Skeleton({ className = '' }: SkeletonProps) {
    return (
        <div className={`animate-pulse bg-muted rounded ${className}`} />
    )
}

/**
 * Card skeleton loader
 */
export function CardSkeleton() {
    return (
        <div className="glass-card rounded-xl p-6 animate-pulse">
            <div className="h-8 bg-muted rounded w-1/3 mb-4" />
            <div className="space-y-3">
                <div className="h-16 bg-muted rounded" />
                <div className="h-16 bg-muted rounded" />
            </div>
        </div>
    )
}
