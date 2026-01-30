import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const userId = searchParams.get('userId') || 'default-user'

        // Get completed todos for last 7 days chart
        const sevenDaysAgo = new Date()
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

        const completedTodos = await prisma.todoItem.findMany({
            where: {
                userId,
                isCompleted: true,
                completedAt: {
                    gte: sevenDaysAgo
                }
            }
        })

        // Group by day name
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
        const chartData = days.map(day => ({ name: day, tasks: 0 }))

        // Reorder to match current week perspective? Or static Mon-Sun? 
        // Let's use static Mon-Sun or simply count per day.
        // Simple aggregation:
        completedTodos.forEach(todo => {
            if (todo.completedAt) {
                const dayName = days[todo.completedAt.getDay()]
                const dayEntry = chartData.find(d => d.name === dayName)
                if (dayEntry) dayEntry.tasks++
            }
        })

        // Get Total XP
        const streak = await prisma.globalStreak.findUnique({
            where: { userId }
        })

        // Calculate XP (Virtual, as per Step 769 logic)
        let totalXp = 0
        if (streak) {
            // Re-use logic from lib/data.ts if possible, or duplicate for API speed
            // XP = (streak * 100) + (totalActivities * 50)
            // But 'totalActivities' isn't stored in DB directly as a sum?
            // Wait, logic in lib/data.ts was: 
            // const xp = (globalStreak.currentStreak * 100) + (activitiesCompleted * 50)
            // 'activitiesCompleted' was calculated on the fly for *today*.
            // We need a stored TOTAL XP or calculate based on history.
            // Since we don't track *every* activity history in DB (just streak), let's approximate:
            // XP = currentStreak * 100 + (completedTodosCount * 10)

            const allCompletedCount = await prisma.todoItem.count({
                where: { userId, isCompleted: true }
            })
            totalXp = (streak.currentStreak * 100) + (allCompletedCount * 20)
        }

        return NextResponse.json({
            success: true,
            chartData,
            totalXp
        })

    } catch (error) {
        console.error('Error fetching stats:', error)
        return NextResponse.json({ success: false, error: 'Failed' }, { status: 500 })
    }
}
