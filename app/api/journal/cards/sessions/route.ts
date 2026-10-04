import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'

export async function GET(req: NextRequest) {
  try {
    const userId = await requireAuth(req)
    const sessions = await prisma.focusSession.findMany({
      where: { userId },
      orderBy: { startTime: 'desc' },
      take: 50,
      include: {
        goal: { select: { id: true, name: true, category: true } },
        todo: { select: { id: true, title: true } },
        dailyBlock: {
          include: {
            goal: { select: { id: true, name: true, category: true } },
          },
        },
      },
    })
    return NextResponse.json({ success: true, data: sessions })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
