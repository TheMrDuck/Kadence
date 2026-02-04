import { prisma } from '@/lib/prisma'

/**
 * Get learning paths with their streaks
 */
export async function getLearningPathsWithStreaks(userId: string = 'default-user') {
    try {
        const learningPaths = await prisma.learningPath.findMany({
            where: { userId },
            include: { streaks: true },
        })
        return learningPaths
    } catch (error) {
        console.error('Error fetching learning paths:', error)
        return []
    }
}

/**
 * Get technical courses with their streaks
 */
export async function getTechnicalCoursesWithStreaks(userId: string = 'default-user') {
    try {
        const courses = await prisma.technicalCourse.findMany({
            where: { userId },
            include: {
                streaks: true,
                progressRecords: {
                    orderBy: { completedAt: 'desc' },
                    take: 10,
                },
            },
        })
        return courses
    } catch (error) {
        console.error('Error fetching technical courses:', error)
        return []
    }
}
