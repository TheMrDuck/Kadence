'use client'

import { usePathname } from 'next/navigation'
import SideNav from '@/components/SideNav'
import MarginRail from '@/components/MarginRail'
import BottomDock from '@/components/BottomDock'
import QuickAddFloatingBar from '@/components/QuickAddFloatingBar'
import { ReactNode } from 'react'

const authPaths = ['/login', '/forgot-password', '/reset-password', '/signup']
const marginRailPaths = ['/', '/today', '/focus'] // Pages where prayer times are the organizing spine

export default function AppShell({ children }: { children: ReactNode }) {
    const pathname = usePathname()
    const isAuthPage = authPaths.some(path => pathname.startsWith(path))
    const showMarginRail = marginRailPaths.some(path => pathname === path || pathname.startsWith(path + '/'))

    return (
        <>
            {!isAuthPage && showMarginRail && <MarginRail initialData={null} />}
            {!isAuthPage && !showMarginRail && <SideNav />}
            <div className={showMarginRail ? 'main-content--margin-rail' : 'main-content'}>
                <main id="main-content" className="page-inner" role="main" tabIndex={-1}>
                    {children}
                </main>
            </div>
            {!isAuthPage && <BottomDock />}
            {!isAuthPage && <QuickAddFloatingBar />}
        </>
    )
}