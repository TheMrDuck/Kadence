import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const { searchParams } = new URL(request.url)
        const weekStart = searchParams.get('week')

        if (!weekStart) {
            return NextResponse.json(
                { success: false, error: 'week parameter required' },
                { status: 400 }
            )
        }

        const reflection = await prisma.weeklyReflection.findUnique({
            where: {
                userId_weekStart: {
                    userId,
                    weekStart: new Date(weekStart),
                },
            },
        })

        return NextResponse.json({
            success: true,
            data: reflection || null,
        })
    } catch (error) {
        console.error('Error fetching reflection:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to fetch reflection' },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { weekStart, wentWell, improve, focusNext } = body

        if (!weekStart) {
            return NextResponse.json(
                { success: false, error: 'weekStart required' },
                { status: 400 }
            )
        }

        const reflection = await prisma.weeklyReflection.upsert({
            where: {
                userId_weekStart: {
                    userId,
                    weekStart: new Date(weekStart),
                },
            },
            update: {
                wentWell,
                improve,
                focusNext,
            },
            create: {
                userId,
                weekStart: new Date(weekStart),
                wentWell,
                improve,
                focusNext,
            },
        })

        return NextResponse.json({
            success: true,
            data: reflection,
        })
    } catch (error) {
        console.error('Error saving reflection:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to save reflection' },
            { status: 500 }
        )
    }
}
