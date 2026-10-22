'use client'

import { ReactNode } from 'react'
import NotebookSectionTabs from './NotebookSectionTabs'

interface NotebookFolioProps {
    children: ReactNode
    className?: string
    header?: ReactNode
}

export default function NotebookFolio({
    children,
    className = '',
    header,
}: NotebookFolioProps) {
    return (
        <div className="notebook-desk-container">
            <div className={`notebook-folio-spread ${className}`}>
                {/* Brass / Gold Protective Metal Corners (stationary hallmark) */}
                <div className="notebook-corner-brass notebook-corner-brass--tr" aria-hidden="true" />
                <div className="notebook-corner-brass notebook-corner-brass--br" aria-hidden="true" />

                {/* Left Spine: Golden Twin-Ring Spiral Binding & Bookbinding Stitches */}
                <div className="notebook-spine-binding" aria-hidden="true">
                    {/* Golden Spiral Coil Rings (Multi-Subject Notebook hallmark) */}
                    <div className="notebook-spiral-coils">
                        {Array.from({ length: 14 }).map((_, i) => (
                            <div key={i} className="notebook-spiral-ring-unit">
                                <span className="spiral-hole" />
                                <span className="spiral-wire-top" />
                                <span className="spiral-wire-bottom" />
                            </div>
                        ))}
                    </div>

                    {/* Bookbinding spine stitches */}
                    <div className="notebook-stitches-column">
                        <span className="notebook-stitch" />
                        <span className="notebook-stitch" />
                        <span className="notebook-stitch" />
                        <span className="notebook-stitch" />
                        <span className="notebook-stitch" />
                        <span className="notebook-stitch" />
                    </div>
                </div>

                {/* Classic Red / Ochre Margin Line */}
                <div className="notebook-margin-line" aria-hidden="true" />

                {/* Silk Bookmark Ribbon Marker */}
                <div
                    className="notebook-ribbon"
                    aria-hidden="true"
                    title="Living Journal Ribbon Marker"
                />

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
