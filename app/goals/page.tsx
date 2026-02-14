/**
 * Learning OS - Goals Page
 * Main view for managing all learning goals
 */

import GoalManagement from '@/components/goals/GoalManagement'
import { getGoals } from '@/lib/services/goals'
import Link from 'next/link'

// Force dynamic rendering to prevent build-time DB calls
export const dynamic = 'force-dynamic'

export default async function GoalsPage() {
    const goals = await getGoals('default-user')

    return (
        <main className="min-h-screen bg-background text-foreground p-4 md:p-8">
            <div className="max-w-6xl mx-auto">
                {/* Navigation */}
                <nav className="mb-8 flex items-center justify-between">
                    <Link href="/" className="text-muted-foreground hover:text-foreground transition-colors">
                        ← Back to Dashboard
                    </Link>
                </nav>

                {/* Goal Management */}
                <GoalManagement initialGoals={JSON.parse(JSON.stringify(goals))} />
            </div>
        </main>
    )
}
