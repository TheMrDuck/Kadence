import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const searchParams = request.nextUrl.searchParams
        const filter = searchParams.get('filter') // 'all', 'active', 'completed'

        const where: { userId: string; isCompleted?: boolean } = { userId }

        if (filter === 'active') {
            where.isCompleted = false
        } else if (filter === 'completed') {
            where.isCompleted = true
        }

        const todos = await prisma.todoItem.findMany({
            where,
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
        console.error('Error fetching todos:', error)
        const message = error instanceof Error ? error.message : 'Unknown error'
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to fetch todos',
                details: message,
            },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { title, description, dueDate, priority = 'medium' } = body

        if (!title) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Title is required',
                },
                { status: 400 }
            )
        }

        const todo = await prisma.todoItem.create({
            data: {
                userId,
                title,
                description,
                dueDate: dueDate ? new Date(dueDate) : null,
                priority,
            },
        })

        return NextResponse.json({
            success: true,
            data: todo,
        })
    } catch (error) {
        console.error('Error creating todo:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to create todo',
            },
            { status: 500 }
        )
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { todoId, title, description, isCompleted, dueDate, priority, order, updates } = body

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
        } = {}
        if (title !== undefined) updateData.title = title
        if (description !== undefined) updateData.description = description
        if (dueDate !== undefined) updateData.dueDate = dueDate ? new Date(dueDate) : null
        if (priority !== undefined) updateData.priority = priority
        if (order !== undefined) updateData.order = order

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
        console.error('Error updating todo:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to update todo',
            },
            { status: 500 }
        )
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
        console.error('Error deleting todo:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to delete todo',
            },
            { status: 500 }
        )
    }
}
