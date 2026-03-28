import { NextRequest, NextResponse } from 'next/server'
import { 
    calculateDailyStreak, 
    recordDailyCompletion, 
    getStreakStatus, 
    updateStreakSettings,
    checkAndResetStaleStreaks,
    getCategoryStreaks
} from '@/lib/services/streaks'
import { requireAuth } from '@/lib/auth'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        const searchParams = request.nextUrl.searchParams
        const type = searchParams.get('type')

        if (type === 'status') {
            const status = await getStreakStatus(userId)
            return NextResponse.json(status)
        }

        if (type === 'category') {
            const categories = await getCategoryStreaks(userId)
            return NextResponse.json({ categoryStreaks: categories })
        }

        // Default: get daily streak
        const streak = await calculateDailyStreak(userId)
        return NextResponse.json(streak)
    } catch (error) {
        console.error('Error fetching streak:', error)
        return NextResponse.json({ error: 'Failed to fetch streak' }, { status: 500 })
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        const body = await request.json()
        const { action, ...data } = body

        if (action === 'record') {
            const { tasksCompleted, totalTasks, categories, firstCompletionTime, totalMinutesWorked } = data
            
            if (tasksCompleted === undefined || totalTasks === undefined) {
                return NextResponse.json(
                    { error: 'tasksCompleted and totalTasks are required' },
                    { status: 400 }
                )
            }

            const result = await recordDailyCompletion(
                userId,
                tasksCompleted,
                totalTasks,
                categories || [],
                firstCompletionTime,
                totalMinutesWorked
            )
            return NextResponse.json(result)
        }

        if (action === 'settings') {
            const result = await updateStreakSettings(userId, data.settings)
            return NextResponse.json(result)
        }

        if (action === 'reset-check') {
            const result = await checkAndResetStaleStreaks(userId)
            return NextResponse.json(result)
        }

        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    } catch (error) {
        console.error('Error in streak API:', error)
        return NextResponse.json({ error: 'Failed to process request' }, { status: 500 })
    }
}
