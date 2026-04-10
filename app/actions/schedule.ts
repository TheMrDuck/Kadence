'use server'

import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'
import { requireAuth } from '@/lib/auth'
import { headers } from 'next/headers'

export async function upsertScheduleItem(data: {
    id?: string
    title: string
    dayOfWeek: string
    startTime: string
    endTime: string
    type: string
}) {
    // Get authenticated user from request
    const headersList = await headers()
    const cookieHeader = headersList.get('cookie') || ''
    
    // Create a mock request with the cookie
    const mockRequest = new Request('http://localhost', {
        headers: { cookie: cookieHeader }
    })
    
    let userId: string
    try {
        userId = await requireAuth(mockRequest as any)
    } catch {
        return { success: false, message: 'Authentication required' }
    }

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
    // Get authenticated user from request
    const headersList = await headers()
    const cookieHeader = headersList.get('cookie') || ''
    
    const mockRequest = new Request('http://localhost', {
        headers: { cookie: cookieHeader }
    })
    
    let userId: string
    try {
        userId = await requireAuth(mockRequest as any)
    } catch {
        return { success: false, message: 'Authentication required' }
    }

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
