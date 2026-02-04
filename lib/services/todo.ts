import { prisma } from '@/lib/prisma'

/**
 * Get todos with optional filter
 */
export async function getTodos(userId: string = 'default-user', filter: string = 'active') {
    try {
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

        return todos
    } catch (error) {
        console.error('Error fetching todos:', error)
        return []
    }
}
