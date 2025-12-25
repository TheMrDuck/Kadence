import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { calculateGlobalStreak } from '@/lib/streak-calculator'
import { startOfWeek, addDays, format } from 'date-fns'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const userId = searchParams.get('userId') || 'default-user'

        // Fetch all activity streaks
        const [learningStreaks, courseStreaks, translationTask] = await Promise.all([
            prisma.learningStreak.findMany({
                where: { userId },
            }),
            prisma.technicalCourseStreak.findMany({
                where: { userId },
            }),
            prisma.translationTask.findFirst({
                where: { userId },
            }),
        ])

        // Collect all current streaks
        const allStreaks: number[] = [
            ...learningStreaks.map((s) => s.currentStreak),
            ...courseStreaks.map((s) => s.currentStreak),
        ]

        if (translationTask) {
            allStreaks.push(translationTask.currentStreak)
        }

        // Calculate global streak (minimum of all streaks)
        const currentGlobalStreak = calculateGlobalStreak(allStreaks)

        // Count activities completed today
        const totalActivities = allStreaks.length
        const activitiesCompleted = allStreaks.filter((streak) => streak > 0).length

        // Generate weekly summary
        const weekStart = startOfWeek(new Date(), { weekStartsOn: 6 }) // Saturday
        const weeklySummary = Array.from({ length: 7 }, (_, i) => {
            const day = addDays(weekStart, i)
            return {
                day: format(day, 'EEEE'),
                completed: false, // This would need historical data to determine
            }
        })

        // Update or create global streak record
        const globalStreak = await prisma.globalStreak.upsert({
            where: {
                userId,
            },
            update: {
                currentStreak: currentGlobalStreak,
                longestStreak: Math.max(currentGlobalStreak, 0),
                lastUpdatedAt: new Date(),
            },
            create: {
                userId,
                currentStreak: currentGlobalStreak,
                longestStreak: currentGlobalStreak,
            },
        })

        return NextResponse.json({
            success: true,
            data: {
                currentStreak: globalStreak.currentStreak,
                longestStreak: globalStreak.longestStreak,
                activitiesCompleted,
                totalActivities,
                weeklySummary,
            },
        })
    } catch (error) {
        console.error('Error fetching global streak:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to fetch global streak',
            },
            { status: 500 }
        )
    }
}
