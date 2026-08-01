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
        data: settings || { pomodoroWork: 25, pomodoroBreak: 5, role: 'STUDENT' } // Defaults
    })
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { pomodoroWork, pomodoroBreak, activeDays, restDays, role } = body

        // Input validation
        const validRoles = ['STUDENT', 'PROFESSIONAL', 'FREELANCER', 'HOBBYIST']
        if (role && !validRoles.includes(role)) {
            return NextResponse.json({ success: false, error: 'Invalid role' }, { status: 400 })
        }
        if (pomodoroWork !== undefined && (typeof pomodoroWork !== 'number' || pomodoroWork < 1 || pomodoroWork > 120)) {
            return NextResponse.json({ success: false, error: 'pomodoroWork must be between 1 and 120' }, { status: 400 })
        }
        if (pomodoroBreak !== undefined && (typeof pomodoroBreak !== 'number' || pomodoroBreak < 1 || pomodoroBreak > 60)) {
            return NextResponse.json({ success: false, error: 'pomodoroBreak must be between 1 and 60' }, { status: 400 })
        }
        const validDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
        if (activeDays && (!Array.isArray(activeDays) || !activeDays.every((d: string) => validDays.includes(d)))) {
            return NextResponse.json({ success: false, error: 'activeDays must be an array of valid day names' }, { status: 400 })
        }
        if (restDays && (!Array.isArray(restDays) || !restDays.every((d: string) => validDays.includes(d)))) {
            return NextResponse.json({ success: false, error: 'restDays must be an array of valid day names' }, { status: 400 })
        }

        const settings = await prisma.userSettings.upsert({
            where: { userId },
            update: {
                pomodoroWork: Number(pomodoroWork),
                pomodoroBreak: Number(pomodoroBreak),
                ...(activeDays && { activeDays }),
                ...(restDays && { restDays }),
                ...(role && { role }),
            },
            create: {
                userId,
                pomodoroWork: Number(pomodoroWork),
                pomodoroBreak: Number(pomodoroBreak),
                activeDays: activeDays || ['Saturday', 'Sunday', 'Monday', 'Tuesday'],
                restDays: restDays || ['Friday'],
                role: role || 'STUDENT',
            }
        })

        return NextResponse.json({ success: true, data: settings })
    } catch (error) {
        return NextResponse.json({ success: false, error: 'Failed to save settings' }, { status: 500 })
    }
}
