'use client'

import { ReactNode } from 'react'
import ErrorBoundary from './ErrorBoundary'
import { GripVertical } from 'lucide-react'
import { useUnlocked } from './ReorderProvider'

interface SectionWrapperProps {
    children: ReactNode
    title?: string
}

export default function SectionWrapper({ children, title }: SectionWrapperProps) {
    const isUnlocked = useUnlocked()

    return (
        <ErrorBoundary
            fallback={
                <div className="bg-card rounded-xl p-6 border border-destructive/50 shadow-md">
                    <div className="text-center">
                        <span className="text-4xl mb-4 block">⚠️</span>
                        <h3 className="text-lg font-semibold text-foreground mb-2">
                            {title || 'Section'} Error
                        </h3>
                        <p className="text-muted-foreground text-sm mb-4">
                            This section encountered an error. Try refreshing the page.
                        </p>
                        <button
                            onClick={() => window.location.reload()}
                            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-semibold"
                        >
                            Refresh Page
                        </button>
                    </div>
                </div>
            }
        >
            <div className={`relative ${isUnlocked ? 'pl-6' : ''}`}>
                {isUnlocked && (
                    <span
                        className="absolute left-1 top-2 cursor-grab text-muted-foreground hover:text-foreground z-10"
                        title="Drag to reorder"
                    >
                        <GripVertical size={16} />
                    </span>
                )}
                {children}
            </div>
        </ErrorBoundary>
    )
}