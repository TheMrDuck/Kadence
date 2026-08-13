import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ todoId: string }> }
) {
  try {
    const userId = await requireAuth(req)
    const { todoId } = await params

    const todo = await prisma.todoItem.findUnique({ where: { id: todoId } })

    if (!todo || todo.userId !== userId) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: todo })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
