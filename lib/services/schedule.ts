import { prisma } from '@/lib/prisma'
import { format } from 'date-fns'

const DEFAULT_UNIVERSITY_DAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday']

/**
 * Get schedule for a specific day (defaults to today)
 */
export async function getSchedule(userId: string) {
    try {
        const now = new Date()
        const dayOfWeek = format(now, 'EEEE')

        const settings = await prisma.userSettings.findUnique({
            where: { userId },
            select: { universityDays: true },
        })

        const universityDays = settings?.universityDays || DEFAULT_UNIVERSITY_DAYS

        if (!universityDays.includes(dayOfWeek)) {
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
