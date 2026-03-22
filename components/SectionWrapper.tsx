'use client'

import { ReactNode } from 'react'
import ErrorBoundary from './ErrorBoundary'

interface SectionWrapperProps {
    children: ReactNode
    title?: string
}

export default function SectionWrapper({ children, title }: SectionWrapperProps) {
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
            {children}
        </ErrorBoundary>
    )
}
