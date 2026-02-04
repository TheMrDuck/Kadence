'use server'

import { prisma } from '@/lib/prisma'
import { checkAndResetStreak, calculateStreak, isCompletedToday } from '@/lib/streak-calculator'
import { revalidatePath } from 'next/cache'

// Generic Habit Management

export async function createHabit(title: string, category: string = 'General', userId: string = 'default-user') {
    try {
        await prisma.habit.create({
            data: {
                userId,
                title,
                category,
            }
        })
        revalidatePath('/')
        return { success: true }
    } catch (error) {
        console.error('Error creating habit:', error)
        return { success: false, error }
    }
}

export async function deleteHabit(id: string, userId: string = 'default-user') {
    try {
        await prisma.habit.delete({
            where: { id, userId }
        })
        revalidatePath('/')
        return { success: true }
    } catch (error) {
        console.error('Error deleting habit:', error)
        return { success: false, error }
    }
}

export async function toggleHabit(id: string, completed: boolean, userId: string = 'default-user') {
    try {
        const habit = await prisma.habit.findUnique({
            where: { id, userId }
        })

        if (!habit) return { success: false, error: 'Habit not found' }

        interface HabitUpdate {
            completed: boolean
            currentStreak?: number
            longestStreak?: number
            lastCompletedAt?: Date | null
        }

        let dataUpdate: HabitUpdate = { completed }

        // Handle streak updates if completing
        if (completed && !habit.completed) {
            const streakData = calculateStreak(
                habit.lastCompletedAt,
                habit.currentStreak,
                habit.longestStreak
            )
            dataUpdate = {
                ...streakData,
                completed: true
            }

            // Log activity
            await prisma.activityLog.create({
                data: {
                    userId,
                    action: 'completed_habit',
                    entityId: id,
                    metadata: { title: habit.title }
                }
            })
        } else if (!completed && habit.completed) {
            // Reverting completion (optional: could decrease streak, but for simplicity just untick)
            dataUpdate = {
                completed: false
                // Note: We don't revert the streak because logic gets complex. 
                // Simple reset: leave streak as is, or strictly rollback if we tracked history.
                // For now: just untick.
            }
        }

        await prisma.habit.update({
            where: { id },
            data: dataUpdate
        })

        revalidatePath('/')
        return { success: true }
    } catch (error) {
        console.error('Error toggling habit:', error)
        return { success: false, error }
    }
}

/**
 * Maintenance function to check and reset streaks for all activities.
 * This effectively separates the "write" side-effect from the "read" operations.
 */
export async function maintainStreaks(userId: string = 'default-user') {
    let hasUpdates = false

    try {
        // 1. Learning Paths
        const learningStreaks = await prisma.learningStreak.findMany({
            where: { userId }
        })

        for (const streak of learningStreaks) {
            const resetData = checkAndResetStreak(
                streak.lastCompletedAt,
                streak.currentStreak,
                streak.longestStreak
            )

            if (resetData) {
                await prisma.learningStreak.update({
                    where: { id: streak.id },
                    data: { currentStreak: 0 }
                })
                hasUpdates = true
            }
        }

        // 2. Technical Courses
        const courseStreaks = await prisma.technicalCourseStreak.findMany({
            where: { userId }
        })

        for (const streak of courseStreaks) {
            const resetData = checkAndResetStreak(
                streak.lastCompletedAt,
                streak.currentStreak,
                streak.longestStreak
            )

            if (resetData) {
                await prisma.technicalCourseStreak.update({
                    where: { id: streak.id },
                    data: { currentStreak: 0 }
                })
                hasUpdates = true
            }
        }

        // 3. Translation Task
        const translationTask = await prisma.translationTask.findFirst({
            where: { userId }
        })

        if (translationTask) {
            const resetData = checkAndResetStreak(
                translationTask.lastCompletedAt,
                translationTask.currentStreak,
                translationTask.longestStreak
            )

            if (resetData) {
                await prisma.translationTask.update({
                    where: { id: translationTask.id },
                    data: { currentStreak: 0 }
                })
                hasUpdates = true
            }
        }


        // 4. Habits
        const habits = await prisma.habit.findMany({
            where: { userId }
        })

        for (const habit of habits) {
            // Reset completion status daily
            const completedToday = isCompletedToday(habit.lastCompletedAt)

            let dataUpdate: {
                completed?: boolean
                currentStreak?: number
                longestStreak?: number
                lastCompletedAt?: Date | null
            } = {}
            let needsUpdate = false

            if (habit.completed && !completedToday) {
                dataUpdate.completed = false
                needsUpdate = true
            }

            const resetData = checkAndResetStreak(
                habit.lastCompletedAt,
                habit.currentStreak,
                habit.longestStreak
            )

            if (resetData) {
                dataUpdate = { ...dataUpdate, ...resetData }
                needsUpdate = true
            }

            if (needsUpdate) {
                await prisma.habit.update({
                    where: { id: habit.id },
                    data: dataUpdate
                })
                hasUpdates = true
            }
        }

        if (hasUpdates) {
            revalidatePath('/')
        }

        return { success: true, updates: hasUpdates }
    } catch (error) {
        console.error('Error maintaining streaks:', error)
        return { success: false, error }
    }
}
