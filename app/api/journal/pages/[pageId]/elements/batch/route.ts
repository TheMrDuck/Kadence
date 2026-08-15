import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { BatchUpdateSchema } from '@/lib/validations/journal'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ pageId: string }> }
) {
  try {
    const userId = await requireAuth(req)
    const { pageId } = await params
    const body = await req.json()
    const data = BatchUpdateSchema.parse(body)

    // Verify page ownership
    const page = await prisma.journalPage.findUnique({ where: { id: pageId } })
    if (!page || page.userId !== userId) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    // Pre-flight: verify all submitted element IDs belong to this page
    const elementIds = data.elements.map((el) => el.id)
    const ownedElements = await prisma.journalElement.findMany({
      where: { id: { in: elementIds }, pageId: pageId },
      select: { id: true },
    })
    const ownedIds = new Set(ownedElements.map((e) => e.id))

    // Batch update — skip locked elements
    const updates = data.elements.map(async (el) => {
      // Use pre-fetched set for ownership check, then fetch element for locked check
      if (!ownedIds.has(el.id)) { return null }
      const element = await prisma.journalElement.findUnique({ where: { id: el.id } })
      if (!element || element.locked) {
        return null
      }
      return prisma.journalElement.update({
        where: { id: el.id },
        data: {
          ...(el.x !== undefined && { x: el.x }),
          ...(el.y !== undefined && { y: el.y }),
          ...(el.width !== undefined && { width: el.width }),
          ...(el.height !== undefined && { height: el.height }),
          ...(el.rotation !== undefined && { rotation: el.rotation }),
          ...(el.zIndex !== undefined && { zIndex: el.zIndex }),
        },
      })
    })

    await Promise.all(updates)

    return NextResponse.json({ success: true })
  } catch (error) {
    if (error && typeof error === 'object' && 'issues' in error) {
      return NextResponse.json({ error: 'Validation failed', details: error.issues }, { status: 400 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
