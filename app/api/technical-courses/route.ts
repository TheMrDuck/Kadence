import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        const tracks = await prisma.skillTrack.findMany({
            where: { userId },
            include: {
                progressRecords: {
                    orderBy: { completedAt: 'desc' },
                    take: 10,
                },
            },
        })

        return NextResponse.json({ success: true, data: tracks })
    } catch (error) {
        console.error('Error fetching skill tracks:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to fetch skill tracks' },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { skillTrackId, progress } = body

        const track = await prisma.skillTrack.findUnique({
            where: { id: skillTrackId },
        })

        if (!track) {
            return NextResponse.json(
                { success: false, error: 'Skill track not found' },
                { status: 404 }
            )
        }

        if (track.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        // Update progress if provided
        if (progress !== undefined) {
            await prisma.skillTrack.update({
                where: { id: skillTrackId },
                data: { progress },
            })

            // Record progress history
            await prisma.skillTrackProgress.create({
                data: {
                    userId,
                    skillTrackId,
                    progressSnapshot: progress,
                },
            })
        }

        return NextResponse.json({
            success: true,
            data: { ...track, progress: progress ?? track.progress },
        })
    } catch (error) {
        console.error('Error updating skill track:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to update skill track' },
            { status: 500 }
        )
    }
}
