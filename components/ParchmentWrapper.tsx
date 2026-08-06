'use client'

import React from 'react'

interface ParchmentWrapperProps {
    children: React.ReactNode
    /**
     * V2: ParchmentWrapper is now a transparent passthrough.
     * The journal aesthetic is expressed through the global CSS
     * background, sidebar, and individual component styling.
     * The decorative deckled edges and margin doodles have been
     * retired — V2 achieves its handcrafted feel through typography
     * and micro-interactions rather than decorative chrome.
     */
}

export default function ParchmentWrapper({ children }: ParchmentWrapperProps) {
    // V2: Simply pass through children.
    // The editorial layout is handled by the page-inner container and editorial-grid.
    // Individual components carry their own visual personality.
    return <>{children}</>
}
