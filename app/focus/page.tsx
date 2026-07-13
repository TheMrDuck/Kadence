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
        <div className="max-w-2xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center">
                        <Zap className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                        <h1 className="font-serif text-2xl text-foreground italic">Deep Work</h1>
                        <p className="text-xs text-foreground/60 tabular-mono">Focus timer</p>
                    </div>
                </div>
                <Link href="/" className="flex items-center gap-1.5 text-sm text-muted-foreground/60 hover:text-foreground transition-colors min-h-[44px] py-2">
                    <ArrowLeft size={14} />
                    Dashboard
                </Link>
            </div>

            {/* Timer */}
            <div className="section-card p-6 overflow-hidden">
                <FocusTimer initialGoalId={goalId} initialBlockId={blockId} />
            </div>
        </div>
    )
}

export default function FocusPage() {
    return (
        <ParchmentWrapper>
            <Suspense fallback={
                <div className="flex flex-col items-center justify-center min-h-[70vh]">
                    <div className="animate-pulse text-sm text-muted-foreground">Loading...</div>
                </div>
            }>
                <FocusContent />
            </Suspense>
        </ParchmentWrapper>
    )
}

