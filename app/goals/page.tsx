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
            <div className="max-w-5xl mx-auto space-y-3 md:space-y-6">
                {/* Mobile-compact page header */}
                <div className="page-header-mobile">
                    <div className="page-header-left">
                        <div className="page-header-icon">
                            <Target className="w-4 h-4" />
                        </div>
                        <div>
                            <h1 className="page-title-mobile">Goals</h1>
                            <p className="page-subtitle-mobile">Track your objectives</p>
                        </div>
                    </div>
                    <Link
                        href="/"
                        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                        style={{ minHeight: 44, minWidth: 44, display: 'flex', alignItems: 'center' }}
                        aria-label="Back to Dashboard"
                    >
                        <ArrowLeft size={16} />
                        <span className="hidden md:inline">Dashboard</span>
                    </Link>
                </div>

                {/* Goal Management */}
                <GoalManagement initialGoals={JSON.parse(JSON.stringify(goals))} />
            </div>
        </ParchmentWrapper>
    )
}
