import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { format } from 'date-fns'
import { requireAuth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const searchParams = request.nextUrl.searchParams
        const includeActivity = searchParams.get('activity') === 'true'

        // Get activity history if requested
        let activityHistory: { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }[] = []
        if (includeActivity) {
            const allLogs = await prisma.activityLog.findMany({
                where: { userId },
                select: { createdAt: true }
            })

            const activityMap = new Map<string, number>()
            allLogs.forEach((log: { createdAt: Date }) => {
                const dateStr = format(log.createdAt, 'yyyy-MM-dd')
                activityMap.set(dateStr, (activityMap.get(dateStr) || 0) + 1)
            })

            activityHistory = Array.from(activityMap.entries()).map(([date, count]) => {
                let level: 0 | 1 | 2 | 3 | 4 = 0
                if (count >= 1) level = 1
                if (count >= 3) level = 2
                if (count >= 5) level = 3
                if (count >= 8) level = 4
                return { date, count, level }
            })
        }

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

        completedTodos.forEach(todo => {
            if (todo.completedAt) {
                const dayName = days[todo.completedAt.getDay()]
                const dayEntry = chartData.find(d => d.name === dayName)
                if (dayEntry) dayEntry.tasks++
            }
        })

        // Get Total XP (based on completed todos + streak bonus)
        const streak = await prisma.globalStreak.findUnique({
            where: { userId }
        })

        const allCompletedCount = await prisma.todoItem.count({
            where: { userId, isCompleted: true }
        })

        // XP = completed todos * 20 + streak bonus * 100
        const streakBonus = streak?.currentStreak || 0
        const totalXp = (allCompletedCount * 20) + (streakBonus * 100)

        return NextResponse.json({
            success: true,
            chartData,
            totalXp,
            ...(includeActivity && { activityHistory })
        })

    } catch (error) {
        console.error('Error fetching stats:', error)
        return NextResponse.json({ success: false, error: 'Failed' }, { status: 500 })
    }
}
