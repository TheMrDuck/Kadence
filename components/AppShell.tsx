'use client'

import { usePathname } from 'next/navigation'
import SideNav from '@/components/SideNav'
import BottomDock from '@/components/BottomDock'
import QuickAddFloatingBar from '@/components/QuickAddFloatingBar'
import { ReactNode } from 'react'

const authPaths = ['/login', '/forgot-password', '/reset-password', '/signup']

export default function AppShell({ children }: { children: ReactNode }) {
    const pathname = usePathname()
    const isAuthPage = authPaths.some(path => pathname.startsWith(path))

    if (isAuthPage) {
        return (
            <main id="main-content" className="w-full min-h-screen flex items-center justify-center p-4" tabIndex={-1}>
                {children}
            </main>
        )
    }

    return (
        <>
            <SideNav />
            <div className="main-content">
                <main id="main-content" className="page-inner" tabIndex={-1}>
                    {children}
                </main>
            </div>
            <BottomDock />
            <QuickAddFloatingBar />
        </>
    )
}
