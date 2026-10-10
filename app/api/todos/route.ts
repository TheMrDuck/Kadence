import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { createTodoSchema, updateTodoSchema } from '@/lib/validations'
import { handleError } from '@/lib/api-errors'
import { checkRateLimit, getClientIP } from '@/lib/rateLimit'

export const dynamic = 'force-dynamic'

// Phase 6: strict calendar-date bounds (from/to) — inclusive UTC window.
// `from` → YYYY-MM-DDT00:00:00.000Z, `to` → YYYY-MM-DDT23:59:59.999Z.
// Independently optional; empty values, malformed formats, impossible
// calendar days, and reversed ranges are rejected with HTTP 400.
const CALENDAR_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function parseCalendarDay(param: string, raw: string):
    | { ok: true; date: Date }
    | { ok: false; error: string } {
    if (!CALENDAR_DATE_RE.test(raw)) {
        return {
            ok: false,
            error: `Invalid ${param} date: expected YYYY-MM-DD`,
        }
    }
    const [year, month, day] = raw.split('-').map(Number)
    const utc = new Date(Date.UTC(year, month - 1, day))
    if (
        utc.getUTCFullYear() !== year ||
        utc.getUTCMonth() !== month - 1 ||
        utc.getUTCDate() !== day
    ) {
        return {
            ok: false,
            error: `Invalid ${param} date: not a valid calendar day`,
        }
    }
    return { ok: true, date: utc }
}

