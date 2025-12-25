import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { differenceInDays } from 'date-fns'

export const dynamic = 'force-dynamic'

const LAST_EXAM_DATE = new Date('2024-12-13')

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const userId = searchParams.get('userId') || 'default-user'

        const now = new Date()

        // Auto-hide entire section after 13/12
        if (now > LAST_EXAM_DATE) {
            return NextResponse.json({
                success: true,
                data: {
                    exams: [],
                    hideSection: true,
                    message: 'All exams completed',
                },
            })
        }

        // Fetch all exams
        const exams = await prisma.exam.findMany({
            where: {
                userId,
            },
            orderBy: {
                examDate: 'asc',
            },
        })

        // Calculate countdown for each exam
        const examsWithCountdown = exams.map((exam) => {
            const daysUntil = differenceInDays(new Date(exam.examDate), now)
            return {
                ...exam,
                daysUntil: daysUntil >= 0 ? daysUntil : 0,
            }
        })

        return NextResponse.json({
            success: true,
            data: {
                exams: examsWithCountdown,
                hideSection: false,
            },
        })
    } catch (error) {
        console.error('Error fetching exams:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to fetch exams',
            },
            { status: 500 }
        )
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const body = await request.json()
        const { examId, isCompleted } = body

        const exam = await prisma.exam.update({
            where: {
                id: examId,
            },
            data: {
                isCompleted,
                completedAt: isCompleted ? new Date() : null,
            },
        })

        return NextResponse.json({
            success: true,
            data: exam,
        })
    } catch (error) {
        console.error('Error updating exam:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to update exam',
            },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { userId = 'default-user', subject, examDate } = body

        const exam = await prisma.exam.create({
            data: {
                userId,
                subject,
                examDate: new Date(examDate),
            },
        })

        return NextResponse.json({
            success: true,
            data: exam,
        })
    } catch (error) {
        console.error('Error creating exam:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to create exam',
            },
            { status: 500 }
        )
    }
}
