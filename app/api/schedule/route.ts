import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSchedule } from '@/lib/data'
import { requireAuth } from '@/lib/auth'
import { revalidatePath } from 'next/cache'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        const data = await getSchedule(userId)

        if (!data) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Failed to fetch schedule',
                },
                { status: 500 }
            )
        }

        return NextResponse.json({
            success: true,
            data,
        })
    } catch (error) {
        console.error('Error fetching schedule:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to fetch schedule',
            },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        
        // Handle both create and update
        const { id, dayOfWeek, title, startTime, endTime, type, energyMultiplier } = body

        if (!title || !dayOfWeek || !startTime || !endTime) {
            return NextResponse.json(
                { success: false, error: 'Missing required fields' },
                { status: 400 }
            )
        }

        let scheduleItem
        if (id) {
            // Update existing — verify ownership first
            const existing = await prisma.scheduleItem.findUnique({ where: { id } })
            if (!existing || existing.userId !== userId) {
                return NextResponse.json(
                    { success: false, error: 'Not found' },
                    { status: 404 }
                )
            }
            scheduleItem = await prisma.scheduleItem.update({
                where: { id },
                data: { title, dayOfWeek, startTime, endTime, type, energyMultiplier: energyMultiplier ?? 1.0 }
            })
        } else {
            // Create new
            scheduleItem = await prisma.scheduleItem.create({
                data: {
                    userId,
                    dayOfWeek,
                    title,
                    startTime,
                    endTime,
                    type,
                    energyMultiplier: energyMultiplier ?? 1.0,
                },
            })
        }

        // Revalidate the home page to reflect changes
        revalidatePath('/')
        revalidatePath('/api/schedule')

        return NextResponse.json({
            success: true,
            data: scheduleItem,
        })
    } catch (error) {
        console.error('Error saving schedule item:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to save schedule item',
            },
            { status: 500 }
        )
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const { searchParams } = new URL(request.url)
        const scheduleId = searchParams.get('scheduleId')

        if (!scheduleId) {
            return NextResponse.json(
                { success: false, error: 'Schedule ID required' },
                { status: 400 }
            )
        }

        // Verify ownership
        const existing = await prisma.scheduleItem.findUnique({
            where: { id: scheduleId }
        })

        if (!existing || existing.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Not found' },
                { status: 404 }
            )
        }

        await prisma.scheduleItem.delete({
            where: { id: scheduleId }
        })

        revalidatePath('/')
        revalidatePath('/api/schedule')

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Error deleting schedule item:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to delete' },
            { status: 500 }
        )
    }
}
