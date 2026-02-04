import { prisma } from '@/lib/prisma'
import { format } from 'date-fns'
import { UNIVERSITY_DAYS } from '@/lib/constants'

/**
 * Get schedule for a specific day (defaults to today)
 */
export async function getSchedule(userId: string = 'default-user') {
    try {
        const now = new Date()
        const dayOfWeek = format(now, 'EEEE')

        // Type assertion to check inclusion in readonly array
        if (!(UNIVERSITY_DAYS as readonly string[]).includes(dayOfWeek)) {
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
export async function getAllScheduleItems(userId: string = 'default-user') {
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
