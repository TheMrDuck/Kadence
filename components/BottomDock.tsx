'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useHaptics } from '@/hooks/useHaptics'
import {
    BookOpen,
    CalendarDays,
    Timer,
    Target,
    BarChart2,
    PenTool,
    Settings,
} from 'lucide-react'

const navItems = [
    { name: 'Today',    href: '/',         icon: BookOpen,    tabColor: 'var(--tab-today)' },
    { name: 'Week',     href: '/week',     icon: CalendarDays,tabColor: 'var(--tab-week)' },
    { name: 'Focus',    href: '/focus',    icon: Timer,       tabColor: 'var(--tab-focus)' },
    { name: 'Goals',    href: '/goals',    icon: Target,      tabColor: 'var(--tab-goals)' },
    { name: 'Journal',  href: '/journal',  icon: PenTool,     tabColor: 'var(--tab-journal)' },
    { name: 'Stats',    href: '/stats',    icon: BarChart2,   tabColor: 'var(--tab-analytics)' },
    { name: 'Settings', href: '/settings', icon: Settings,   tabColor: 'var(--tab-settings)' },
]

export default function BottomDock() {
    const pathname = usePathname()
    const { hapticSelection } = useHaptics()

    const handleNav = () => {
        hapticSelection()
    }

    return (
        <nav
            className="bottom-dock lg:hidden"
            role="navigation"
            aria-label="Mobile notebook section tabs"
        >
            <div className="bottom-dock-tabs-strip">
                {navItems.map((item) => {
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
                            className="dock-tab-item"
                            role="tab"
                            aria-selected={isActive}
                            aria-current={isActive ? 'page' : undefined}
                            aria-label={`${item.name} section`}
                            style={{
                                '--tab-color': item.tabColor,
                            } as React.CSSProperties}
                        >
                            <span className="dock-tab-icon-wrap">
                                <Icon
                                    size={18}
                                    strokeWidth={isActive ? 2.4 : 1.7}
                                    aria-hidden="true"
                                />
                            </span>
                            <span className="dock-tab-label">
                                {item.name}
                            </span>
                        </Link>
                    )
                })}
            </div>
        </nav>
    )
}