function parseDateBounds(searchParams: URLSearchParams):
    | { ok: true; fromDate?: Date; toDate?: Date }
    | { ok: false; error: string } {
    const hasFrom = searchParams.has('from')
    const hasTo = searchParams.has('to')
    const rawFrom = searchParams.get('from')
    const rawTo = searchParams.get('to')

    if (hasFrom && !rawFrom) {
        return { ok: false, error: 'Invalid from parameter: expected YYYY-MM-DD' }
    }
    if (hasTo && !rawTo) {
        return { ok: false, error: 'Invalid to parameter: expected YYYY-MM-DD' }
    }

    let fromDate: Date | undefined
    let toDate: Date | undefined

    if (hasFrom) {
        const parsed = parseCalendarDay('from', rawFrom as string)
        if (!parsed.ok) return parsed
        fromDate = parsed.date
    }
    if (hasTo) {
        const parsed = parseCalendarDay('to', rawTo as string)
        if (!parsed.ok) return parsed
        toDate = new Date(parsed.date.getTime() + 86399999) // 23:59:59.999Z
    }

    if (fromDate && toDate && fromDate.getTime() > toDate.getTime()) {
        return {
            ok: false,
            error: 'Invalid date range: from must be on or before to',
        }
    }

    return { ok: true, fromDate, toDate }
}

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const searchParams = request.nextUrl.searchParams
        const filter = searchParams.get('filter') // 'all', 'active', 'completed'

        // Phase 6: validate optional from/to bounds before any query
        const bounds = parseDateBounds(searchParams)
        if (!bounds.ok) {
            return NextResponse.json(
                { success: false, error: bounds.error },
                { status: 400 }
            )
        }
        const { fromDate, toDate } = bounds

        const where: {
            userId: string
            isCompleted?: boolean
            completedAt?: { gte?: Date; lte?: Date }
        } = { userId }

        if (filter === 'active') {
            where.isCompleted = false
        } else if (filter === 'completed') {
            where.isCompleted = true
        }

        // Phase 6: completedAt window. Incomplete tasks (completedAt === null)
        // never satisfy a range filter, so they can never leak into a
        // completed date query — null semantics are enforced by the database
        // (NULL comparisons are never true) and mirrored by the unit tests.
        if (fromDate || toDate) {
            where.completedAt = {
                ...(fromDate ? { gte: fromDate } : {}),
                ...(toDate ? { lte: toDate } : {}),
            }
        }

        const todos = await prisma.todoItem.findMany({
            where,
            include: {
                goal: {
                    select: { id: true, name: true, category: true },
                },
            },
            orderBy: [
                { isCompleted: 'asc' },
                { createdAt: 'desc' },
            ],
        })

        return NextResponse.json({
            success: true,
            data: todos,
        })
    } catch (error) {
        return handleError(error)
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()

        // Rate limit: 20 creates per minute
        const ip = getClientIP(request.headers)
        if (!await checkRateLimit(`todo-create:${userId}:${ip}`, 20, 60 * 1000)) {
            return NextResponse.json(
                { success: false, error: 'Too many requests. Please try again later.' },
                { status: 429 }
            )
        }

        const parsed = createTodoSchema.safeParse(body)
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: 'Validation failed', details: parsed.error.issues },
                { status: 400 }
            )
        }

        const { title, description, dueDate, priority, goalId } = parsed.data

        // Optional Goal link — ownership is verified server-side, never trusted
        if (goalId) {
            const goal = await prisma.goal.findUnique({ where: { id: goalId } })
            if (!goal) {
                return NextResponse.json(
                    { success: false, error: 'Goal not found' },
                    { status: 404 }
                )
            }
            if (goal.userId !== userId) {
                return NextResponse.json(
                    { success: false, error: 'Unauthorized' },
                    { status: 403 }
                )
            }
        }

        const todo = await prisma.todoItem.create({
            data: {
                userId,
                title,
                description,
                dueDate: dueDate ? new Date(dueDate) : null,
                priority: priority || 'medium',
                goalId: goalId ?? null,
            },
        })

        return NextResponse.json({
            success: true,
            data: todo,
        })
    } catch (error) {
        return handleError(error)
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { todoId, title, description, isCompleted, dueDate, priority, order, updates, goalId } = body

        // Handle Bulk Reorder
        if (updates && Array.isArray(updates)) {
            // Verify all todos belong to user before reordering
            const todoIds = updates.map((u: { id: string }) => u.id)
            const todos = await prisma.todoItem.findMany({
                where: { id: { in: todoIds } }
            })

            // Check if any todo doesn't belong to user
            for (const todo of todos) {
                if (todo.userId !== userId) {
                    return NextResponse.json(
                        { success: false, error: 'Unauthorized' },
                        { status: 403 }
                    )
                }
            }

            // updates: { id: string, order: number }[]
            const transaction = updates.map((update: { id: string, order: number }) =>
                prisma.todoItem.update({
                    where: { id: update.id },
                    data: { order: update.order },
                })
            )
            await prisma.$transaction(transaction)

            return NextResponse.json({
                success: true,
                message: 'Todos reordered successfully',
            })
        }

        if (!todoId) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Todo ID is required (or updates array for reordering)',
                },
                { status: 400 }
            )
        }

        // Verify todo ownership before updating
        const existingTodo = await prisma.todoItem.findUnique({
            where: { id: todoId }
        })

        if (!existingTodo) {
            return NextResponse.json(
                { success: false, error: 'Todo not found' },
                { status: 404 }
            )
        }

        if (existingTodo.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 403 }
            )
        }

        const updateData: {
            title?: string
            description?: string
            dueDate?: Date | null
            priority?: string
            order?: number
            isCompleted?: boolean
            completedAt?: Date | null
            goalId?: string | null
        } = {}
        if (title !== undefined) updateData.title = title
        if (description !== undefined) updateData.description = description
        if (dueDate !== undefined) updateData.dueDate = dueDate ? new Date(dueDate) : null
        if (priority !== undefined) updateData.priority = priority
        if (order !== undefined) updateData.order = order

        // Optional Goal relink — ownership verified server-side (null unlinks)
        if (goalId !== undefined) {
            if (goalId) {
                const goal = await prisma.goal.findUnique({ where: { id: goalId } })
                if (!goal) {
                    return NextResponse.json(
                        { success: false, error: 'Goal not found' },
                        { status: 404 }
                    )
                }
                if (goal.userId !== userId) {
                    return NextResponse.json(
                        { success: false, error: 'Unauthorized' },
                        { status: 403 }
                    )
                }
            }
            updateData.goalId = goalId || null
        }

        if (isCompleted !== undefined) {
            updateData.isCompleted = isCompleted
            updateData.completedAt = isCompleted ? new Date() : null
        }

        const todo = await prisma.todoItem.update({
            where: { id: todoId },
            data: updateData,
        })

        // Log activity when todo is completed
        if (isCompleted === true) {
            await prisma.activityLog.create({
                data: {
                    userId,
                    action: 'completed_todo',
                    entityId: todoId,
                    metadata: { title: todo.title }
                }
            })
        }

        return NextResponse.json({
            success: true,
            data: todo,
        })
    } catch (error) {
        return handleError(error)
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const searchParams = request.nextUrl.searchParams
        const todoId = searchParams.get('todoId')

        if (!todoId) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Todo ID is required',
                },
                { status: 400 }
            )
        }

        // Verify the todo belongs to the user
        const todo = await prisma.todoItem.findUnique({
            where: { id: todoId },
        })

        if (!todo || todo.userId !== userId) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Unauthorized',
                },
                { status: 403 }
            )
        }

        await prisma.todoItem.delete({
            where: { id: todoId },
        })

        return NextResponse.json({
            success: true,
            message: 'Todo deleted successfully',
        })
    } catch (error) {
        return handleError(error)
    }
}
