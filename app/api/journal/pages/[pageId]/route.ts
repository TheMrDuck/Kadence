import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { UpdatePageSchema } from '@/lib/validations/journal'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ pageId: string }> }
) {
  try {
    const userId = await requireAuth(req)
    const { pageId } = await params

    const page = await prisma.journalPage.findUnique({
      where: { id: pageId },
      include: {
        elements: { orderBy: { zIndex: 'asc' } },
      },
    })

    if (!page || page.userId !== userId) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: page })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ pageId: string }> }
) {
  try {
    const userId = await requireAuth(req)
    const { pageId } = await params
    const body = await req.json()
    const data = UpdatePageSchema.parse(body)

    const page = await prisma.journalPage.findUnique({ where: { id: pageId } })

    if (!page || page.userId !== userId) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    const updated = await prisma.journalPage.update({
      where: { id: pageId },
      data: {
        ...(data.title !== undefined && { title: data.title }),
        ...(data.type !== undefined && { type: data.type }),
        ...(data.pageDate !== undefined && { pageDate: data.pageDate ? new Date(data.pageDate) : null }),
      },
    })

    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    if (error && typeof error === 'object' && 'issues' in error) {
      return NextResponse.json({ error: 'Validation failed', details: error.issues }, { status: 400 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ pageId: string }> }
) {
  try {
    const userId = await requireAuth(req)
    const { pageId } = await params

    const page = await prisma.journalPage.findUnique({ where: { id: pageId } })

    if (!page || page.userId !== userId) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    await prisma.journalPage.delete({ where: { id: pageId } })

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
