import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { startOfDay } from 'date-fns'

export const dynamic = 'force-dynamic'

function isCompletedToday(date: Date | null | undefined): boolean {
    if (!date) return false
    const today = startOfDay(new Date())
    const completed = startOfDay(new Date(date))
    return today.getTime() === completed.getTime()
}

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        let translationTask = await prisma.translationTask.findFirst({
            where: { userId },
        })

        if (!translationTask) {
            return NextResponse.json({ success: true, data: null })
        }

        // Check if task needs daily reset
        if (translationTask.completedAt && !isCompletedToday(translationTask.completedAt)) {
            if (translationTask.isCompleted) {
                translationTask = await prisma.translationTask.update({
                    where: { id: translationTask.id },
                    data: { isCompleted: false, completedAt: null },
                })
            }
        }

        return NextResponse.json({ success: true, data: translationTask })
    } catch (error) {
        console.error('Error fetching translation task:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to fetch translation task' },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { taskId } = body

        const task = await prisma.translationTask.findUnique({
            where: { id: taskId },
        })

        if (!task) {
            return NextResponse.json(
                { success: false, error: 'Translation task not found' },
                { status: 404 }
            )
        }

        if (task.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        if (isCompletedToday(task.completedAt)) {
            return NextResponse.json({
                success: true,
                data: task,
                message: 'Already completed today',
            })
        }

        const updatedTask = await prisma.translationTask.update({
            where: { id: taskId },
            data: {
                isCompleted: true,
                completedAt: new Date(),
            },
        })

        return NextResponse.json({ success: true, data: updatedTask })
    } catch (error) {
        console.error('Error completing translation task:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to complete translation task' },
            { status: 500 }
        )
    }
}
