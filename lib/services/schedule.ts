import { prisma } from '@/lib/prisma'
import { format } from 'date-fns'

const DEFAULT_ACTIVE_DAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday']

/**
 * Get schedule for a specific day (defaults to today)
 */
export async function getSchedule(userId: string) {
    try {
        const now = new Date()
        const dayOfWeek = format(now, 'EEEE')

        const settings = await prisma.userSettings.findUnique({
            where: { userId },
            select: { activeDays: true },
        })

        const activeDays = settings?.activeDays || DEFAULT_ACTIVE_DAYS

        if (!activeDays.includes(dayOfWeek)) {
            return {
                items: [],
                dayOfWeek,
                message: 'No classes today',
            }
        }

        const scheduleItems = await prisma.scheduleItem.findMany({
            where: { userId, dayOfWeek },
            orderBy: { startTime: 'asc' },
        })

        return {
            items: scheduleItems,
            dayOfWeek,
        }
    } catch (error) {
        console.error('Error fetching schedule:', error)
        return null
    }
}

/**
 * Get all schedule items for all days
 */
export async function getAllScheduleItems(userId: string) {
    try {
        const items = await prisma.scheduleItem.findMany({
            where: { userId },
            orderBy: { startTime: 'asc' }
        })
        return items
    } catch (error) {
        console.error('Error fetching all schedule items:', error)
        return []
    }
}
