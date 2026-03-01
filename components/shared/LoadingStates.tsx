'use client'

import { Skeleton } from '@/components/ui/Skeleton'

// Generic section skeleton that can be used by any section
interface SectionSkeletonProps {
    title?: string
    itemCount?: number
    showHeader?: boolean
}

export function SectionSkeleton({ title, itemCount = 3, showHeader = true }: SectionSkeletonProps) {
    return (
        <div className="glass-card rounded-xl p-6 animate-pulse">
            {showHeader && (
                <div className="flex items-center gap-2 mb-4">
                    <Skeleton className="w-8 h-8 rounded" />
                    <Skeleton className="h-6 w-32" />
                </div>
            )}
            <div className="space-y-3">
                {Array.from({ length: itemCount }).map((_, i) => (
                    <div key={i} className="flex items-center gap-3">
                        <Skeleton className="w-10 h-10 rounded-lg" />
                        <div className="flex-1 space-y-2">
                            <Skeleton className="h-4 w-3/4" />
                            <Skeleton className="h-3 w-1/2" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

// Error boundary wrapper for sections
interface SectionErrorProps {
    title: string
    error: string
    onRetry?: () => void
}

export function SectionError({ title, error, onRetry }: SectionErrorProps) {
    return (
        <div className="glass-card rounded-xl p-6">
            <h2 className="text-xl font-bold mb-4">{title}</h2>
            <div className="text-center py-4">
                <div className="text-3xl mb-2">⚠️</div>
                <p className="text-red-400 text-sm mb-4">{error}</p>
                {onRetry && (
                    <button
                        onClick={onRetry}
                        className="px-4 py-2 bg-primary/20 text-primary rounded-lg hover:bg-primary/30 transition-colors text-sm"
                    >
                        Retry
                    </button>
                )}
            </div>
        </div>
    )
}

// Loading spinner for inline use
export function LoadingSpinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
    const sizeClasses = {
        sm: 'w-4 h-4',
        md: 'w-6 h-6',
        lg: 'w-8 h-8'
    }

    return (
        <div className={`${sizeClasses[size]} animate-spin rounded-full border-2 border-muted border-t-primary`} />
    )
}

// Section header component
interface SectionHeaderProps {
    icon: string
    title: string
    action?: React.ReactNode
}

export function SectionHeader({ icon, title, action }: SectionHeaderProps) {
    return (
        <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <span className="text-2xl">{icon}</span>
                {title}
            </h2>
            {action}
        </div>
    )
}
