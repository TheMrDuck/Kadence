'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Plus, FileText, Calendar } from 'lucide-react'

interface Page {
  id: string
  title: string | null
  pageDate: string | null
  type: string
  _count: { elements: number }
  updatedAt: string
}

interface JournalPageSelectorProps {
  pages: Page[]
  currentPageId?: string
}

export default function JournalPageSelector({ pages, currentPageId }: JournalPageSelectorProps) {
  const [isCreating, setIsCreating] = useState(false)
  const [newTitle, setNewTitle] = useState('')

  const handleCreate = async () => {
    const res = await fetch('/api/journal/pages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: newTitle || undefined,
        type: 'freeform',
      }),
    })

    if (res.ok) {
      const { data } = await res.json()
      window.location.href = `/journal/${data.id}`
    }
  }

  return (
    <aside className="w-64 border-r border-border bg-card/50 p-4 flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-sm font-medium text-foreground">Pages</h2>
        <button
          onClick={() => setIsCreating(true)}
          className="p-1.5 rounded hover:bg-muted text-muted-foreground transition-colors"
          aria-label="New page"
        >
          <Plus size={14} />
        </button>
      </div>

      {isCreating && (
        <div className="mb-4 p-3 bg-muted/50 rounded-lg">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Page title..."
            className="w-full px-2 py-1 text-sm bg-card border border-border rounded mb-2"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreate()
              if (e.key === 'Escape') setIsCreating(false)
            }}
          />
          <div className="flex gap-2">
            <button
              onClick={handleCreate}
              className="flex-1 px-2 py-1 text-xs bg-primary text-primary-foreground rounded"
            >
              Create
            </button>
            <button
              onClick={() => setIsCreating(false)}
              className="flex-1 px-2 py-1 text-xs bg-muted text-muted-foreground rounded"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto space-y-1">
        {pages.map((page) => (
          <Link
            key={page.id}
            href={`/journal/${page.id}`}
            className={`block p-2 rounded-lg transition-colors ${
              currentPageId === page.id
                ? 'bg-primary/10 text-primary'
                : 'hover:bg-muted text-muted-foreground'
            }`}
          >
            <div className="flex items-center gap-2 mb-0.5">
              {page.type === 'daily' ? <Calendar size={12} /> : <FileText size={12} />}
              <span className="text-sm font-medium truncate">
                {page.title || 'Untitled'}
              </span>
            </div>
            <div className="text-xs opacity-60">
              {page._count.elements} elements
            </div>
          </Link>
        ))}

        {pages.length === 0 && !isCreating && (
          <div className="text-center py-8 text-sm text-muted-foreground">
            No pages yet.
            <br />
            <button
              onClick={() => setIsCreating(true)}
              className="mt-2 text-primary hover:underline"
            >
              Create your first page
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
