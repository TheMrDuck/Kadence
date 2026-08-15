import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { UpdateElementSchema } from '@/lib/validations/journal'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ pageId: string; elementId: string }> }
) {
  try {
    const userId = await requireAuth(req)
    const { pageId, elementId } = await params
    const body = await req.json()
    const data = UpdateElementSchema.parse(body)

    // Single atomic ownership check — joins element, page, and user ownership
    const element = await prisma.journalElement.findFirst({
      where: {
        id: elementId,
        pageId: pageId,
        page: { userId: userId },
      },
      include: { page: { select: { userId: true } } },
    })
    if (!element) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    // Reject mutation if locked (except by owner for unlock)
    if (element.locked && data.locked !== false) {
      return NextResponse.json({ error: 'Element is locked' }, { status: 403 })
    }

    const updated = await prisma.journalElement.update({
      where: { id: elementId },
      data,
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
  { params }: { params: Promise<{ pageId: string; elementId: string }> }
) {
  try {
    const userId = await requireAuth(req)
    const { pageId, elementId } = await params

    // Single atomic ownership check
    const element = await prisma.journalElement.findFirst({
      where: {
        id: elementId,
        pageId: pageId,
        page: { userId: userId },
      },
    })
    if (!element) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    // Reject delete if locked
    if (element.locked) {
      return NextResponse.json({ error: 'Element is locked' }, { status: 403 })
    }

    await prisma.journalElement.delete({ where: { id: elementId } })

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
