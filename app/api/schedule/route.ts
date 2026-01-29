import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { format } from 'date-fns'
import { getSchedule } from '@/lib/data'

export const dynamic = 'force-dynamic'

const UNIVERSITY_DAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday']

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const userId = searchParams.get('userId') || 'default-user'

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
        const body = await request.json()
        const { userId = 'default-user', dayOfWeek, title, startTime, endTime, type } = body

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
