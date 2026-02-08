'use client'

import { useSearchParams } from 'next/navigation'
import FocusTimer from '@/components/FocusTimer'
import Link from 'next/link'
import { Suspense } from 'react'

function FocusContent() {
    const searchParams = useSearchParams()
    const goalId = searchParams.get('goalId')

    return (
        <div className="flex flex-col items-center justify-center min-h-[80vh] p-4">
            <h1 className="text-4xl font-bold mb-8">Deep Work Session</h1>
            <FocusTimer initialGoalId={goalId} />
            <div className="mt-8">
                <Link
                    href="/"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                >
                    ← Back to Dashboard
                </Link>
            </div>
        </div>
    )
}

export default function FocusPage() {
    return (
        <Suspense fallback={
            <div className="flex flex-col items-center justify-center min-h-[80vh] p-4">
                <h1 className="text-4xl font-bold mb-8">Deep Work Session</h1>
                <div className="animate-pulse">Loading...</div>
            </div>
        }>
            <FocusContent />
        </Suspense>
    )
}
