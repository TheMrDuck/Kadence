import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { CreatePageSchema } from '@/lib/validations/journal'

export async function GET(req: NextRequest) {
  try {
    const userId = await requireAuth(req)
    const pages = await prisma.journalPage.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: { _count: { select: { elements: true } } },
    })
    return NextResponse.json({ success: true, data: pages })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = await requireAuth(req)
    const body = await req.json()
    const data = CreatePageSchema.parse(body)

    const page = await prisma.journalPage.create({
      data: {
        userId,
        title: data.title,
        pageDate: data.pageDate ? new Date(data.pageDate) : null,
        type: data.type,
      },
    })

    return NextResponse.json({ success: true, data: page }, { status: 201 })
  } catch (error) {
    if (error && typeof error === 'object' && 'issues' in error) {
      return NextResponse.json({ error: 'Validation failed', details: error.issues }, { status: 400 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
