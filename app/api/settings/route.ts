import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireUser, handleApiError, successResponse } from '@/lib/api-helpers'
import { AuthorizationError, ValidationError } from '@/lib/api-errors'

export async function GET(request: NextRequest) {
    const userId = await requireUser()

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
        const userId = await requireUser()
        const body = await request.json()
        const { pin, pomodoroWork, pomodoroBreak, universityDays, restDays } = body

        const settings = await prisma.userSettings.upsert({
            where: { userId },
            update: {
                pin: pin || undefined,
                pomodoroWork: Number(pomodoroWork),
                pomodoroBreak: Number(pomodoroBreak),
                ...(universityDays && { universityDays }),
                ...(restDays && { restDays }),
            },
            create: {
                userId,
                pin,
                pomodoroWork: Number(pomodoroWork),
                pomodoroBreak: Number(pomodoroBreak),
                universityDays: universityDays || ['Saturday', 'Sunday', 'Monday', 'Tuesday'],
                restDays: restDays || ['Friday'],
            }
        })

        return NextResponse.json({ success: true, data: settings })
    } catch (error) {
        return NextResponse.json({ success: false, error: 'Failed to save settings' }, { status: 500 })
    }
}
