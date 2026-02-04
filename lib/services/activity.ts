import { prisma } from '@/lib/prisma'
import { format } from 'date-fns'
import { ACTIVITY_LEVELS } from '@/lib/constants'

interface ActivityData {
    date: string
    count: number
    level: 0 | 1 | 2 | 3 | 4
}

/**
 * Get activity history for contribution graph
 */
export async function getActivityHistory(userId: string = 'default-user'): Promise<ActivityData[]> {
    try {
        const allLogs = await prisma.activityLog.findMany({
            where: { userId },
            select: { createdAt: true }
        })

        const activityMap = new Map<string, number>()

        allLogs.forEach((log: { createdAt: Date }) => {
            const dateStr = format(log.createdAt, 'yyyy-MM-dd')
            activityMap.set(dateStr, (activityMap.get(dateStr) || 0) + 1)
        })

        const data = Array.from(activityMap.entries()).map(([date, count]) => {
            let level: 0 | 1 | 2 | 3 | 4 = 0
            if (count >= ACTIVITY_LEVELS.LOW) level = 1
            if (count >= ACTIVITY_LEVELS.MEDIUM) level = 2
            if (count >= ACTIVITY_LEVELS.HIGH) level = 3
            if (count >= ACTIVITY_LEVELS.MAX) level = 4

            return { date, count, level }
        })

        return data
    } catch (error) {
        console.error('Error fetching activity history:', error)
        return []
    }
}

/**
 * Log an activity event
 */
export async function logActivity(
    userId: string,
    action: string,
    entityId?: string,
    metadata?: Record<string, unknown>
) {
    try {
        await prisma.activityLog.create({
            data: {
                userId,
                action,
                entityId,
                metadata: metadata as any
            }
        })
    } catch (error) {
        console.error('Error logging activity:', error)
    }
}
