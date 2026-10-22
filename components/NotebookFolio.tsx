'use client'

import { ReactNode } from 'react'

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
                {/* Spine binding stitches (visual bookbinding thread) */}
                <div className="notebook-spine-binding" aria-hidden="true">
                    <span className="notebook-stitch" />
                    <span className="notebook-stitch" />
                    <span className="notebook-stitch" />
                    <span className="notebook-stitch" />
                    <span className="notebook-stitch" />
                    <span className="notebook-stitch" />
                </div>

                {/* Red / Ochre Margin Line (classic legal / diary margin) */}
                <div className="notebook-margin-line" aria-hidden="true" />

                {/* Silk bookmark ribbon hanging from top edge */}
                <div className="notebook-ribbon" aria-hidden="true" title="Living Journal Ribbon Marker" />

                <div className="notebook-folio-content">
                    {header && <div className="mb-6">{header}</div>}
                    {children}
                </div>
            </div>
        </div>
    )
}
