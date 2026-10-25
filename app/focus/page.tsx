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
        <div className="w-full">
            <FocusTimer initialGoalId={goalId} initialBlockId={blockId} initialTodoId={todoId} />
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
