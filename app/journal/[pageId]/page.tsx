import { redirect, notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getUserIdFromCookies } from '@/lib/auth'
import JournalCanvas from '../components/JournalCanvas'
import JournalToolbar from '../components/JournalToolbar'
import JournalPageSelector from '../components/JournalPageSelector'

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

  const page = await prisma.journalPage.findUnique({
    where: { id: pageId },
    include: {
      elements: { orderBy: { zIndex: 'asc' } },
    },
  })

  if (!page || page.userId !== userId) {
    notFound()
  }

  // Fetch all user's pages for sidebar
  const allPages = await prisma.journalPage.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    include: { _count: { select: { elements: true } } },
  })

  const serializedPages = allPages.map(p => ({
    ...p,
    pageDate: p.pageDate?.toISOString() || null,
    updatedAt: p.updatedAt.toISOString(),
  }))

  const serializedElements = page.elements.map(el => ({
    ...el,
    type: el.type as import('@/types/journal').JournalElementType,
    content: el.content as unknown as import('@/types/journal').JournalElementContent,
    createdAt: el.createdAt.toISOString(),
    updatedAt: el.updatedAt.toISOString(),
  }))

  return (
    <div className="flex h-[calc(100vh-4rem)]">
      <JournalPageSelector pages={serializedPages} currentPageId={pageId} />

      <main className="flex-1 relative">
        <JournalCanvas
          pageId={pageId}
          elements={serializedElements}
          onUpdateElement={async () => {}}
          onDeleteElement={async () => {}}
        />
      </main>
    </div>
  )
}
