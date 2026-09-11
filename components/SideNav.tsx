'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import ThemeToggle from './ThemeToggle'
import {
    BookOpen,
    CalendarDays,
    Timer,
    Target,
    BarChart2,
    Settings,
    Feather,
    Plus,
    Command,
    PenTool,
} from 'lucide-react'

const navItems = [
    { name: 'Today',     href: '/',          icon: BookOpen,    description: 'Open journal' },
    { name: 'Week',      href: '/week',       icon: CalendarDays,description: 'Weekly spread' },
    { name: 'Focus',     href: '/focus',      icon: Timer,       description: 'Deep work' },
    { name: 'Goals',     href: '/goals',      icon: Target,      description: 'Chapters' },
    { name: 'Journal',   href: '/journal',    icon: PenTool,     description: 'Freehand' },
    { name: 'Analytics', href: '/stats',      icon: BarChart2,   description: 'Review' },
    { name: 'Settings',  href: '/settings',   icon: Settings,    description: 'Preferences' },
]

export default function SideNav() {
    const pathname = usePathname()
    const [cmdHovered, setCmdHovered] = useState(false)

    return (
        <aside className="sidebar" role="navigation" aria-label="Sidebar navigation">
            {/* Logo / Wordmark */}
            <div className="sidebar-logo">
                <Link
                    href="/"
                    aria-label="Kadence — go to home"
                    className="flex items-center gap-3 group"
                >
                    {/* Ink mark logo */}
                    <div className="relative flex-shrink-0">
                        <svg
                            width="30"
                            height="30"
                            viewBox="0 0 30 30"
                            fill="none"
                            aria-hidden="true"
                            className="text-primary"
                        >
                            {/* Feather quill */}
                            <path
                                d="M22 4 C22 4, 26 8, 24 14 C22 20, 14 24, 10 26 L12 22 C16 19, 20 14, 18 10 L22 4Z"
                                fill="currentColor"
                                opacity="0.15"
                            />
                            <path
                                d="M22 4 C22 4, 26 8, 24 14 C22 20, 14 24, 10 26"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                fill="none"
                            />
                            <path
                                d="M22 4 C20 8, 18 10, 10 26"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                fill="none"
                            />
                            {/* Nib tip */}
                            <path
                                d="M10 26 L8 28 L12 27 Z"
                                fill="currentColor"
                            />
                            {/* Ink line from nib */}
                            <path
                                d="M9 27 L4 27"
                                stroke="currentColor"
                                strokeWidth="1"
                                strokeLinecap="round"
                                opacity="0.4"
                            />
                        </svg>
                    </div>

                    <div>
                        <span
                            className="block text-foreground"
                            style={{
                                fontFamily: 'var(--font-display)',
                                fontSize: '1.1875rem',
                                fontWeight: 400,
                                fontStyle: 'italic',
                                letterSpacing: '-0.01em',
                                lineHeight: 1.2,
                            }}
                        >
                            Kadence
                        </span>
                        <span
                            className="block text-muted-foreground"
                            style={{
                                fontFamily: 'var(--font-ui)',
                                fontSize: '0.6rem',
                                fontWeight: 600,
                                textTransform: 'uppercase',
                                letterSpacing: '0.12em',
                            }}
                        >
                            Living Journal
                        </span>
                    </div>
                </Link>
            </div>

            {/* Navigation items */}
            <nav className="sidebar-nav" aria-label="Page navigation">
                {/* Quick add */}
                <button
                    className="sidebar-nav-item w-full text-left mb-2 cursor-pointer"
                    style={{ color: 'hsl(var(--primary))' }}
                    onClick={() => {
                        const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768
                        if (isDesktop) {
                            window.dispatchEvent(new CustomEvent('openCommandPalette'))
                        } else {
                            window.dispatchEvent(new CustomEvent('openQuickAdd'))
                        }
                    }}
                    aria-label="Quick add"
                >
                    <Plus size={16} strokeWidth={2.5} />
                    <span>New Entry</span>
                </button>

                {/* Divider */}
                <div
                    className="rule-line"
                    style={{ margin: '0.25rem 0.5rem 0.5rem' }}
                    role="separator"
                />

                {navItems.map((item) => {
                    const isActive =
                        pathname === item.href ||
                        (item.href !== '/' && pathname.startsWith(item.href))
                    const Icon = item.icon

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            data-active={isActive}
                            className="sidebar-nav-item"
                            aria-current={isActive ? 'page' : undefined}
                        >
                            <Icon
                                size={17}
                                strokeWidth={isActive ? 2 : 1.6}
                                aria-hidden="true"
                            />
                            <span>{item.name}</span>
                        </Link>
                    )
                })}
            </nav>

            {/* Sidebar footer */}
            <div className="sidebar-footer">
                {/* Command palette hint */}
                <button
                    className="flex items-center gap-2 w-full px-3 py-2.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
                    style={{ fontFamily: 'var(--font-ui)', fontSize: '0.75rem' }}
                    aria-label="Open command palette (Alt+K)"
                    onMouseEnter={() => setCmdHovered(true)}
                    onMouseLeave={() => setCmdHovered(false)}
                    onClick={() => {
                        // Dispatch event for command palette
                        window.dispatchEvent(new CustomEvent('openCommandPalette'))
                    }}
                >
                    <Command size={13} aria-hidden="true" />
                    <span className="flex-1 text-left">Search</span>
                    <kbd
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-border/50 text-[10px] md:text-sm font-mono"
                        style={{ opacity: cmdHovered ? 1 : 0.6, transition: 'opacity 150ms' }}
                    >
                        Alt K
                    </kbd>
                </button>

                {/* Legal */}
                <div className="flex items-center justify-between px-1">
                    <span
                        className="text-muted-foreground"
                        style={{ fontFamily: 'var(--font-ui)', fontSize: '0.75rem' }}
                    >
                        Legal
                    </span>
                    <div className="flex items-center gap-2">
                        <Link
                            href="/privacy"
                            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                            style={{ fontFamily: 'var(--font-ui)', fontSize: '0.6875rem' }}
                        >
                            Privacy
                        </Link>
                        <Link
                            href="/terms"
                            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                            style={{ fontFamily: 'var(--font-ui)', fontSize: '0.6875rem' }}
                        >
                            Terms
                        </Link>
                    </div>
                </div>

                {/* Theme toggle */}
                <div className="flex items-center justify-between px-1">
                    <span
                        className="text-muted-foreground"
                        style={{ fontFamily: 'var(--font-ui)', fontSize: '0.75rem' }}
                    >
                        Appearance
                    </span>
                    <ThemeToggle />
                </div>
            </div>
        </aside>
    )
}
