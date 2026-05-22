/**
 * Daily Completion Streak Service
 * Implements the "Daily Completion Streak" model for dynamic weekly plans
 */

import { prisma } from '@/lib/prisma'
import { differenceInDays, format, startOfDay, parseISO } from 'date-fns'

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

export async function calculateDailyStreak(userId: string): Promise<StreakResult> {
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

    // Filter completions to only include days where tasks were scheduled (totalTasks > 0)
    // Days with 0 tasks are "rest days" and act as a bridge (weekend freeze)
    const activeCompletions = completions.filter(day => day.totalTasks > 0)

    if (activeCompletions.length === 0) {
        return {
            currentStreak: 0,
            longestStreak: 0,
            lastActiveDate: null,
            streakActiveToday: false,
        }
    }

    let currentStreak = 0
    let longestStreak = 0
    let tempStreak = 0
    let lastDate: string | null = null
    let streakActiveToday = false

    for (let i = 0; i < activeCompletions.length; i++) {
        const day = activeCompletions[i]
        const completionRate = day.totalTasks > 0 ? day.tasksCompleted / day.totalTasks : 0
        const meetsThreshold = completionRate >= minRate && day.tasksCompleted >= minTasks

        // Check time threshold if enabled
        let meetsTimeThreshold = true
        if (useTimeThreshold && timeThreshold && day.firstCompletionTime) {
            meetsTimeThreshold = day.firstCompletionTime <= timeThreshold
        }

        const fullyMeetsThreshold = meetsThreshold && meetsTimeThreshold

        if (!lastDate) {
            // First active day in list (most recent active day)
            if (fullyMeetsThreshold) {
                tempStreak = 1
                // Check if this is today or yesterday
                if (day.date === today || day.date === yesterday) {
                    currentStreak = 1
                    streakActiveToday = true
                } else {
                    // Check if all days between day.date and today are rest days
                    const daysBetweenActiveAndToday = completions.filter(c => c.date > day.date && c.date <= today)
                    const anyIncompleteActiveDays = daysBetweenActiveAndToday.some(c => c.totalTasks > 0)
                    
                    if (!anyIncompleteActiveDays) {
                        currentStreak = 1
                        streakActiveToday = true
                    }
                }
            }
        } else {
            // Consecutive active days are treated as adjacent elements in the filtered array
            if (fullyMeetsThreshold) {
                tempStreak++
                if (currentStreak > 0) {
                    currentStreak++
                }
            } else {
                // Active day is incomplete -> streak broken
                longestStreak = Math.max(longestStreak, tempStreak)
                tempStreak = 0
                currentStreak = 0
            }
        }

        lastDate = day.date
    }

    longestStreak = Math.max(longestStreak, tempStreak)

    // Verify if streak is still active today
    if (currentStreak > 0) {
        const todayCompletion = completions.find(c => c.date === today)
        const yesterdayCompletion = completions.find(c => c.date === yesterday)

        const todayIsActiveIncomplete = todayCompletion && todayCompletion.totalTasks > 0 && 
            !( (todayCompletion.tasksCompleted / todayCompletion.totalTasks >= minRate) && todayCompletion.tasksCompleted >= minTasks )
        
        const yesterdayIsActiveIncomplete = yesterdayCompletion && yesterdayCompletion.totalTasks > 0 &&
            !( (yesterdayCompletion.tasksCompleted / yesterdayCompletion.totalTasks >= minRate) && yesterdayCompletion.tasksCompleted >= minTasks )

        if (yesterdayIsActiveIncomplete) {
            currentStreak = 0
            streakActiveToday = false
        } else if (todayIsActiveIncomplete) {
            streakActiveToday = false
        } else {
            streakActiveToday = true
        }
    }

    return {
        currentStreak,
        longestStreak,
        lastActiveDate: activeCompletions[0]?.date || null,
        streakActiveToday,
    }
}

