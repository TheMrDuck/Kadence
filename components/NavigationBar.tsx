'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import ThemeToggle from './ThemeToggle'
import { Menu, X } from 'lucide-react'

export default function NavigationBar() {
    const pathname = usePathname()
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

    const navItems = [
        { name: 'Dashboard', href: '/' },
        { name: 'Focus', href: '/focus' },
        { name: 'Journal', href: '/journal' },
        { name: 'Analytics', href: '/stats' },
        { name: 'Settings', href: '/settings' },
    ]

    return (
        <>
            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center space-x-6 text-sm">
                {navItems.map((item) => {
                    const isActive = pathname === item.href
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "relative inline-flex items-center min-h-[44px] transition-colors hover:text-foreground/80",
                                isActive ? "text-foreground" : "text-foreground/50"
                            )}
                        >
                            {item.name}
                            {isActive && (
                                <span className="absolute bottom-0 left-0 right-0 h-px bg-primary" />
                            )}
                        </Link>
                    )
                })}
            </nav>

            {/* Mobile Nav Toggle */}
            <button
                className="md:hidden p-2 text-foreground hover:bg-secondary/80 rounded-md transition-colors touch-target"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label="Toggle Menu"
            >
                {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

            {/* Mobile Menu Overlay */}
            {isMobileMenuOpen && (
                <div className="fixed inset-0 top-[3.5rem] z-50 bg-background p-6 md:hidden flex flex-col space-y-6 shadow-sidebar animate-in slide-in-from-top-5">
                    {navItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className={cn(
                                "font-display text-xl transition-colors py-3 border-b border-border/40",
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
