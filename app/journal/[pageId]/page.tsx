import { redirect, notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getUserIdFromCookies } from '@/lib/auth'
import JournalPageClient from './JournalPageClient'

export const dynamic = 'force-dynamic'

export default async function JournalPageView({
  params,
}: {
  params: Promise<{ pageId: string }>
}) {
  const { userId, authenticated } = await getUserIdFromCookies()

  if (!authenticated || !userId) {
    redirect('/login')
  }

  const { pageId } = await params

  let page
  try {
    page = await prisma.journalPage.findUnique({
      where: { id: pageId },
      include: {
        elements: { orderBy: { zIndex: 'asc' } },
      },
    })
  } catch {
    notFound()
  }

  if (!page || page.userId !== userId) {
    notFound()
  }

  let allPages: Array<{
    id: string
    userId: string
    title: string | null
    pageDate: Date | null
    type: string
    createdAt: Date
    updatedAt: Date
  }> = []
  try {
    allPages = await prisma.journalPage.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: { _count: { select: { elements: true } } },
    })
  } catch {
    allPages = []
  }

  const serializedPages = (allPages as Array<{
    id: string
    userId: string
    title: string | null
    pageDate: Date | null
    type: string
    createdAt: Date
    updatedAt: Date
    _count?: { elements: number }
  }>).map(p => ({
    ...p,
    pageDate: p.pageDate?.toISOString() || null,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    _count: { elements: p._count?.elements ?? 0 },
  }))

  const serializedElements = page.elements.map(el => ({
    ...el,
    type: el.type as import('@/types/journal').JournalElementType,
    content: el.content as unknown as import('@/types/journal').JournalElementContent,
    createdAt: el.createdAt.toISOString(),
    updatedAt: el.updatedAt.toISOString(),
  }))

  return (
    <JournalPageClient
      pageId={pageId}
      pages={serializedPages}
      elements={serializedElements}
    />
  )
}
