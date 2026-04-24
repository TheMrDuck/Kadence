'use client'

import { useSearchParams } from 'next/navigation'
import FocusTimer from '@/components/FocusTimer'
import Link from 'next/link'
import { Suspense } from 'react'
import { Zap } from 'lucide-react'

function FocusContent() {
    const searchParams = useSearchParams()
    const goalId = searchParams.get('goalId')

    return (
        <main className="min-h-screen bg-background text-foreground p-4 md:p-8">
            <div className="max-w-2xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center">
                        <Zap className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-foreground">Deep Work</h1>
                        <p className="text-xs text-muted-foreground">Focus timer</p>
                    </div>
                </div>

                {/* Timer */}
                <div className="section-card p-8">
                    <FocusTimer initialGoalId={goalId} />
                </div>

                {/* Back */}
                <Link
                    href="/"
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                    ← Dashboard
                </Link>
            </div>
        </main>
    )
}

export default function FocusPage() {
    return (
        <Suspense fallback={
            <div className="flex flex-col items-center justify-center min-h-[70vh] p-4">
                <div className="section-card p-8">
                    <div className="animate-pulse">Loading...</div>
                </div>
            </div>
        }>
            <FocusContent />
        </Suspense>
    )
}
