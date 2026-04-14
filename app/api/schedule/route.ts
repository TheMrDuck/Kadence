import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { format } from 'date-fns'
import { getSchedule } from '@/lib/data'
import { requireAuth } from '@/lib/auth'
import { revalidatePath } from 'next/cache'

export const dynamic = 'force-dynamic'

const UNIVERSITY_DAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday']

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
        const { dayOfWeek, title, startTime, endTime, type } = body

        const scheduleItem = await prisma.scheduleItem.create({
            data: {
                userId,
                dayOfWeek,
                title,
                startTime,
                endTime,
                type,
            },
        })

        // Revalidate the home page to reflect changes
        revalidatePath('/')
        revalidatePath('/api/schedule')

        return NextResponse.json({
            success: true,
            data: scheduleItem,
        })
    } catch (error) {
        console.error('Error creating schedule item:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to create schedule item',
            },
            { status: 500 }
        )
    }
}
