import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { differenceInDays, startOfDay } from 'date-fns'
import { requireAuth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        const now = startOfDay(new Date())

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

        // Determine if section should be hidden
        // Hide only if ALL exams are in the past
        let hideSection = false
        if (exams.length > 0) {
            const allExamsPast = exams.every((exam) => {
                return new Date(exam.examDate) < now
            })
            hideSection = allExamsPast
        }

        return NextResponse.json({
            success: true,
            data: {
                exams: examsWithCountdown,
                hideSection,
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

export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { subject, examDate, examType = 'mid' } = body

        if (!subject || !examDate) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Subject and exam date are required',
                },
                { status: 400 }
            )
        }

        const exam = await prisma.exam.create({
            data: {
                userId,
                subject,
                examDate: new Date(examDate),
                examType,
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

// PUT - Update exam (edit)
export async function PUT(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { examId, subject, examDate, examType } = body

        if (!examId) {
            return NextResponse.json(
                { success: false, error: 'examId is required' },
                { status: 400 }
            )
        }

        // Verify ownership
        const exam = await prisma.exam.findUnique({ where: { id: examId } })
        if (!exam) {
            return NextResponse.json(
                { success: false, error: 'Exam not found' },
                { status: 404 }
            )
        }

        if (exam.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        // Update with new values (partial update)
        const updateData: any = {}
        if (subject !== undefined) updateData.subject = subject
        if (examDate !== undefined) updateData.examDate = new Date(examDate)
        if (examType !== undefined) updateData.examType = examType

        const updated = await prisma.exam.update({
            where: { id: examId },
            data: updateData,
        })

        return NextResponse.json({
            success: true,
            data: updated,
        })
    } catch (error) {
        console.error('Error updating exam:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to update exam' },
            { status: 500 }
        )
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { examId, isCompleted } = body

        if (!examId) {
            return NextResponse.json(
                { success: false, error: 'examId is required' },
                { status: 400 }
            )
        }

        // Verify ownership
        const exam = await prisma.exam.findUnique({ where: { id: examId } })
        if (!exam) {
            return NextResponse.json(
                { success: false, error: 'Exam not found' },
                { status: 404 }
            )
        }

        if (exam.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        const updated = await prisma.exam.update({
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
            data: updated,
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

export async function DELETE(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const searchParams = request.nextUrl.searchParams
        const examId = searchParams.get('examId')

        if (!examId) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Exam ID is required',
                },
                { status: 400 }
            )
        }

        // Verify ownership
        const exam = await prisma.exam.findUnique({ where: { id: examId } })
        if (!exam) {
            return NextResponse.json(
                { success: false, error: 'Exam not found' },
                { status: 404 }
            )
        }

        if (exam.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        await prisma.exam.delete({
            where: {
                id: examId,
            },
        })

        return NextResponse.json({
            success: true,
            message: 'Exam deleted successfully',
        })
    } catch (error) {
        console.error('Error deleting exam:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to delete exam',
            },
            { status: 500 }
        )
    }
}
