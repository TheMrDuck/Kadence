'use client'

import { ReactNode } from 'react'
import { Calendar, CheckCircle2, Clock, Inbox, Target } from 'lucide-react'
import { DrawablyButton } from 'drawably/react'

const STRING_ICONS: Record<string, ReactNode> = {
    calendar: <Calendar size={32} className="text-primary/60" />,
    inbox: <Inbox size={32} className="text-muted-foreground/50" />,
    check: <CheckCircle2 size={32} className="text-emerald-500/60" />,
    clock: <Clock size={32} className="text-amber-500/60" />,
    target: <Target size={32} className="text-primary/60" />,
}

const FALLBACK_ICON = <Inbox size={32} className="text-muted-foreground/40" />

interface EmptyStateProps {
    icon?: string | ReactNode
    title: string
    description?: string
    action?: {
        label: string
        onClick: () => void
    }
    secondaryAction?: {
        label: string
        onClick: () => void
    }
    className?: string
}

export function resolveEmptyStateIcon(icon: string | ReactNode): ReactNode {
    if (typeof icon !== 'string') return icon
    return STRING_ICONS[icon] ?? FALLBACK_ICON
}

export default function EmptyState({
    icon = <Inbox size={32} />,
    title,
    description,
    action,
    secondaryAction,
    className = ''
}: EmptyStateProps) {
    const resolvedIcon = resolveEmptyStateIcon(icon)

    return (
        <div className={`flex flex-col items-center justify-center py-10 px-4 text-center ${className}`}>
            <div className="mb-3 text-muted-foreground/50 flex items-center justify-center">
                {resolvedIcon}
            </div>
            <h3 className="text-sm font-display italic text-foreground/80 mb-1">
                {title}
            </h3>
            {description && (
                <p className="text-xs text-muted-foreground/80 max-w-xs">
                    {description}
                </p>
            )}
            {(action || secondaryAction) && (
                <div className="flex flex-wrap items-center justify-center gap-2.5 mt-4">
                    {action && (
                        <DrawablyButton
                            variant="solid"
                            onClick={action.onClick}
                            className="px-4 py-2 text-xs font-semibold cursor-pointer"
                        >
                            {action.label}
                        </DrawablyButton>
                    )}
                    {secondaryAction && (
                        <DrawablyButton
                            tone="neutral"
                            variant="outline"
                            onClick={secondaryAction.onClick}
                            className="px-4 py-2 text-xs font-medium cursor-pointer"
                        >
                            {secondaryAction.label}
                        </DrawablyButton>
                    )}
                </div>
            )}
        </div>
    )
}
