import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { format, subDays, startOfWeek, endOfWeek, eachDayOfInterval } from 'date-fns'
import { requireAuth } from '@/lib/auth'
import { checkRateLimit, getRateLimitInfo, getClientIP } from '@/lib/rateLimit'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        // Rate limit: 30 requests per minute per user
        const ip = getClientIP(request.headers)
        const rateLimitKey = `stats:${userId}:${ip}`
        if (!await checkRateLimit(rateLimitKey, 30, 60 * 1000)) {
            const { headers } = await getRateLimitInfo(rateLimitKey, 30, 60 * 1000)
            return NextResponse.json(
                { success: false, error: 'Too many requests. Please try again later.' },
                { status: 429, headers }
            )
        }

        const searchParams = request.nextUrl.searchParams
        const includeActivity = searchParams.get('activity') === 'true'
        const includeWeekly = searchParams.get('weekly') === 'true'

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

        // Weekly comparison data
        let weeklyData: {
            daily: { name: string; thisWeek: number; lastWeek: number; productivity: number }[]
            totalThisWeek: number
            totalLastWeek: number
            improvement: number
        } | null = null
        if (includeWeekly) {
            const today = new Date()
            
            // This week
            const thisWeekStart = startOfWeek(today, { weekStartsOn: 1 })
            const thisWeekEnd = endOfWeek(today, { weekStartsOn: 1 })
            
            // Last week
            const lastWeekStart = subDays(thisWeekStart, 7)
            const lastWeekEnd = subDays(thisWeekEnd, 7)

            // Get todos completed this week
            const thisWeekTodos = await prisma.todoItem.findMany({
                where: {
                    userId,
                    isCompleted: true,
                    completedAt: {
                        gte: thisWeekStart,
                        lte: thisWeekEnd
                    }
                }
            })

            // Get todos completed last week
            const lastWeekTodos = await prisma.todoItem.findMany({
                where: {
                    userId,
                    isCompleted: true,
                    completedAt: {
                        gte: lastWeekStart,
                        lte: lastWeekEnd
                    }
                }
            })

            // Get focus sessions this week
            const thisWeekFocusSessions = await prisma.focusSession.findMany({
                where: {
                    userId,
                    completed: true,
                    createdAt: {
                        gte: thisWeekStart,
                        lte: thisWeekEnd
                    }
                }
            })

            // Get focus sessions last week
            const lastWeekFocusSessions = await prisma.focusSession.findMany({
                where: {
                    userId,
                    completed: true,
                    createdAt: {
                        gte: lastWeekStart,
                        lte: lastWeekEnd
                    }
                }
            })

            // Habit completions for the weekly comparison — sourced EXCLUSIVELY
            // from the Habit model (lastCompletedAt), never from ActivityLog,
            // so habits are counted exactly once in weeklyData.
            const thisWeekHabits = await prisma.habit.findMany({
                where: {
                    userId,
                    lastCompletedAt: {
                        gte: thisWeekStart,
                        lte: thisWeekEnd
                    }
                }
            })

            const lastWeekHabits = await prisma.habit.findMany({
                where: {
                    userId,
                    lastCompletedAt: {
                        gte: lastWeekStart,
                        lte: lastWeekEnd
                    }
                }
            })

            // Get completed blocks this week
            const thisWeekPlan = await prisma.weeklyPlan.findFirst({
                where: {
                    userId,
                    weekStart: {
                        gte: new Date(thisWeekStart.getTime() - 86400000),
                        lte: new Date(thisWeekStart.getTime() + 86400000),
                    },
                },
                include: { days: true },
            })

            const lastWeekPlan = await prisma.weeklyPlan.findFirst({
                where: {
                    userId,
                    weekStart: {
                        gte: new Date(lastWeekStart.getTime() - 86400000),
                        lte: new Date(lastWeekStart.getTime() + 86400000),
                    },
                },
                include: { days: true },
            })

            // Group by day - combine todos, focus sessions, and block completions
            const thisWeekByDay = new Map<string, number>()
            const lastWeekByDay = new Map<string, number>()

            // Add todos
            thisWeekTodos.forEach(todo => {
                if (todo.completedAt) {
                    const dayName = days[todo.completedAt.getDay()]
                    thisWeekByDay.set(dayName, (thisWeekByDay.get(dayName) || 0) + 1)
                }
            })

            lastWeekTodos.forEach(todo => {
                if (todo.completedAt) {
                    const dayName = days[todo.completedAt.getDay()]
                    lastWeekByDay.set(dayName, (lastWeekByDay.get(dayName) || 0) + 1)
                }
            })

            // Add focus sessions (each session counts as 1 activity)
            thisWeekFocusSessions.forEach(session => {
                const dayName = days[session.createdAt.getDay()]
                thisWeekByDay.set(dayName, (thisWeekByDay.get(dayName) || 0) + 1)
            })

            lastWeekFocusSessions.forEach(session => {
                const dayName = days[session.createdAt.getDay()]
                lastWeekByDay.set(dayName, (lastWeekByDay.get(dayName) || 0) + 1)
            })

            // Add completed habits (Habit model only — no ActivityLog double-count)
            thisWeekHabits.forEach(habit => {
                if (habit.lastCompletedAt) {
                    const dayName = days[habit.lastCompletedAt.getDay()]
                    thisWeekByDay.set(dayName, (thisWeekByDay.get(dayName) || 0) + 1)
                }
            })

            lastWeekHabits.forEach(habit => {
                if (habit.lastCompletedAt) {
                    const dayName = days[habit.lastCompletedAt.getDay()]
                    lastWeekByDay.set(dayName, (lastWeekByDay.get(dayName) || 0) + 1)
                }
            })

            // Add completed blocks
            if (thisWeekPlan) {
                thisWeekPlan.days.filter(b => b.isCompleted).forEach(block => {
                    const dayName = days[block.completedAt?.getDay() || block.date.getDay()]
                    thisWeekByDay.set(dayName, (thisWeekByDay.get(dayName) || 0) + 1)
                })
            }

            if (lastWeekPlan) {
                lastWeekPlan.days.filter(b => b.isCompleted).forEach(block => {
                    const dayName = days[block.completedAt?.getDay() || block.date.getDay()]
                    lastWeekByDay.set(dayName, (lastWeekByDay.get(dayName) || 0) + 1)
                })
            }

            const thisWeekTotal = thisWeekTodos.length + thisWeekFocusSessions.length + thisWeekHabits.length + (thisWeekPlan?.days.filter(b => b.isCompleted).length || 0)
            const lastWeekTotal = lastWeekTodos.length + lastWeekFocusSessions.length + lastWeekHabits.length + (lastWeekPlan?.days.filter(b => b.isCompleted).length || 0)
            const improvement = lastWeekTotal > 0 
                ? Math.round(((thisWeekTotal - lastWeekTotal) / lastWeekTotal) * 100) 
                : thisWeekTotal > 0 ? 100 : 0

            weeklyData = {
                daily: days.map(day => ({
                    name: day,
                    thisWeek: thisWeekByDay.get(day) || 0,
                    lastWeek: lastWeekByDay.get(day) || 0,
                    productivity: thisWeekByDay.get(day) || 0
                })),
                totalThisWeek: thisWeekTotal,
                totalLastWeek: lastWeekTotal,
                improvement
            }
        }

        return NextResponse.json({
            success: true,
            chartData,
            ...(includeActivity && { activityHistory }),
            ...(includeWeekly && { weeklyData })
        })

    } catch (error) {
        console.error('Error fetching stats:', error)
        return NextResponse.json({ success: false, error: 'Failed' }, { status: 500 })
    }
}
