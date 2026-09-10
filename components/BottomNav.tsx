'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useHaptics } from '@/hooks/useHaptics'
import { Home, CalendarDays, Clock, Target, BarChart3, Settings } from 'lucide-react'

const navItems = [
  { name: 'Today',  href: '/',        icon: Home },
  { name: 'Week',   href: '/week',    icon: CalendarDays },
  { name: 'Focus',  href: '/focus',   icon: Clock },
  { name: 'Goals',  href: '/goals',   icon: Target },
  { name: 'Stats',  href: '/stats',   icon: BarChart3 },
  { name: 'More',   href: '/settings',icon: Settings },
]

export default function BottomNav() {
  const pathname = usePathname()
  const { hapticSelection } = useHaptics()

  return (
    <nav className="bottom-nav md:hidden" role="navigation" aria-label="Mobile navigation">
      {navItems.map((item) => {
        const isActive =
          pathname === item.href ||
          (item.href !== '/' && pathname.startsWith(item.href))
        const Icon = item.icon

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => hapticSelection()}
            data-active={isActive}
            className="bottom-nav-item"
            aria-current={isActive ? 'page' : undefined}
            aria-label={item.name}
          >
            {/* Active pill background — animated via CSS */}
            <span className="bottom-nav-item-pill" aria-hidden="true" />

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
  )
}
