'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import ThemeToggle from './ThemeToggle'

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
                className="md:hidden p-2 text-foreground hover:bg-secondary/80 rounded-md transition-colors"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label="Toggle Menu"
            >
                {isMobileMenuOpen ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 18 12" /></svg>
                ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" x2="20" y1="12" y2="12" /><line x1="4" x2="20" y1="6" y2="6" /><line x1="4" x2="20" y1="18" y2="18" /></svg>
                )}
            </button>

            {/* Mobile Menu Dropdown */}
            {/* Mobile Menu Overlay */}
            {isMobileMenuOpen && (
                <div className="fixed inset-0 top-[3.5rem] z-50 bg-background/95 backdrop-blur-sm p-6 md:hidden flex flex-col space-y-6 shadow-lg animate-in slide-in-from-top-5">
                    {navItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className={cn(
                                "text-xl font-semibold transition-colors hover:text-primary py-3 border-b border-border/40",
                                pathname === item.href ? "text-primary" : "text-foreground/80"
                            )}
                        >
                            {item.name}
                        </Link>
                    ))}
                    <div className="pt-4 border-t border-border/40 flex items-center justify-between">
                        <span className="text-foreground/80 font-medium">Theme</span>
                        <ThemeToggle />
                    </div>
                </div>
            )}
        </>
    )
}
