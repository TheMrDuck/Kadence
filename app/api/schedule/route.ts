import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { format } from 'date-fns'

export const dynamic = 'force-dynamic'

const UNIVERSITY_DAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday']

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const userId = searchParams.get('userId') || 'default-user'

        // Get current day of week
        const now = new Date()
        const dayOfWeek = format(now, 'EEEE') // "Saturday", "Sunday", etc.

        // Only return schedule for university days
        if (!UNIVERSITY_DAYS.includes(dayOfWeek)) {
            return NextResponse.json({
                success: true,
                data: {
                    items: [],
                    dayOfWeek,
                    message: 'No classes today',
                },
            })
        }

        // Fetch schedule items for today
        const scheduleItems = await prisma.scheduleItem.findMany({
            where: {
                userId,
                dayOfWeek,
            },
            orderBy: {
                startTime: 'asc',
            },
        })

        return NextResponse.json({
            success: true,
            data: {
                items: scheduleItems,
                dayOfWeek,
            },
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
