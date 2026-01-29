import { prisma } from '@/lib/prisma'
import { format } from 'date-fns'

const UNIVERSITY_DAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday']

export async function getSchedule(userId: string = 'default-user') {
    try {
        // Get current day of week
        const now = new Date()
        const dayOfWeek = format(now, 'EEEE') // "Saturday", "Sunday", etc.

        // Only return schedule for university days
        if (!UNIVERSITY_DAYS.includes(dayOfWeek)) {
            return {
                items: [],
                dayOfWeek,
                message: 'No classes today',
            }
        }

        // Fetch schedule items for today
        const scheduleItems = await prisma.scheduleItem.findMany({
            where: {
                userId,
                dayOfWeek,
            },
            orderBy: {
                startTime: 'asc',
            },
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
