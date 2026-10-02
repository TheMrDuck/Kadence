'use client'

import { ReactNode } from 'react'
import { useOrder, useUnlocked } from './ReorderProvider'
import { Eye } from 'lucide-react'

interface HiddenSectionFilterProps {
    id: string
    title?: string
    children: ReactNode
}

export default function HiddenSectionFilter({ id, title, children }: HiddenSectionFilterProps) {
    const { hiddenSections, toggleSectionHidden } = useOrder()
    const isUnlocked = useUnlocked()

    if (!hiddenSections.has(id)) {
        return <>{children}</>
    }

    if (!isUnlocked) {
        return null
    }

    return (
        <div
            onClick={() => toggleSectionHidden(id)}
            className="col-span-1 md:col-span-2 lg:col-span-12 w-full p-4 rounded-lg border-2 border-dashed border-primary/30 bg-primary/5 hover:bg-primary/10 hover:border-primary/50 transition-colors text-left flex items-center gap-3 group cursor-pointer"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') toggleSectionHidden(id) }}
            aria-label={`Show ${title || id}`}
        >
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Eye size={16} className="text-primary/60 group-hover:text-primary transition-colors" />
            </div>
            <div>
                <div className="text-sm font-medium text-foreground/70 group-hover:text-foreground transition-colors">
                    {title || id}
                </div>
                <div className="text-xs text-muted-foreground/50 group-hover:text-muted-foreground transition-colors">
                    Click to show
                </div>
            </div>
        </div>
    )
}
