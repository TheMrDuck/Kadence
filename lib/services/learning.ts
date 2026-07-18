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
 * Get skill tracks with progress records
 */
export async function getSkillTracks(userId: string) {
    try {
        const tracks = await prisma.skillTrack.findMany({
            where: { userId },
            include: {
                progressRecords: {
                    orderBy: { completedAt: 'desc' },
                    take: 10,
                },
            },
        })
        return tracks
    } catch (error) {
        console.error('Error fetching skill tracks:', error)
        return []
    }
}
