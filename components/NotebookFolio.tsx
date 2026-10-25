'use client'

import { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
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
    twoPageSpread,
}: NotebookFolioProps) {
    const pathname = usePathname()
    // Determine whether this page should be displayed as a two-page spread (facing pages).
    // Today's focus ('/' and '/today') uses two facing pages; all other sections
    // (/week, /focus, /goals, /journal, /analytics, /settings, /plans) are single-page views.
    const isTwoPage = twoPageSpread ?? (pathname === '/' || pathname === '/today')

    return (
        <div className={`notebook-desk-container ${isTwoPage ? 'is-two-page-desk' : 'is-single-page-desk'}`}>
            <div className={`notebook-folio-spread ${isTwoPage ? 'notebook-folio-two-page' : 'notebook-folio-single-page'} ${className}`}>
                {/* Silk Bookmark Ribbon Marker */}
                <div
                    className="notebook-ribbon"
                    aria-hidden="true"
                    title="Living Journal Ribbon Marker"
                />

                {/* Center Crease / Paper Valley Fold across the two-page spread (facing pages ONLY) */}
                {isTwoPage && (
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

