'use client'

import { useCallback } from 'react'
import type { JournalElement, JournalElementContent } from '@/types/journal'
import JournalCanvas from '../components/JournalCanvas'
import JournalPageSelector from '../components/JournalPageSelector'

interface SerializedPage {
  id: string
  userId: string
  title: string | null
  pageDate: string | null
  type: string
  createdAt: string
  updatedAt: string
  _count: { elements: number }
}

interface JournalPageClientProps {
  pageId: string
  pages: SerializedPage[]
  elements: JournalElement[]
}

export default function JournalPageClient({
  pageId,
  pages,
  elements: initialElements,
}: JournalPageClientProps) {
  const handleUpdateElement = useCallback(async (id: string, changes: Partial<JournalElement>) => {
    await fetch(`/api/journal/pages/${pageId}/elements/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changes),
    })
  }, [pageId])

  const handleDeleteElement = useCallback(async (id: string) => {
    await fetch(`/api/journal/pages/${pageId}/elements/${id}`, {
      method: 'DELETE',
    })
  }, [pageId])

  return (
    <div className="flex h-[calc(100vh-4rem)]">
      <JournalPageSelector pages={pages} currentPageId={pageId} />

      <main className="flex-1 relative">
        <JournalCanvas
          pageId={pageId}
          elements={initialElements}
          onUpdateElement={handleUpdateElement}
          onDeleteElement={handleDeleteElement}
        />
      </main>
    </div>
  )
}
