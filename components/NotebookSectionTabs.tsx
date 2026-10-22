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

export interface NavTabItem {
    name: string
    href: string
    icon: typeof BookOpen
    tagColor: string
    description: string
}

export const NOTEBOOK_TABS: NavTabItem[] = [
    {
        name: 'Today',
        href: '/',
        icon: BookOpen,
        tagColor: 'var(--tab-today)',
        description: 'Open Daily Journal',
    },
    {
        name: 'Week',
        href: '/week',
        icon: CalendarDays,
        tagColor: 'var(--tab-week)',
        description: 'Weekly Spread & Planning',
    },
    {
        name: 'Focus',
        href: '/focus',
        icon: Timer,
        tagColor: 'var(--tab-focus)',
        description: 'Deep Work & Pomodoro',
    },
    {
        name: 'Goals',
        href: '/goals',
        icon: Target,
        tagColor: 'var(--tab-goals)',
        description: 'Chapters & Milestones',
    },
    {
        name: 'Journal',
        href: '/journal',
        icon: PenTool,
        tagColor: 'var(--tab-journal)',
        description: 'Freehand Canvas & Notes',
    },
    {
        name: 'Analytics',
        href: '/stats',
        icon: BarChart2,
        tagColor: 'var(--tab-analytics)',
        description: 'Progress Review & Insights',
    },
    {
        name: 'Settings',
        href: '/settings',
        icon: Settings,
        tagColor: 'var(--tab-settings)',
        description: 'Preferences & Config',
    },
]

export default function NotebookSectionTabs() {
    const pathname = usePathname()
    const { hapticSelection } = useHaptics()

    return (
        <aside
            className="notebook-section-tabs-rail"
            role="navigation"
            aria-label="Notebook section dividers"
        >
            <div className="notebook-tabs-stack" role="tablist">
                {NOTEBOOK_TABS.map((tab, idx) => {
                    const isActive =
                        pathname === tab.href ||
                        (tab.href !== '/' && pathname.startsWith(tab.href))
                    const Icon = tab.icon

                    return (
                        <Link
                            key={tab.href}
                            href={tab.href}
                            onClick={() => hapticSelection()}
                            className="notebook-tab-item group"
                            data-active={isActive}
                            data-tab={tab.name.toLowerCase()}
                            role="tab"
                            aria-selected={isActive}
                            aria-label={`${tab.name} section: ${tab.description}`}
                            tabIndex={0}
                            style={{
                                '--tab-color': tab.tagColor,
                                '--tab-index': idx,
                            } as React.CSSProperties}
                        >
                            {/* Physical Tab Outer Flap */}
                            <div className="notebook-tab-flap">
                                <span className="notebook-tab-icon" aria-hidden="true">
                                    <Icon
                                        size={16}
                                        strokeWidth={isActive ? 2.4 : 1.8}
                                    />
                                </span>
                                <span className="notebook-tab-label">
                                    {tab.name}
                                </span>
                            </div>

                            {/* Active connection seam (merges with paper surface) */}
                            {isActive && (
                                <span
                                    className="notebook-tab-active-bridge"
                                    aria-hidden="true"
                                />
                            )}
                        </Link>
                    )
                })}
            </div>
        </aside>
    )
}
