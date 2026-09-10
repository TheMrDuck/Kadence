'use client'

import { ReactNode } from 'react'
import { Inbox } from 'lucide-react'

interface EmptyStateProps {
    icon?: string | ReactNode
    title: string
    description?: string
    action?: {
        label: string
        onClick: () => void
    }
    className?: string
}

export default function EmptyState({ 
    icon = <Inbox size={32} />, 
    title, 
    description, 
    action,
    className = '' 
}: EmptyStateProps) {
    const isReactNode = typeof icon !== 'string'

    return (
        <div className={`flex flex-col items-center justify-center py-10 px-4 text-center ${className}`}>
            <div className={`${isReactNode ? 'mb-3 text-muted-foreground/30' : 'text-5xl mb-4 animate-pulse'}`}>
                {icon}
            </div>
            <h3 className="text-sm font-display italic text-foreground/80 mb-1">
                {title}
            </h3>
            {description && (
                <p className="text-xs text-muted-foreground/50 max-w-xs">
                    {description}
                </p>
            )}
            {action && (
                <button
                    onClick={action.onClick}
                    className="mt-4 px-4 py-1.5 bg-primary/10 text-primary rounded-lg text-xs font-medium hover:bg-primary/20 transition-colors border border-primary/20"
                >
                    {action.label}
                </button>
            )}
        </div>
    )
}
