/**
 * Daily Completion Streak Service
 * Implements the "Daily Completion Streak" model for dynamic weekly plans
 */

import { prisma } from '@/lib/prisma'
import { differenceInDays, format, startOfDay, parseISO } from 'date-fns'

const DEFAULT_USER_ID = 'default-user'
const DEFAULT_GRACE_PERIOD = 1 // 1 day grace like Duolingo

export interface StreakResult {
    currentStreak: number
    longestStreak: number
    lastActiveDate: string | null
    streakActiveToday: boolean
}

export interface DailyCompletionResult {
    id: string
    date: string
    tasksCompleted: number
    totalTasks: number
    completionRate: number
    categoriesAttempted: string[]
    firstCompletionTime: string | null
    totalMinutesWorked: number
}

export interface StreakSettingsResult {
    minCompletionRate: number
    minTasks: number
    useTimeThreshold: boolean
    timeThreshold: string | null
    freezesAvailable: number
    freezesUsed: number
}

function getUserDateString(date: Date = new Date()): string {
    return format(startOfDay(date), 'yyyy-MM-dd')
}

function getYesterdayString(): string {
    return getUserDateString(new Date(Date.now() - 24 * 60 * 60 * 1000))
}

function daysBetween(date1: string, date2: string): number {
    return differenceInDays(parseISO(date1), parseISO(date2))
}

async function getStreakSettings(userId: string): Promise<StreakSettingsResult> {
    let settings = await prisma.streakSettings.findUnique({
        where: { userId },
    })

    if (!settings) {
        settings = await prisma.streakSettings.create({
            data: { userId },
        })
    }

    return {
        minCompletionRate: settings.minCompletionRate,
        minTasks: settings.minTasks,
        useTimeThreshold: settings.useTimeThreshold,
        timeThreshold: settings.timeThreshold,
        freezesAvailable: settings.freezesAvailable,
        freezesUsed: settings.freezesUsed,
    }
}

export async function calculateDailyStreak(userId: string = DEFAULT_USER_ID): Promise<StreakResult> {
    const settings = await getStreakSettings(userId)
    const today = getUserDateString()
    const yesterday = getYesterdayString()

    const completions = await prisma.dailyCompletion.findMany({
        where: { userId },
        orderBy: { date: 'desc' },
        take: 400, // ~1 year
    })

    if (completions.length === 0) {
        return {
            currentStreak: 0,
            longestStreak: 0,
            lastActiveDate: null,
            streakActiveToday: false,
        }
    }

    const minRate = settings.minCompletionRate
    const minTasks = settings.minTasks
    const useTimeThreshold = settings.useTimeThreshold
    const timeThreshold = settings.timeThreshold

    let currentStreak = 0
    let longestStreak = 0
    let tempStreak = 0
    let lastDate: string | null = null
    let streakActiveToday = false
    let freezesUsedThisWeek = 0

    const now = new Date()
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

    for (let i = 0; i < completions.length; i++) {
        const day = completions[i]
        const completionRate = day.totalTasks > 0 ? day.tasksCompleted / day.totalTasks : 0
        const meetsThreshold = completionRate >= minRate && day.tasksCompleted >= minTasks

        // Check time threshold if enabled
        let meetsTimeThreshold = true
        if (useTimeThreshold && timeThreshold && day.firstCompletionTime) {
            meetsTimeThreshold = day.firstCompletionTime <= timeThreshold
        }

        const fullyMeetsThreshold = meetsThreshold && meetsTimeThreshold

        // Check for freeze use (simplified: check if this week)
        if (day.date >= format(weekAgo, 'yyyy-MM-dd') && !fullyMeetsThreshold) {
            freezesUsedThisWeek++
        }

        if (!lastDate) {
            // First day in list (most recent)
            if (fullyMeetsThreshold) {
                tempStreak = 1
                // Check if this is today or yesterday
                if (day.date === today || day.date === yesterday) {
                    currentStreak = 1
                    streakActiveToday = day.date === today
                }
            }
        } else {
            const dayDiff = daysBetween(lastDate, day.date)

            if (dayDiff === 1) {
                // Consecutive day
                if (fullyMeetsThreshold) {
                    tempStreak++
                    if (currentStreak > 0) {
                        currentStreak++
                    }
                }
                // Gap day (incomplete) doesn't break streak if yesterday was complete
            } else {
                // Gap > 1 day = streak broken
                longestStreak = Math.max(longestStreak, tempStreak)
                tempStreak = fullyMeetsThreshold ? 1 : 0

                if (currentStreak > 0 && tempStreak === 0) {
                    currentStreak = 0
                }
            }
        }

        lastDate = day.date
    }

    longestStreak = Math.max(longestStreak, tempStreak)

    // If current streak is from yesterday and today is not complete, check grace period
    if (currentStreak > 0 && !streakActiveToday) {
        const lastComplete = completions[0]
        const daysSinceLastComplete = daysBetween(lastComplete.date, today)
        
        if (daysSinceLastComplete <= DEFAULT_GRACE_PERIOD) {
            // Still in grace period, keep streak alive
            streakActiveToday = false
        } else {
            currentStreak = 0
        }
    }

    return {
        currentStreak,
        longestStreak,
        lastActiveDate: lastDate,
        streakActiveToday,
    }
}

