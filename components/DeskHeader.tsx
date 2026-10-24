'use client'

import { useState } from 'react'
import Link from 'next/link'
import KadenceLogo from './KadenceLogo'
import ThemeToggle from './ThemeToggle'
import { Plus, Command, Keyboard } from 'lucide-react'
import { DrawablyButton } from 'drawably/react'

export default function DeskHeader() {
    const [cmdHovered, setCmdHovered] = useState(false)

    return (
        <header
            className="desk-top-bar"
            role="banner"
            aria-label="Kadence living journal desk toolbar"
        >
            <div className="desk-top-bar-inner">
                {/* Left: Brand Identity */}
                <div className="desk-brand">
                    <Link
                        href="/"
                        aria-label="Kadence, go to today's journal"
                        className="flex items-center gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md p-1"
                    >
                        <div className="relative flex-shrink-0 transition-transform duration-200 group-hover:scale-105">
                            <KadenceLogo size={28} />
                        </div>
                        <div className="flex flex-col">
                            <span className="font-display text-lg italic tracking-tight leading-none text-foreground">
                                Kadence
                            </span>
                            <span className="font-ui text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground mt-0.5">
                                Living Journal
                            </span>
                        </div>
                    </Link>
                </div>

                {/* Center: Search & Quick Add (Desktop/Tablet) */}
                <div className="desk-center-tools hidden sm:flex items-center gap-2">
                    {/* New Entry Button */}
                    <DrawablyButton
                        type="button"
                        variant="solid"
                        className="h-8 px-3 text-xs font-ui font-semibold tracking-wide cursor-pointer flex items-center gap-1.5"
                        onClick={() => {
                            if (typeof window !== 'undefined') {
                                if (window.innerWidth >= 768) {
                                    window.dispatchEvent(new CustomEvent('openCommandPalette'))
                                } else {
                                    window.dispatchEvent(new CustomEvent('openQuickAdd'))
                                }
                            }
                        }}
                        aria-label="Quick add new entry"
                    >
                        <Plus size={14} strokeWidth={2.5} />
                        <span>New Entry</span>
                    </DrawablyButton>

                    {/* Command Palette Search Strip */}
                    <DrawablyButton
                        type="button"
                        variant="outline"
                        tone="neutral"
                        className="h-8 flex items-center gap-2 px-3 text-xs font-ui cursor-pointer"
                        onMouseEnter={() => setCmdHovered(true)}
                        onMouseLeave={() => setCmdHovered(false)}
                        onClick={() => {
                            if (typeof window !== 'undefined') {
                                window.dispatchEvent(new CustomEvent('openCommandPalette'))
                            }
                        }}
                        aria-label="Open command search (Alt+K)"
                    >
                        <Command size={13} aria-hidden="true" />
                        <span className="hidden sm:inline">Search</span>
                        <kbd
                            className="h-5 inline-flex items-center gap-0.5 px-1.5 rounded border border-border/60 text-[10px] font-mono text-muted-foreground/80 leading-none"
                            style={{ opacity: cmdHovered ? 1 : 0.75 }}
                        >
                            Alt K
                        </kbd>
                    </DrawablyButton>
                </div>

                {/* Right: Desk Utilities (Shortcuts & Theme) */}
                <div className="desk-right-tools flex items-center gap-2">
                    <DrawablyButton
                        type="button"
                        variant="outline"
                        tone="neutral"
                        className="h-8 hidden md:inline-flex items-center gap-1.5 px-2.5 text-xs font-ui cursor-pointer"
                        onClick={() => {
                            if (typeof window !== 'undefined') {
                                window.dispatchEvent(new CustomEvent('openKeyboardShortcuts'))
                            }
                        }}
                        aria-label="Open keyboard shortcuts (Shift + ?)"
                        title="Keyboard Shortcuts (Shift + ?)"
                    >
                        <Keyboard size={14} aria-hidden="true" />
                        <kbd className="h-5 inline-flex items-center gap-0.5 px-1.5 rounded border border-border/60 text-[10px] font-mono text-muted-foreground/80 leading-none">
                            Shift ?
                        </kbd>
                    </DrawablyButton>

                    <div className="desk-theme-toggle-wrap">
                        <ThemeToggle />
                    </div>
                </div>
            </div>
        </header>
    )
}
