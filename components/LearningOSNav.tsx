'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV_ITEMS = [
    { href: '/', label: 'Today', emoji: '🎯', description: 'Daily Execution' },
    { href: '/week', label: 'Week', emoji: '📅', description: 'Weekly Strategy' },
    { href: '/goals', label: 'Goals', emoji: '🚀', description: 'Goal Management' },
]

export default function LearningOSNav() {
    const pathname = usePathname()

    return (
        <nav className="bg-secondary/50 border border-border rounded-2xl p-2 mb-8">
            <div className="flex flex-col sm:flex-row gap-2">
                {NAV_ITEMS.map(item => {
                    const isActive = pathname === item.href
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl 
                                transition-all font-medium
                                ${isActive
                                    ? 'bg-primary text-primary-foreground shadow-md'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                                }`}
                        >
                            <span className="text-lg">{item.emoji}</span>
                            <span>{item.label}</span>
                            <span className={`text-xs hidden sm:inline ${isActive ? 'opacity-80' : 'opacity-60'}`}>
                                {item.description}
                            </span>
                        </Link>
                    )
                })}
            </div>
        </nav>
    )
}
