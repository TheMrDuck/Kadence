import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'

export async function GET(request: NextRequest) {
    const userId = await requireAuth(request)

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
        const userId = await requireAuth(request)
        const body = await request.json()
        const { pin, pomodoroWork, pomodoroBreak } = body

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
