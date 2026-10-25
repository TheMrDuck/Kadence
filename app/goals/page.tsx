import GoalManagement from '@/components/goals/GoalManagement'
import { getGoals } from '@/lib/services/goals'
import { getExamsWithCountdown, getAllScheduleItems } from '@/lib/data'
import { getUserIdFromCookies } from '@/lib/auth'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function GoalsPage() {
    const { userId, authenticated } = await getUserIdFromCookies()

    if (!authenticated || !userId) {
        redirect('/login')
    }

    const [goals, examsData, scheduleItems] = await Promise.all([
        getGoals(userId),
        getExamsWithCountdown(userId),
        getAllScheduleItems(userId),
    ])

    return (
        <GoalManagement
            initialGoals={JSON.parse(JSON.stringify(goals))}
            examsData={examsData}
            initialScheduleItems={JSON.parse(JSON.stringify(scheduleItems || []))}
        />
    )
}
