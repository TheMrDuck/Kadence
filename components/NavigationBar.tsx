'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

export default function NavigationBar() {
    const pathname = usePathname()
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

    // Simple navigation items
    const navItems = [
        { name: 'Dashboard', href: '/' },
        { name: 'Focus Mode', href: '/focus' },
        { name: 'Analytics', href: '/stats' },
        { name: 'Settings', href: '/settings' },
    ]

    return (
        <>
            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center space-x-6 text-sm font-medium">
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

            {/* Mobile Nav Toggle */}
            <button
                className="md:hidden p-2 text-foreground"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label="Toggle Menu"
            >
                {isMobileMenuOpen ? '✕' : '☰'}
            </button>

            {/* Mobile Menu Dropdown */}
            {isMobileMenuOpen && (
                <div className="absolute top-14 left-0 w-full bg-background border-b border-border p-4 md:hidden flex flex-col space-y-4 shadow-lg animate-in slide-in-from-top-5">
                    {navItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className={cn(
                                "text-lg font-medium transition-colors hover:text-primary",
                                pathname === item.href ? "text-primary" : "text-foreground/60"
                            )}
                        >
                            {item.name}
                        </Link>
                    ))}
                </div>
            )}
        </>
    )
}
