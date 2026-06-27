import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createTodoSchema, updateTodoSchema } from '@/lib/validations'
import { requireUser, handleApiError, successResponse } from '@/lib/api-helpers'
import { AuthorizationError, ValidationError } from '@/lib/api-errors'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireUser()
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

        return successResponse({ data: todos })
    } catch (error) {
        return handleApiError(error)
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireUser()
        const body = await request.json()

        const parsed = createTodoSchema.safeParse(body)
        if (!parsed.success) {
            throw new ValidationError('Validation failed', parsed.error.issues as any)
        }

        const { title, description, dueDate, priority } = parsed.data

        const todo = await prisma.todoItem.create({
            data: {
                userId,
                title,
                description,
                dueDate: dueDate ? new Date(dueDate) : null,
                priority: priority || 'medium',
            },
        })

        return successResponse({ data: todo }, 201)
    } catch (error) {
        return handleApiError(error)
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const userId = await requireUser()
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
                    throw new AuthorizationError()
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

            return successResponse({ message: 'Todos reordered successfully' })
        }

        if (!todoId) {
            throw new ValidationError('Todo ID is required (or updates array for reordering)')
        }

        // Verify todo ownership before updating
        const existingTodo = await prisma.todoItem.findUnique({
            where: { id: todoId }
        })

        if (!existingTodo) {
            return NextResponse.json({ success: false, message: 'Todo not found' }, { status: 404 })
        }

        if (existingTodo.userId !== userId) {
            throw new AuthorizationError()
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

        return successResponse({ data: todo })
    } catch (error) {
        return handleApiError(error)
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const userId = await requireUser()
        const searchParams = request.nextUrl.searchParams
        const todoId = searchParams.get('todoId')

        if (!todoId) {
            throw new ValidationError('Todo ID is required')
        }

        // Verify the todo belongs to the user
        const todo = await prisma.todoItem.findUnique({
            where: { id: todoId },
        })

        if (!todo || todo.userId !== userId) {
            throw new AuthorizationError()
        }

        await prisma.todoItem.delete({
            where: { id: todoId },
        })

        return successResponse({ message: 'Todo deleted successfully' })
    } catch (error) {
        return handleApiError(error)
    }
}
