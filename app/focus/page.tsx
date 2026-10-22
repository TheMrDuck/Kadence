'use client'

import { useSearchParams } from 'next/navigation'
import FocusTimer from '@/components/FocusTimer'
import NotebookFolio from '@/components/NotebookFolio'
import { Suspense } from 'react'

function FocusContent() {
    const searchParams = useSearchParams()
    const goalId = searchParams.get('goalId')
    const blockId = searchParams.get('blockId')
    const todoId = searchParams.get('todoId')

    return (
        <NotebookFolio>
            <div className="max-w-3xl mx-auto space-y-6 md:space-y-8">
                {/* ── Journal Page Header ── */}
                <div className="journal-page-header text-center">
                    <p className="type-overline mb-1">Sanctuary</p>
                    <h1 className="journal-page-date">Deep Focus Desk</h1>
                    <p className="journal-page-entry-line">
                        Eliminate distractions and immerse yourself in single-task work.
                    </p>
                </div>

                {/* Timer card */}
                <div className="journal-card p-6 md:p-10 paper-grain shadow-hover">
                    <FocusTimer initialGoalId={goalId} initialBlockId={blockId} initialTodoId={todoId} />
                </div>
            </div>
        </NotebookFolio>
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
