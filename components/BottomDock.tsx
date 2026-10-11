'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useHaptics } from '@/hooks/useHaptics'
import { useState } from 'react'
import {
    BookOpen,
    CalendarDays,
    Timer,
    Target,
    BarChart2,
    PenTool,
    Settings,
    Plus,
    X,
} from 'lucide-react'

const navItems = [
    { name: 'Today',    href: '/',         icon: BookOpen },
    { name: 'Week',     href: '/week',     icon: CalendarDays },
    { name: 'Journal',  href: '/journal',  icon: PenTool },
    { name: 'Focus',    href: '/focus',    icon: Timer },
    { name: 'Goals',    href: '/goals',    icon: Target },
    { name: 'Stats',    href: '/stats',    icon: BarChart2 },
    { name: 'Settings', href: '/settings', icon: Settings },
]

export default function BottomDock() {
    const pathname = usePathname()
    const { hapticSelection } = useHaptics()
    const [fabOpen, setFabOpen] = useState(false)

    const leftItems  = navItems.slice(0, 3)
    const focusItem  = navItems[3]
    const rightItems = navItems.slice(4, 7)

    const handleNav = () => {
        hapticSelection()
        if (fabOpen) setFabOpen(false)
    }

    const handleFocus = () => {
        hapticSelection()
        if (fabOpen) setFabOpen(false)
    }

    return (
        <>
            {/* Backdrop when FAB is open */}
            {fabOpen && (
                <div
                    className="fixed inset-0 z-40"
                    onClick={() => setFabOpen(false)}
                    aria-hidden="true"
                />
            )}

            <nav
                className="bottom-dock md:hidden"
                role="navigation"
                aria-label="Bottom navigation"
            >
                {/* Left nav items */}
                {leftItems.map((item) => {
                    const isActive = pathname === item.href
                    const Icon = item.icon
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={handleNav}
                            data-active={isActive}
                            className="dock-item"
                            aria-current={isActive ? 'page' : undefined}
                            aria-label={item.name}
                        >
                            <Icon
                                size={20}
                                strokeWidth={isActive ? 2.2 : 1.6}
                                aria-hidden="true"
                            />
                            <span>{item.name}</span>
                        </Link>
                    )
                })}

                {/* Center Focus item (special styling) */}
                {(() => {
                    const isFocusActive = pathname === focusItem.href
                    return (
                        <Link
                            href={focusItem.href}
                            onClick={handleFocus}
                            data-active={isFocusActive}
                            className="dock-item"
                            aria-current={isFocusActive ? 'page' : undefined}
                            aria-label="Focus"
                        >
                            <Timer
                                size={20}
                                strokeWidth={isFocusActive ? 2.2 : 1.6}
                                aria-hidden="true"
                            />
                            <span>Focus</span>
                        </Link>
                    )
                })()}

                {/* Right nav items */}
                {rightItems.map((item) => {
                    const isActive =
                        pathname === item.href ||
                        (item.href !== '/' && pathname.startsWith(item.href))
                    const Icon = item.icon
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={handleNav}
                            data-active={isActive}
                            className="dock-item"
                            aria-current={isActive ? 'page' : undefined}
                            aria-label={item.name}
                        >
                            <Icon
                                size={20}
                                strokeWidth={isActive ? 2.2 : 1.6}
                                aria-hidden="true"
                            />
                            <span>{item.name}</span>
                        </Link>
                    )
                })}
            </nav>
        </>
    )
}