export async function recordDailyCompletion(
    userId: string = DEFAULT_USER_ID,
    tasksCompleted: number,
    totalTasks: number,
    categoriesAttempted: string[] = [],
    firstCompletionTime?: string,
    totalMinutesWorked?: number
): Promise<DailyCompletionResult> {
    const today = getUserDateString()

    const completion = await prisma.dailyCompletion.upsert({
        where: { userId_date: { userId, date: today } },
        update: {
            tasksCompleted,
            totalTasks,
            categoriesAttempted,
            firstCompletionTime: firstCompletionTime || null,
            totalMinutesWorked: totalMinutesWorked || 0,
        },
        create: {
            userId,
            date: today,
            tasksCompleted,
            totalTasks,
            categoriesAttempted,
            firstCompletionTime: firstCompletionTime || null,
            totalMinutesWorked: totalMinutesWorked || 0,
        },
    })

    // Update category streaks if any
    for (const category of categoriesAttempted) {
        await updateCategoryStreak(userId, category)
    }

    // Calculate derived completionRate on read
    const completionRate = completion.totalTasks > 0 
        ? completion.tasksCompleted / completion.totalTasks 
        : 0

    return {
        ...completion,
        completionRate
    }
}

export async function updateCategoryStreak(userId: string, category: string): Promise<void> {
    const now = new Date()
    const today = getUserDateString()
    const yesterday = getYesterdayString()

    const categoryStreak = await prisma.categoryStreak.findUnique({
        where: { userId_category: { userId, category } },
    })

    if (!categoryStreak) {
        await prisma.categoryStreak.create({
            data: {
                userId,
                category,
                currentStreak: 1,
                longestStreak: 1,
                lastCompletedAt: now,
            },
        })
        return
    }

    const lastCompleted = categoryStreak.lastCompletedAt
    let newStreak = categoryStreak.currentStreak

    if (lastCompleted) {
        const lastDate = format(startOfDay(lastCompleted), 'yyyy-MM-dd')
        const daysDiff = daysBetween(today, lastDate)

        if (daysDiff <= 1) {
            newStreak = categoryStreak.currentStreak + 1
        } else {
            newStreak = 1
        }
    } else {
        newStreak = 1
    }

    await prisma.categoryStreak.update({
        where: { userId_category: { userId, category } },
        data: {
            currentStreak: newStreak,
            longestStreak: Math.max(newStreak, categoryStreak.longestStreak),
            lastCompletedAt: now,
        },
    })
}

export async function getCategoryStreaks(userId: string = DEFAULT_USER_ID) {
    return prisma.categoryStreak.findMany({
        where: { userId },
        orderBy: { currentStreak: 'desc' },
    })
}

export async function getStreakStatus(userId: string = DEFAULT_USER_ID) {
    const [dailyStreak, categoryStreaks, settings, recentCompletions] = await Promise.all([
        calculateDailyStreak(userId),
        getCategoryStreaks(userId),
        getStreakSettings(userId),
        prisma.dailyCompletion.findMany({
            where: { userId },
            orderBy: { date: 'desc' },
            take: 7,
        }),
    ])

    const today = getUserDateString()
    const todayCompletion = recentCompletions.find(c => c.date === today)

    return {
        dailyStreak,
        categoryStreaks,
        settings,
        todayProgress: todayCompletion ? {
            tasksCompleted: todayCompletion.tasksCompleted,
            totalTasks: todayCompletion.totalTasks,
            completionRate: todayCompletion.totalTasks > 0 
                ? todayCompletion.tasksCompleted / todayCompletion.totalTasks 
                : 0,
        } : null,
        recentCompletions: recentCompletions.map(c => ({
            date: c.date,
            completionRate: c.totalTasks > 0 ? c.tasksCompleted / c.totalTasks : 0,
            tasksCompleted: c.tasksCompleted,
            totalTasks: c.totalTasks,
        })),
    }
}

export async function checkAndResetStaleStreaks(userId: string = DEFAULT_USER_ID): Promise<{
    dailyStreakReset: boolean
    categoryStreaksReset: number
}> {
    const today = getUserDateString()
    const settings = await getStreakSettings(userId)

    // Get all category streaks
    const categoryStreaks = await prisma.categoryStreak.findMany({
        where: { userId },
    })

    let categoryResetCount = 0

    for (const streak of categoryStreaks) {
        if (!streak.lastCompletedAt) continue

        const lastDate = format(startOfDay(streak.lastCompletedAt), 'yyyy-MM-dd')
        const daysSince = daysBetween(today, lastDate)
        const gracePeriod = settings.freezesUsed < settings.freezesAvailable ? DEFAULT_GRACE_PERIOD + 1 : DEFAULT_GRACE_PERIOD

        if (daysSince > gracePeriod) {
            await prisma.categoryStreak.update({
                where: { id: streak.id },
                data: { currentStreak: 0 },
            })
            categoryResetCount++
        }
    }

    // Check daily streak
    const dailyStreak = await calculateDailyStreak(userId)
    const dailyStreakReset = dailyStreak.currentStreak === 0 && dailyStreak.lastActiveDate !== null

    return {
        dailyStreakReset,
        categoryStreaksReset: categoryResetCount,
    }
}

export async function updateStreakSettings(
    userId: string = DEFAULT_USER_ID,
    settings: Partial<{
        minCompletionRate: number
        minTasks: number
        useTimeThreshold: boolean
        timeThreshold: string | null
    }>
): Promise<StreakSettingsResult> {
    const updated = await prisma.streakSettings.upsert({
        where: { userId },
        update: settings,
        create: { userId, ...settings },
    })

    return {
        minCompletionRate: updated.minCompletionRate,
        minTasks: updated.minTasks,
        useTimeThreshold: updated.useTimeThreshold,
        timeThreshold: updated.timeThreshold,
        freezesAvailable: updated.freezesAvailable,
        freezesUsed: updated.freezesUsed,
    }
}
