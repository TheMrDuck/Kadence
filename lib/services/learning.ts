import { prisma } from '@/lib/prisma'

/**
 * Get learning paths
 */
export async function getLearningPaths(userId: string) {
    try {
        const learningPaths = await prisma.learningPath.findMany({
            where: { userId },
        })
        return learningPaths
    } catch (error) {
        console.error('Error fetching learning paths:', error)
        return []
    }
}

/**
 * Get technical courses with progress records
 */
export async function getTechnicalCourses(userId: string) {
    try {
        const courses = await prisma.technicalCourse.findMany({
            where: { userId },
            include: {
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
