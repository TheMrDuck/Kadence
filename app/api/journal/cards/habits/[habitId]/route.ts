import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ habitId: string }> }
) {
  try {
    const userId = await requireAuth(req)
    const { habitId } = await params

    const habit = await prisma.habit.findFirst({ where: { id: habitId, userId: userId } })

    if (!habit) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: habit })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
