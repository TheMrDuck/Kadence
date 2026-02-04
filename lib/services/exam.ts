import { prisma } from '@/lib/prisma'
import { differenceInDays, startOfDay } from 'date-fns'
import { Exam } from '@/types'

/**
 * Get exams with countdown days
 */
export async function getExamsWithCountdown(userId: string = 'default-user') {
    try {
        const now = startOfDay(new Date())

        const exams = await prisma.exam.findMany({
            where: { userId },
            orderBy: { examDate: 'asc' },
        })

        const examsWithCountdown = exams.map((exam: Exam) => {
            const daysUntil = differenceInDays(new Date(exam.examDate), now)
            return {
                ...exam,
                daysUntil: daysUntil >= 0 ? daysUntil : 0,
            }
        })

        // Hide section if all exams are past
        let hideSection = false
        if (exams.length > 0) {
            const allExamsPast = exams.every((exam: Exam) => new Date(exam.examDate) < now)
            hideSection = allExamsPast
        }

        return {
            exams: examsWithCountdown,
            hideSection,
        }
    } catch (error) {
        console.error('Error fetching exams:', error)
        return null
    }
}
