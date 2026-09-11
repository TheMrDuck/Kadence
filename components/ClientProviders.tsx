'use client'

import dynamic from 'next/dynamic'
import { ReactNode } from 'react'

const PageTransition = dynamic(() => import('@/components/PageTransition'), { ssr: false })

export default function ClientProviders({ children }: { children: ReactNode }) {
    return (
        <PageTransition>
            {children}
        </PageTransition>
    )
}
