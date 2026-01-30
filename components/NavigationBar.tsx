'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

export default function NavigationBar() {
    const pathname = usePathname()

    // Simple navigation items
    const navItems = [
        { name: 'Dashboard', href: '/' },
        { name: 'Focus Mode', href: '/focus' },
        { name: 'Analytics', href: '/stats' },
        { name: 'Settings', href: '/settings' },
    ]

    return (
        <nav className="flex items-center space-x-6 text-sm font-medium">
            {navItems.map((item) => (
                <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                        "transition-colors hover:text-foreground/80",
                        pathname === item.href ? "text-foreground font-bold" : "text-foreground/60"
                    )}
                >
                    {item.name}
                </Link>
            ))}
        </nav>
    )
}
