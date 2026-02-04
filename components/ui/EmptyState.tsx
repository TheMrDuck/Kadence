'use client'

import { ReactNode } from 'react'

interface EmptyStateProps {
    icon?: ReactNode
    title: string
    description?: string
    action?: ReactNode
}

/**
 * Consistent empty state display
 */
export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
    return (
        <div className="text-center py-8">
            {icon && (
                <div className="text-4xl mb-3 opacity-50">
                    {icon}
                </div>
            )}
            <p className="text-muted-foreground font-medium">{title}</p>
            {description && (
                <p className="text-muted-foreground/70 text-sm mt-1">{description}</p>
            )}
            {action && (
                <div className="mt-4">
                    {action}
                </div>
            )}
        </div>
    )
}
