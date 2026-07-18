import { prisma } from '@/lib/prisma'
import { differenceInDays, startOfDay } from 'date-fns'
import { Deadline } from '@/types'

/**
 * Get deadlines with countdown days
 */
export async function getDeadlinesWithCountdown(userId: string) {
    try {
        const now = startOfDay(new Date())

        const deadlines = await prisma.deadline.findMany({
            where: { userId },
            orderBy: { dueDate: 'asc' },
        })

        const deadlineWithCountdown = deadlines.map((deadline: Deadline) => {
            const daysUntil = differenceInDays(new Date(deadline.dueDate), now)
            return {
                ...deadline,
                daysUntil: daysUntil >= 0 ? daysUntil : 0,
            }
        })

        // Hide section if all deadlines are past
        let hideSection = false
        if (deadlines.length > 0) {
            const allDeadlinesPast = deadlines.every((deadline: Deadline) => new Date(deadline.dueDate) < now)
            hideSection = allDeadlinesPast
        }

        return {
            deadlines: deadlineWithCountdown,
            hideSection,
        }
    } catch (error) {
        console.error('Error fetching deadlines:', error)
        return null
    }
}
