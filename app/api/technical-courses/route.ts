import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        const courses = await prisma.technicalCourse.findMany({
            where: { userId },
            include: {
                progressRecords: {
                    orderBy: { completedAt: 'desc' },
                    take: 10,
                },
            },
        })

        return NextResponse.json({ success: true, data: courses })
    } catch (error) {
        console.error('Error fetching technical courses:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to fetch technical courses' },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { technicalCourseId, progress } = body

        const course = await prisma.technicalCourse.findUnique({
            where: { id: technicalCourseId },
        })

        if (!course) {
            return NextResponse.json(
                { success: false, error: 'Technical course not found' },
                { status: 404 }
            )
        }

        if (course.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        // Update progress if provided
        if (progress !== undefined) {
            await prisma.technicalCourse.update({
                where: { id: technicalCourseId },
                data: { progress },
            })

            // Record progress history
            await prisma.technicalCourseProgress.create({
                data: {
                    userId,
                    technicalCourseId,
                    progressSnapshot: progress,
                },
            })
        }

        return NextResponse.json({
            success: true,
            data: { ...course, progress: progress ?? course.progress },
        })
    } catch (error) {
        console.error('Error updating technical course:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to update technical course' },
            { status: 500 }
        )
    }
}
