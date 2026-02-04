import { prisma } from '@/lib/prisma'
import { format, startOfDay, differenceInDays, startOfWeek, addDays } from 'date-fns'
import { fetchPrayerTimes, shouldRefreshPrayerTimes } from '@/lib/prayer-api'
import { calculateGlobalStreak, isCompletedToday } from '@/lib/streak-calculator'
import { Exam, LearningStreak, TechnicalCourseStreak } from '@/types'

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

export async function getPrayerTimes(userId: string = 'default-user') {
    try {
        const today = startOfDay(new Date())

        // Check if we have cached prayer times for today
        let prayerTime = await prisma.prayerTime.findUnique({
            where: {
                userId_date: {
                    userId,
                    date: today,
                },
            },
        })

        // If no cached data or needs refresh, fetch from API
        if (!prayerTime || shouldRefreshPrayerTimes(prayerTime.updatedAt)) {
            const times = await fetchPrayerTimes()

            prayerTime = await prisma.prayerTime.upsert({
                where: {
                    userId_date: {
                        userId,
                        date: today,
                    },
                },
                update: {
                    fajr: times.fajr,
                    dhuhr: times.dhuhr,
                    asr: times.asr,
                    maghrib: times.maghrib,
                    isha: times.isha,
                    updatedAt: new Date(),
                },
                create: {
                    userId,
                    date: today,
                    fajr: times.fajr,
                    dhuhr: times.dhuhr,
                    asr: times.asr,
                    maghrib: times.maghrib,
                    isha: times.isha,
                },
            })
        }

        return {
            fajr: prayerTime.fajr,
            dhuhr: prayerTime.dhuhr,
            asr: prayerTime.asr,
            maghrib: prayerTime.maghrib,
            isha: prayerTime.isha,
            lastUpdated: prayerTime.updatedAt,
        }
    } catch (error) {
        console.error('Error fetching prayer times:', error)
        return null
    }
}

export async function getExams(userId: string = 'default-user') {
    try {
        const now = startOfDay(new Date())

        // Fetch all exams
        const exams = await prisma.exam.findMany({
            where: {
                userId,
            },
            orderBy: {
                examDate: 'asc',
            },
        })

        // Calculate countdown for each exam
        const examsWithCountdown = exams.map((exam: Exam) => {
            const daysUntil = differenceInDays(new Date(exam.examDate), now)
            return {
                ...exam,
                daysUntil: daysUntil >= 0 ? daysUntil : 0,
            }
        })

        // Determine if section should be hidden
        let hideSection = false
        if (exams.length > 0) {
            const allExamsPast = exams.every((exam: Exam) => {
                return new Date(exam.examDate) < now
            })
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
export { getExams as getExamsWithCountdown }

export async function getLearningPaths(userId: string = 'default-user') {
    try {
        // Fetch all learning paths with their streaks
        const learningPaths = await prisma.learningPath.findMany({
            where: {
                userId,
            },
            include: {
                streaks: true,
            },
        })

        return learningPaths
    } catch (error) {
        console.error('Error fetching learning paths:', error)
        return []
    }
}
export { getLearningPaths as getLearningPathsWithStreaks }

export async function getTechnicalCourses(userId: string = 'default-user') {
    try {
        // Fetch all technical courses with their streaks
        const courses = await prisma.technicalCourse.findMany({
            where: {
                userId,
            },
            include: {
                streaks: true,
                progressRecords: {
                    orderBy: {
                        completedAt: 'desc',
                    },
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
export { getTechnicalCourses as getTechnicalCoursesWithStreaks }

export async function getTranslationTask(userId: string = 'default-user') {
    try {
        // Fetch the translation task
        let translationTask = await prisma.translationTask.findFirst({
            where: {
                userId,
            },
        })

        if (!translationTask) {
            return null
        }

        return translationTask
    } catch (error) {
        console.error('Error fetching translation task:', error)
        return null
    }
}

export async function getGlobalStreak(userId: string = 'default-user') {
    try {
        // Fetch all activity streaks
        const [learningStreaks, courseStreaks, translationTask] = await Promise.all([
            prisma.learningStreak.findMany({
                where: { userId },
            }),
            prisma.technicalCourseStreak.findMany({
                where: { userId },
            }),
            prisma.translationTask.findFirst({
                where: { userId },
            }),
        ])

        // Collect all current streaks (after potential resets)
        const allStreaks: number[] = [
            ...learningStreaks.map((s: LearningStreak) => s.currentStreak),
            ...courseStreaks.map((s: TechnicalCourseStreak) => s.currentStreak),
        ]

        if (translationTask) {
            allStreaks.push(translationTask.currentStreak)
        }

        // Calculate global streak (minimum of all streaks)
        const currentGlobalStreak = calculateGlobalStreak(allStreaks)

        // Count activities completed TODAY (not just activities with streak > 0)
        const totalActivities = allStreaks.length
        let activitiesCompleted = 0

        // Check learning paths completed today
        activitiesCompleted += learningStreaks.filter((s: LearningStreak) => isCompletedToday(s.lastCompletedAt ?? null)).length

        // Check technical courses completed today
        activitiesCompleted += courseStreaks.filter((s: TechnicalCourseStreak) => isCompletedToday(s.lastCompletedAt ?? null)).length

        // Check translation task completed today
        if (translationTask && isCompletedToday(translationTask.lastCompletedAt)) {
            activitiesCompleted += 1
        }

        // Generate weekly summary
        const weekStart = startOfWeek(new Date(), { weekStartsOn: 6 }) // Saturday
        const weeklySummary = Array.from({ length: 7 }, (_, i) => {
            const day = addDays(weekStart, i)
            return {
                day: format(day, 'EEEE'),
                completed: false, // This would need historical data to determine
            }
        })

        // Update or create global streak record
        const globalStreak = await prisma.globalStreak.upsert({
            where: {
                userId,
            },
            update: {
                currentStreak: currentGlobalStreak,
                longestStreak: Math.max(currentGlobalStreak, 0),
                lastUpdatedAt: new Date(),
            },
            create: {
                userId,
                currentStreak: currentGlobalStreak,
                longestStreak: currentGlobalStreak,
            },
        })

        // Calculate Virtual XP & Level
        // Logic: 100 XP per streak day + 50 XP per activity completed today
        const xp = (globalStreak.currentStreak * 100) + (activitiesCompleted * 50)
        const level = Math.floor(xp / 500) + 1
        const nextLevelXp = level * 500

        return {
            currentStreak: globalStreak.currentStreak,
            longestStreak: globalStreak.longestStreak,
            activitiesCompleted,
            totalActivities,
            weeklySummary,
            xp,
            level,
            nextLevelXp
        }
    } catch (error) {
        console.error('Error fetching global streak:', error)
        return null
    }
}

export async function getTodos(userId: string = 'default-user', filter: string = 'active') {
    try {
        const where: any = { userId }

        if (filter === 'active') {
            where.isCompleted = false
        } else if (filter === 'completed') {
            where.isCompleted = true
        }

        const todos = await prisma.todoItem.findMany({
            where,
            orderBy: [
                { isCompleted: 'asc' },
                { createdAt: 'desc' },
            ],
        })

        return todos
    } catch (error) {
        console.error('Error fetching todos:', error)
        return []
    }
}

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

export async function getActivityHistory(userId: string = 'default-user') {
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
            if (count >= 1) level = 1
            if (count >= 3) level = 2
            if (count >= 5) level = 3
            if (count >= 8) level = 4

            return {
                date,
                count,
                level
            }
        })

        return data
    } catch (error) {
        console.error('Error fetching activity history:', error)
        return []
    }
}
