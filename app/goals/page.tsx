/**
 * Learning OS - Goals Page
 * Main view for managing all learning goals
 */

import GoalManagement from '@/components/goals/GoalManagement'
import { getGoals } from '@/lib/services/goals'
import { getUserIdFromCookies } from '@/lib/auth'
import Link from 'next/link'
import { redirect } from 'next/navigation'

// Force dynamic rendering to prevent build-time DB calls
export const dynamic = 'force-dynamic'

export default async function GoalsPage() {
    const { userId, authenticated } = await getUserIdFromCookies()
    
    // Redirect to login if not authenticated
    if (!authenticated || !userId) {
        redirect('/login')
    }
    
    const goals = await getGoals(userId)

    return (
        <main className="min-h-screen bg-background text-foreground p-3 md:p-8">
            <div className="max-w-6xl mx-auto">
                {/* Navigation */}
                <nav className="mb-4 md:mb-8 flex items-center justify-between">
                    <Link href="/" className="text-muted-foreground hover:text-foreground transition-colors text-sm md:text-base">
                        ← <span className="hidden md:inline">Back to Dashboard</span><span className="md:hidden">Home</span>
                    </Link>
                </nav>

                {/* Goal Management */}
                <GoalManagement initialGoals={JSON.parse(JSON.stringify(goals))} />
            </div>
        </main>
    )
}
