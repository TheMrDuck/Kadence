'use server'

import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

export async function upsertScheduleItem(data: {
    id?: string
    title: string
    dayOfWeek: string
    startTime: string
    endTime: string
    type: string
}) {
    const userId = 'default-user' // In future, get this from auth session if we move to real users

    try {
        if (data.id) {
            // Update
            await prisma.scheduleItem.update({
                where: { id: data.id },
                data: {
                    title: data.title,
                    dayOfWeek: data.dayOfWeek,
                    startTime: data.startTime,
                    endTime: data.endTime,
                    type: data.type,
                },
            })
        } else {
            // Create
            await prisma.scheduleItem.create({
                data: {
                    userId,
                    title: data.title,
                    dayOfWeek: data.dayOfWeek,
                    startTime: data.startTime,
                    endTime: data.endTime,
                    type: data.type,
                },
            })
        }

        revalidatePath('/')
        return { success: true }
    } catch (error) {
        console.error('Error saving schedule item:', error)
        return { success: false, message: 'Failed to save schedule item' }
    }
}

export async function deleteScheduleItem(id: string) {
    try {
        await prisma.scheduleItem.delete({
            where: { id },
        })
        revalidatePath('/')
        return { success: true }
    } catch (error) {
        console.error('Error deleting schedule item:', error)
        return { success: false, message: 'Failed to delete schedule item' }
    }
}
