import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
    const userId = request.nextUrl.searchParams.get('userId') || 'default-user'

    const settings = await prisma.userSettings.findUnique({
        where: { userId }
    })

    return NextResponse.json({
        success: true,
        data: settings || { pomodoroWork: 25, pomodoroBreak: 5 } // Defaults
    })
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { userId = 'default-user', pin, pomodoroWork, pomodoroBreak } = body

        const settings = await prisma.userSettings.upsert({
            where: { userId },
            update: {
                pin: pin || undefined,
                pomodoroWork: Number(pomodoroWork),
                pomodoroBreak: Number(pomodoroBreak)
            },
            create: {
                userId,
                pin,
                pomodoroWork: Number(pomodoroWork),
                pomodoroBreak: Number(pomodoroBreak)
            }
        })

        return NextResponse.json({ success: true, data: settings })
    } catch (error) {
        return NextResponse.json({ success: false, error: 'Failed to save settings' }, { status: 500 })
    }
}
