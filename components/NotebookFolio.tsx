'use client'

import { ReactNode } from 'react'
import NotebookSectionTabs from './NotebookSectionTabs'

interface NotebookFolioProps {
    children: ReactNode
    className?: string
    header?: ReactNode
    twoPageSpread?: boolean
}

export default function NotebookFolio({
    children,
    className = '',
    header,
    twoPageSpread = true,
}: NotebookFolioProps) {
    return (
        <div className="notebook-desk-container">
            <div className={`notebook-folio-spread notebook-folio-two-page ${className}`}>
                {/* Silk Bookmark Ribbon Marker anchored at center valley */}
                <div
                    className="notebook-ribbon"
                    aria-hidden="true"
                    title="Living Journal Ribbon Marker"
                />

                {/* Center Crease / Paper Valley Fold across the two facing pages */}
                {twoPageSpread && (
                    <div
                        className="notebook-center-crease"
                        aria-hidden="true"
                    />
                )}

                {/* Folio Main Page Content */}
                <div className="notebook-folio-content">
                    {header && <div className="mb-6">{header}</div>}
                    {children}
                </div>

                {/* Physical Section Tabs Attached to Right Edge of Notebook */}
                <NotebookSectionTabs />
            </div>
        </div>
    )
}


