'use client'

interface StreakBadgeProps {
    streak: number
    label?: string
    size?: 'sm' | 'md' | 'lg'
}

/**
 * Reusable streak badge with fire emoji
 */
export function StreakBadge({ streak, label = 'streak', size = 'md' }: StreakBadgeProps) {
    const sizeClasses = {
        sm: 'px-2 py-1 text-sm',
        md: 'px-3 py-1 text-base',
        lg: 'px-4 py-2 text-lg',
    }

    const numberSizes = {
        sm: 'text-base',
        md: 'text-xl',
        lg: 'text-2xl',
    }

    return (
        <div className={`text-center bg-background ${sizeClasses[size]} rounded-lg border border-border`}>
            <p className={`text-primary font-bold ${numberSizes[size]}`}>
                {streak}
            </p>
            <p className="text-muted-foreground text-xs">🔥 {label}</p>
        </div>
    )
}
