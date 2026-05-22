/**
 * Learning OS - Goals Page
 * Main view for managing all learning goals
 */

import GoalManagement from '@/components/goals/GoalManagement'
import { getGoals } from '@/lib/services/goals'
import { getUserIdFromCookies } from '@/lib/auth'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Target, ArrowLeft } from 'lucide-react'
import ParchmentWrapper from '@/components/ParchmentWrapper'

export const dynamic = 'force-dynamic'

export default async function GoalsPage() {
    const { userId, authenticated } = await getUserIdFromCookies()
    
    if (!authenticated || !userId) {
        redirect('/login')
    }
    
    const goals = await getGoals(userId)

    return (
        <ParchmentWrapper>
            <div className="max-w-5xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center">
                            <Target className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                            <h1 className="font-serif text-2xl text-foreground italic">Goals</h1>
                            <p className="text-xs text-foreground/60 tabular-mono">Track your learning objectives</p>
                        </div>
                    </div>
                    <Link href="/" className="flex items-center gap-1.5 text-sm text-muted-foreground/60 hover:text-foreground transition-colors min-h-[44px] py-2">
                        <ArrowLeft size={14} />
                        Dashboard
                    </Link>
                </div>

                {/* Goal Management */}
                <GoalManagement initialGoals={JSON.parse(JSON.stringify(goals))} />
            </div>
        </ParchmentWrapper>
    )
}

