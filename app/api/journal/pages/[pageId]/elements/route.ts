import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { CreateElementSchema } from '@/lib/validations/journal'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ pageId: string }> }
) {
  try {
    const userId = await requireAuth(req)
    const { pageId } = await params
    const body = await req.json()
    const data = CreateElementSchema.parse(body)

    // Verify page ownership
    const page = await prisma.journalPage.findUnique({ where: { id: pageId } })
    if (!page || page.userId !== userId) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    // Check element limit
    const elementCount = await prisma.journalElement.count({ where: { pageId } })
    if (elementCount >= 500) {
      return NextResponse.json({ error: 'Element limit reached (500)' }, { status: 400 })
    }

    const element = await prisma.journalElement.create({
      data: {
        pageId,
        type: data.type,
        x: data.x,
        y: data.y,
        width: data.width,
        height: data.height,
        rotation: data.rotation,
        zIndex: data.zIndex,
        content: data.content,
      },
    })

    return NextResponse.json({ success: true, data: element }, { status: 201 })
  } catch (error) {
    if (error && typeof error === 'object' && 'issues' in error) {
      return NextResponse.json({ error: 'Validation failed', details: error.issues }, { status: 400 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
