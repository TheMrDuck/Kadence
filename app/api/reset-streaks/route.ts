import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { differenceInDays, startOfDay } from 'date-fns'

export const dynamic = 'force-dynamic'

/**
 * POST /api/reset-streaks
 * Manually reset all stale streaks across goals and technical courses
 */
export async function POST(request: NextRequest) {
    try {
        // Reset Goal streaks
        const goals = await prisma.goal.findMany({
            where: { status: 'ACTIVE' },
            select: { id: true, lastWorkedAt: true, currentStreak: true }
        })

        const now = startOfDay(new Date())
        let goalsReset = 0

        for (const goal of goals) {
            if (!goal.lastWorkedAt || goal.currentStreak === 0) continue
            
            const lastWorked = startOfDay(new Date(goal.lastWorkedAt))
            const daysSince = differenceInDays(now, lastWorked)
            
            // If more than 1 day has passed, reset streak
            if (daysSince > 1) {
                await prisma.goal.update({
                    where: { id: goal.id },
                    data: { currentStreak: 0 }
                })
                goalsReset++
            }
        }

        // Reset TechnicalCourse streaks
        const courses = await prisma.technicalCourse.findMany({
            include: { streaks: true }
        })

        let coursesReset = 0
        for (const course of courses) {
            const streak = course.streaks[0]
            if (!streak || streak.currentStreak === 0) continue
            
            const lastCompleted = streak.lastCompletedAt ? startOfDay(new Date(streak.lastCompletedAt)) : null
            if (!lastCompleted) continue
            
            const daysSince = differenceInDays(now, lastCompleted)
            
            if (daysSince > 1) {
                await prisma.technicalCourseStreak.update({
                    where: { id: streak.id },
                    data: { currentStreak: 0 }
                })
                coursesReset++
            }
        }

        // Reset LearningPath streaks
        const paths = await prisma.learningPath.findMany({
            include: { streaks: true }
        })

        let pathsReset = 0
        for (const path of paths) {
            const streak = path.streaks[0]
            if (!streak || streak.currentStreak === 0) continue
            
            const lastCompleted = streak.lastCompletedAt ? startOfDay(new Date(streak.lastCompletedAt)) : null
            if (!lastCompleted) continue
            
            const daysSince = differenceInDays(now, lastCompleted)
            
            if (daysSince > 1) {
                await prisma.learningStreak.update({
                    where: { id: streak.id },
                    data: { currentStreak: 0 }
                })
                pathsReset++
            }
        }

        return NextResponse.json({
            success: true,
            message: `Reset ${goalsReset} goal streaks, ${coursesReset} course streaks, ${pathsReset} learning path streaks`,
            details: { goalsReset, coursesReset, pathsReset }
        })
    } catch (error) {
        console.error('Error resetting streaks:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to reset streaks' },
            { status: 500 }
        )
    }
}