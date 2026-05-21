'use client'

import React from 'react'
import MarginDoodles from './MarginDoodles'
import WildflowerBloom from './WildflowerBloom'

interface ParchmentWrapperProps {
    children: React.ReactNode
}

export default function ParchmentWrapper({ children }: ParchmentWrapperProps) {
    return (
        <div className="relative w-full mx-auto my-6 journal-paper-shadow rounded-lg overflow-hidden border border-border/30 bg-card paper-grain transition-all duration-300">
            {/* SVG Deckled Torn-Paper Top Edge */}
            <div className="w-full h-4 bg-muted/20 border-b border-border/20 deckled-top-mask pointer-events-none" />

            <div className="relative notebook-ruled-page w-full min-h-[600px] flex flex-col">
                {/* Vertical Lined Red Margin Rule */}
                <div className="notebook-red-margin" />

                {/* Margin Doodles Container (positioned absolutely to match headers) */}
                <MarginDoodles />

                {/* Core Lined Content Area */}
                <div className="notebook-ruled-content flex-1 z-20">
                    {children}
                </div>

                {/* Wildflower Bloom sits in the bottom right corner of the parchment margins */}
                <div className="absolute bottom-4 right-4 z-30 pointer-events-none">
                    <WildflowerBloom />
                </div>
            </div>

            {/* SVG Deckled Torn-Paper Bottom Edge */}
            <div className="w-full h-4 bg-muted/20 border-t border-border/20 deckled-bottom-mask pointer-events-none" />
        </div>
    )
}
