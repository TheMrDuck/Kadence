import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        const learningPaths = await prisma.learningPath.findMany({
            where: { userId },
        })

        return NextResponse.json({
            success: true,
            data: learningPaths,
        })
    } catch (error) {
        console.error('Error fetching learning paths:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to fetch learning paths' },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { learningPathId, progress } = body

        const learningPath = await prisma.learningPath.findUnique({
            where: { id: learningPathId },
        })

        if (!learningPath) {
            return NextResponse.json(
                { success: false, error: 'Learning path not found' },
                { status: 404 }
            )
        }

        if (learningPath.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        // Update progress if provided
        if (progress !== undefined) {
            await prisma.learningPath.update({
                where: { id: learningPathId },
                data: { progress },
            })
        }

        return NextResponse.json({
            success: true,
            data: { ...learningPath, progress: progress ?? learningPath.progress },
        })
    } catch (error) {
        console.error('Error updating learning path:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to update learning path' },
            { status: 500 }
        )
    }
}
