'use client'

import { useSearchParams } from 'next/navigation'
import FocusTimer from '@/components/FocusTimer'
import Link from 'next/link'
import { Suspense } from 'react'
import { Zap, ArrowLeft } from 'lucide-react'
import ParchmentWrapper from '@/components/ParchmentWrapper'

function FocusContent() {
    const searchParams = useSearchParams()
    const goalId = searchParams.get('goalId')
    const blockId = searchParams.get('blockId')

    return (
        <div className="max-w-2xl mx-auto">
            {/* Mobile-compact page header */}
            <div className="page-header-mobile">
                <div className="page-header-left">
                    <div className="page-header-icon">
                        <Zap className="w-4 h-4" />
                    </div>
                    <div>
                        <h1 className="page-title-mobile">Deep Work</h1>
                        <p className="page-subtitle-mobile">Focus timer</p>
                    </div>
                </div>
                <Link
                    href="/"
                    className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                    style={{ minHeight: 44, minWidth: 44, display: 'flex', alignItems: 'center' }}
                    aria-label="Back to Dashboard"
                >
                    <ArrowLeft size={16} />
                    <span className="hidden md:inline text-sm">Dashboard</span>
                </Link>
            </div>

            {/* Timer */}
            <div className="section-card p-3 md:p-6 overflow-hidden">
                <FocusTimer initialGoalId={goalId} initialBlockId={blockId} />
            </div>
        </div>
    )
}

export default function FocusPage() {
    return (
        <ParchmentWrapper>
            <Suspense fallback={
                <div className="flex flex-col items-center justify-center min-h-[60vh]">
                    <div className="animate-pulse text-sm text-muted-foreground">Loading...</div>
                </div>
            }>
                <FocusContent />
            </Suspense>
        </ParchmentWrapper>
    )
}
