'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV_ITEMS = [
    { href: '/', label: 'Today' },
    { href: '/week', label: 'Week' },
    { href: '/goals', label: 'Goals' },
]

export default function LearningOSNav() {
    const pathname = usePathname()

    return (
        <nav className="mb-8">
            <div className="flex items-center gap-6">
                {NAV_ITEMS.map(item => {
                    const isActive = pathname === item.href
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`relative pb-1 font-serif text-lg transition-colors
                                ${isActive
                                    ? 'text-foreground'
                                    : 'text-muted-foreground hover:text-foreground/70'
                                }`}
                        >
                            {item.label}
                            {isActive && (
                                <span className="absolute bottom-0 left-0 right-0 h-px bg-primary" />
                            )}
                        </Link>
                    )
                })}
            </div>
            <div className="rule-line mt-3" />
        </nav>
    )
}