export async function recalculateGoalStreak(goalId: string): Promise<{ currentStreak: number; longestStreak: number }> {
    const today = getUserDateString()

    const goal = await prisma.goal.findUnique({
        where: { id: goalId },
        include: { dailyBlocks: true }
    })

    if (!goal) {
        return { currentStreak: 0, longestStreak: 0 }
    }

    const blocks = goal.dailyBlocks

    if (blocks.length === 0) {
        await prisma.goal.update({
            where: { id: goalId },
            data: { currentStreak: 0, longestStreak: 0 }
        })
        return { currentStreak: 0, longestStreak: 0 }
    }

    // Group blocks by date (YYYY-MM-DD)
    const blocksByDate: Record<string, typeof blocks> = {}
    for (const block of blocks) {
        const dateStr = format(block.date, 'yyyy-MM-dd')
        if (!blocksByDate[dateStr]) {
            blocksByDate[dateStr] = []
        }
        blocksByDate[dateStr].push(block)
    }

    // Sort dates ascending
    const sortedDates = Object.keys(blocksByDate).sort()

    let currentStreak = 0
    let longestStreak = goal.longestStreak || 0
    let lastWorkedAt: Date | null = goal.lastWorkedAt

    for (const dateStr of sortedDates) {
        const dayBlocks = blocksByDate[dateStr]
        const allCompleted = dayBlocks.every(b => b.isCompleted)

        if (allCompleted) {
            currentStreak++
            longestStreak = Math.max(longestStreak, currentStreak)
            const maxCompletedAt = dayBlocks.reduce((latest, b) => {
                if (!b.completedAt) return latest
                if (!latest) return b.completedAt
                return b.completedAt.getTime() > latest.getTime() ? b.completedAt : latest
            }, null as Date | null)
            if (maxCompletedAt) {
                lastWorkedAt = maxCompletedAt
            }
        } else {
            if (dateStr < today) {
                // Strictly in the past -> Missed! Streak breaks.
                currentStreak = 0
            }
        }
    }

    await prisma.goal.update({
        where: { id: goalId },
        data: {
            currentStreak,
            longestStreak,
            lastWorkedAt,
        }
    })

    return { currentStreak, longestStreak }
}


export async function recordDailyCompletion(
    userId: string,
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

export async function calculateCheckInStreak(userId: string): Promise<{ currentStreak: number }> {
    const today = getUserDateString()
    const yesterday = getYesterdayString()

    const logs = await prisma.activityLog.findMany({
        where: {
            userId,
            action: 'DAILY_CHECKIN'
        },
        orderBy: { createdAt: 'desc' },
        take: 100 // Last 100 check-ins
    })

    const dates = logs
        .map(log => {
            const meta = log.metadata as any
            return meta?.date || null
        })
        .filter((d): d is string => d !== null)

    const uniqueSortedDates = [...new Set(dates)].sort((a, b) => b.localeCompare(a)) // Sort desc

    if (uniqueSortedDates.length === 0) {
        return { currentStreak: 0 }
    }

    let currentStreak = 0
    if (uniqueSortedDates[0] === today || uniqueSortedDates[0] === yesterday) {
        currentStreak = 1
        for (let i = 1; i < uniqueSortedDates.length; i++) {
            const d1 = parseISO(uniqueSortedDates[i - 1])
            const d2 = parseISO(uniqueSortedDates[i])
            const diff = differenceInDays(d1, d2)
            if (diff === 1) {
                currentStreak++
            } else {
                break
            }
        }
    }

    return { currentStreak }
}

export async function getCategoryStreaks(userId: string) {
    return prisma.categoryStreak.findMany({
        where: { userId },
        orderBy: { currentStreak: 'desc' },
    })
}

export async function getStreakStatus(userId: string): Promise<any> {
    const [dailyStreak, categoryStreaks, settings, recentCompletions, checkInStreak] = await Promise.all([
        calculateDailyStreak(userId),
        getCategoryStreaks(userId),
        getStreakSettings(userId),
        prisma.dailyCompletion.findMany({
            where: { userId },
            orderBy: { date: 'desc' },
            take: 7,
        }),
        calculateCheckInStreak(userId),
    ])

    const today = getUserDateString()
    const todayCompletion = recentCompletions.find(c => c.date === today)

    return {
        dailyStreak,
        checkInStreak: checkInStreak.currentStreak,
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

export async function checkAndResetStaleStreaks(userId: string): Promise<{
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
    userId: string,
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
