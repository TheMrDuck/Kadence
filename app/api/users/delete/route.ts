import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserIdFromCookies } from '@/lib/auth'

export async function DELETE(request: NextRequest) {
    try {
        // Verify authentication
        const { userId, authenticated } = await getUserIdFromCookies()

        if (!authenticated || !userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 401 }
            )
        }

        // Get request body to confirm deletion
        const body = await request.json()
        if (!body.confirmDelete) {
            return NextResponse.json(
                { success: false, error: 'Deletion not confirmed' },
                { status: 400 }
            )
        }

        // Delete user and all related data in cascade
        // The cascade delete is defined in schema.prisma, but we'll do it explicitly for safety
        await prisma.$transaction([
            // Delete all goals and their related data
            prisma.goal.deleteMany({ where: { userId } }),

            // Delete all todos
            prisma.todoItem.deleteMany({ where: { userId } }),

            // Delete all habits
            prisma.habit.deleteMany({ where: { userId } }),

            // Delete all exams
            prisma.exam.deleteMany({ where: { userId } }),

            // Delete all quests
            prisma.quest.deleteMany({ where: { userId } }),

            // Delete all schedules
            prisma.scheduleItem.deleteMany({ where: { userId } }),

            // Delete all mood entries
            prisma.moodEntry.deleteMany({ where: { userId } }),

            // Delete all prayer times
            prisma.prayerTime.deleteMany({ where: { userId } }),

            // Delete all activity logs
            prisma.activityLog.deleteMany({ where: { userId } }),

            // Delete the user
            prisma.user.delete({ where: { id: userId } }),
        ])

        // Clear auth cookie
        const response = NextResponse.json(
            { success: true, message: 'Account deleted successfully' },
            { status: 200 }
        )

        response.cookies.set('auth_token', '', {
            maxAge: 0,
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            path: '/',
        })

        return response
    } catch (error) {
        console.error('Error deleting account:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to delete account' },
            { status: 500 }
        )
    }
}
