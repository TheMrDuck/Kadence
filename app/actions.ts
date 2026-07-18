'use server'

import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

// Generic Habit Management

export async function createHabit(title: string, category: string = 'General', userId: string) {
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

export async function deleteHabit(id: string, userId: string) {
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

export async function toggleHabit(id: string, completed: boolean, userId: string) {
    try {
        const habit = await prisma.habit.findUnique({
            where: { id, userId }
        })

        if (!habit) return { success: false, error: 'Habit not found' }

        const isCompleting = completed ?? !habit.completed

        const dataUpdate = {
            completed: isCompleting,
            lastCompletedAt: isCompleting ? new Date() : habit.lastCompletedAt,
        }

        // Log activity if completing
        if (isCompleting && !habit.completed) {
            await prisma.activityLog.create({
                data: {
                    userId,
                    action: 'completed_habit',
                    entityId: id,
                    metadata: { title: habit.title }
                }
            })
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
 * Maintenance function to reset daily habit completion status.
 */
export async function maintainStreaks(userId: string) {
    try {
        // Reset completion status daily for habits
        const habits = await prisma.habit.findMany({
            where: { userId }
        })

        const today = new Date()
        today.setHours(0, 0, 0, 0)

        for (const habit of habits) {
            if (habit.completed && habit.lastCompletedAt) {
                const lastCompleted = new Date(habit.lastCompletedAt)
                lastCompleted.setHours(0, 0, 0, 0)
                const isStale = lastCompleted.getTime() < today.getTime()

                if (isStale) {
                    await prisma.habit.update({
                        where: { id: habit.id },
                        data: { completed: false }
                    })
                }
            }
        }

        revalidatePath('/')
        return { success: true, updates: false }
    } catch (error) {
        console.error('Error maintaining streaks:', error)
        return { success: false, error }
    }
}
