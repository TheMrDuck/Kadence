'use client'

import { useSearchParams } from 'next/navigation'
import FocusTimer from '@/components/FocusTimer'
import Link from 'next/link'
import { Suspense } from 'react'

function FocusContent() {
    const searchParams = useSearchParams()
    const goalId = searchParams.get('goalId')

    return (
        <div className="flex flex-col items-center justify-center min-h-[70vh] md:min-h-[80vh] p-3 md:p-4">
            <h1 className="text-2xl md:text-4xl font-bold mb-6 md:mb-8">Deep Work Session</h1>
            <FocusTimer initialGoalId={goalId} />
            <div className="mt-6 md:mt-8">
                <Link
                    href="/"
                    className="text-muted-foreground hover:text-foreground transition-colors text-sm md:text-base"
                >
                    ← <span className="hidden md:inline">Back to Dashboard</span><span className="md:hidden">Home</span>
                </Link>
            </div>
        </div>
    )
}

export default function FocusPage() {
    return (
        <Suspense fallback={
            <div className="flex flex-col items-center justify-center min-h-[70vh] md:min-h-[80vh] p-3 md:p-4">
                <h1 className="text-2xl md:text-4xl font-bold mb-6 md:mb-8">Deep Work Session</h1>
                <div className="animate-pulse">Loading...</div>
            </div>
        }>
            <FocusContent />
        </Suspense>
    )
}
