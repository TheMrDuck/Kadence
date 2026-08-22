'use client'

import { usePathname } from 'next/navigation'
import { ReactNode } from 'react'

const authPaths = ['/login', '/forgot-password', '/reset-password', '/signup']

export default function AuthGuard({ children }: { children: ReactNode }) {
    const pathname = usePathname()
    const isAuthPage = authPaths.some(path => pathname.startsWith(path))

    if (isAuthPage) {
        return <>{children}</>
    }

    return (
        <>
            {children}
        </>
    )
}