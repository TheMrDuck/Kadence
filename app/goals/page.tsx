/**
 * Learning OS - Goals Page
 * Main view for managing all learning goals
 */

import GoalManagement from '@/components/goals/GoalManagement'
import { getGoals } from '@/lib/services/goals'
import { getUserIdFromCookies } from '@/lib/auth'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Target } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function GoalsPage() {
    const { userId, authenticated } = await getUserIdFromCookies()
    
    if (!authenticated || !userId) {
        redirect('/login')
    }
    
    const goals = await getGoals(userId)

    return (
        <main className="min-h-screen bg-background text-foreground p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center">
                            <Target className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-foreground">Goals</h1>
                            <p className="text-xs text-muted-foreground">Track your learning objectives</p>
                        </div>
                    </div>
                    <Link href="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                        ← Dashboard
                    </Link>
                </div>

                {/* Goal Management */}
                <div className="section-card">
                    <GoalManagement initialGoals={JSON.parse(JSON.stringify(goals))} />
                </div>
            </div>
        </main>
    )
}
