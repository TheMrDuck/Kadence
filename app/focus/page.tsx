'use client'

import { useSearchParams } from 'next/navigation'
import FocusTimer from '@/components/FocusTimer'
import { Suspense } from 'react'

function FocusContent() {
    const searchParams = useSearchParams()
    const goalId = searchParams.get('goalId')
    const blockId = searchParams.get('blockId')
    const todoId = searchParams.get('todoId')

    return (
        <div className="max-w-2xl mx-auto space-y-6 md:space-y-8 py-4">
            {/* ── Journal Page Header ── */}
            <div className="journal-page-header text-center">
                <p className="type-overline mb-1">Sanctuary</p>
                <h1 className="journal-page-date">Deep Focus Desk</h1>
                <p className="journal-page-entry-line">
                    Eliminate distractions and immerse yourself in single-task work.
                </p>
            </div>

            {/* Timer view rendered directly on the journal folio paper */}
            <div className="py-2">
                <FocusTimer initialGoalId={goalId} initialBlockId={blockId} initialTodoId={todoId} />
            </div>
        </div>
    )
}

export default function FocusPage() {
    return (
        <Suspense fallback={
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
                <div className="animate-pulse type-body text-muted-foreground">Opening desk...</div>
            </div>
        }>
            <FocusContent />
        </Suspense>
    )
}
