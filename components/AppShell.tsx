'use client'

import { usePathname } from 'next/navigation'
import SideNav from '@/components/SideNav'
import BottomDock from '@/components/BottomDock'
import QuickAddFloatingBar from '@/components/QuickAddFloatingBar'
import NotebookFolio from '@/components/NotebookFolio'
import { ReactNode } from 'react'

const authPaths = ['/login', '/forgot-password', '/reset-password', '/signup']

export default function AppShell({ children }: { children: ReactNode }) {
    const pathname = usePathname()
    const isAuthPage = pathname ? authPaths.some(path => pathname.startsWith(path)) : false

    return (
        <>
            {!isAuthPage && <SideNav />}
            <div className={isAuthPage ? "auth-main-content" : "main-content"}>
                <main id="main-content" className={isAuthPage ? "auth-page-inner" : "page-inner"} tabIndex={-1}>
                    {isAuthPage ? children : <NotebookFolio>{children}</NotebookFolio>}
                </main>
            </div>
            {!isAuthPage && <BottomDock />}
            {!isAuthPage && <QuickAddFloatingBar />}
        </>
    )
}
