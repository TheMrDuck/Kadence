import { prisma } from '@/lib/prisma'

/**
 * Get all habits for a user
 */
export async function getHabits(userId: string = 'default-user') {
    try {
        const habits = await prisma.habit.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' }
        })
        return habits
    } catch (error) {
        console.error('Error fetching habits:', error)
        return []
    }
}
