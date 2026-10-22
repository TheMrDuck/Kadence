'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Plus, FileText, Calendar, Trash2, Edit2, Check, X, PanelLeft, PanelLeftClose } from 'lucide-react'
import { toast } from 'sonner'
import { DrawablyButton } from 'drawably/react'

export interface PageSummary {
  id: string
  title: string | null
  pageDate: string | null
  type: string
  _count: { elements: number }
  updatedAt: string
}

interface JournalPageSelectorProps {
  pages: PageSummary[]
  currentPageId?: string
  onPageCreated?: (page: PageSummary) => void
  onPageDeleted?: (pageId: string) => void
  onPageUpdated?: (pageId: string, title: string) => void
}

export default function JournalPageSelector({
  pages: initialPages,
  currentPageId,
  onPageCreated,
  onPageDeleted,
  onPageUpdated,
}: JournalPageSelectorProps) {
  const router = useRouter()
  const [pages, setPages] = useState<PageSummary[]>(initialPages)
  const [isCreating, setIsCreating] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newType, setNewType] = useState<'freeform' | 'daily'>('freeform')
  const [editingPageId, setEditingPageId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [isOpenMobile, setIsOpenMobile] = useState(false)

  // Sync if props update
  useEffect(() => {
    setPages(initialPages)
  }, [initialPages])

  const handleCreate = async () => {
    if (!newTitle.trim() && newType === 'freeform') {
      toast.error('Please enter a title')
      return
    }

    try {
      const todayDate = new Date().toISOString().split('T')[0]
      const res = await fetch('/api/journal/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle.trim() || (newType === 'daily' ? 'Daily Page' : 'Untitled Page'),
          type: newType,
          pageDate: newType === 'daily' ? todayDate : undefined,
        }),
      })

      if (res.ok) {
        const json = await res.json()
        const newPage = {
          ...json.data,
          _count: { elements: 0 },
        }
        setPages((prev) => [newPage, ...prev])
        setIsCreating(false)
        setNewTitle('')
        toast.success('Page created')
        onPageCreated?.(newPage)
        router.push(`/journal/${newPage.id}`)
      } else {
        toast.error('Failed to create page')
      }
    } catch {
      toast.error('Network error creating page')
    }
  }

  const handleRename = async (pageId: string) => {
    if (!editingTitle.trim()) {
      setEditingPageId(null)
      return
    }

    try {
      const res = await fetch(`/api/journal/pages/${pageId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: editingTitle.trim() }),
      })

      if (res.ok) {
        setPages((prev) =>
          prev.map((p) => (p.id === pageId ? { ...p, title: editingTitle.trim() } : p))
        )
        setEditingPageId(null)
        toast.success('Page renamed')
        onPageUpdated?.(pageId, editingTitle.trim())
      } else {
        toast.error('Failed to rename page')
      }
    } catch {
      toast.error('Failed to rename page')
    }
  }

  const handleDelete = async (pageId: string) => {
    try {
      const res = await fetch(`/api/journal/pages/${pageId}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        setPages((prev) => prev.filter((p) => p.id !== pageId))
        setDeleteConfirmId(null)
        toast.success('Page deleted')
        onPageDeleted?.(pageId)

        if (currentPageId === pageId) {
          const remaining = pages.filter((p) => p.id !== pageId)
          if (remaining.length > 0) {
            router.push(`/journal/${remaining[0].id}`)
          } else {
            router.push('/journal')
          }
        }
      } else {
        toast.error('Failed to delete page')
      }
    } catch {
      toast.error('Network error deleting page')
    }
  }

  return (
    <>
      {/* Mobile Drawer Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpenMobile((prev) => !prev)}
        className="md:hidden fixed top-3.5 left-3.5 z-40 p-2.5 rounded-xl bg-card/90 border border-border shadow-resting text-foreground backdrop-blur-xs flex items-center justify-center"
        aria-label="Toggle Pages Menu"
      >
        {isOpenMobile ? <PanelLeftClose size={18} /> : <PanelLeft size={18} />}
      </button>

      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-scrim/40 backdrop-blur-xs"
          onClick={() => setIsOpenMobile(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed md:relative top-0 bottom-0 left-0 z-40 md:z-10 w-72 md:w-64 border-r border-border bg-card/95 backdrop-blur-md p-4 flex flex-col h-full transition-transform duration-200 ease-out ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between mb-3 pt-2 md:pt-0">
          <div className="flex items-center gap-2">
            <h2 className="font-display font-semibold text-base text-foreground">Pages</h2>
            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-mono">
              {pages.length}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                setIsCreating(true)
                setNewTitle('')
              }}
              className="p-2 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary transition-colors flex items-center gap-1 text-xs font-semibold"
              aria-label="New page"
              title="Create new page"
            >
              <Plus size={15} />
              <span>New</span>
            </button>
            <button
              onClick={() => setIsOpenMobile(false)}
              className="md:hidden p-2 rounded-lg hover:bg-muted text-muted-foreground"
              aria-label="Close menu"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Inline Create Page Box */}
        {isCreating && (
          <div className="mb-3 p-3 bg-muted/60 border border-border/80 rounded-xl space-y-2.5 animate-fade-in">
            <div className="flex gap-1 bg-background/60 p-1 rounded-lg border border-border/50 text-xs">
              <button
                type="button"
                onClick={() => setNewType('freeform')}
                className={`flex-1 py-1 rounded-md font-medium transition-colors ${
                  newType === 'freeform'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Freeform
              </button>
              <button
                type="button"
                onClick={() => setNewType('daily')}
                className={`flex-1 py-1 rounded-md font-medium transition-colors ${
                  newType === 'daily'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Daily
              </button>
            </div>

            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={newType === 'daily' ? 'Today / Daily Notes...' : 'Page Title...'}
              className="w-full px-3 py-1.5 text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreate()
                if (e.key === 'Escape') setIsCreating(false)
              }}
              aria-label="Page title"
            />

            <div className="flex gap-2">
              <DrawablyButton
                variant="solid"
                onClick={handleCreate}
                className="text-xs px-3 py-1 flex-1 cursor-pointer"
              >
                Create
              </DrawablyButton>
              <DrawablyButton
                variant="outline"
                tone="neutral"
                onClick={() => setIsCreating(false)}
                className="text-xs px-3 py-1 flex-1 cursor-pointer"
              >
                Cancel
              </DrawablyButton>
            </div>
          </div>
        )}

        {/* Pages List */}
        <div className="flex-1 overflow-y-auto space-y-1 pr-1">
          {pages.map((page) => {
            const isCurrent = currentPageId === page.id
            const isEditing = editingPageId === page.id

            return (
              <div
                key={page.id}
                className={`group relative rounded-xl transition-colors ${
                  isCurrent
                    ? 'bg-primary/10 border border-primary/25 shadow-xs'
                    : 'hover:bg-muted/60 border border-transparent'
                }`}
              >
                {isEditing ? (
                  <div className="p-2 flex items-center gap-1">
                    <input
                      type="text"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      className="flex-1 px-2 py-1 text-xs bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRename(page.id)
                        if (e.key === 'Escape') setEditingPageId(null)
                      }}
                      aria-label="Edit page title"
                    />
                    <button
                      onClick={() => handleRename(page.id)}
                      className="p-1 text-primary hover:bg-primary/10 rounded"
                      aria-label="Save title"
                    >
                      <Check size={14} />
                    </button>
                    <button
                      onClick={() => setEditingPageId(null)}
                      className="p-1 text-muted-foreground hover:bg-muted rounded"
                      aria-label="Cancel rename"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between p-2.5">
                    <Link
                      href={`/journal/${page.id}`}
                      onClick={() => setIsOpenMobile(false)}
                      className="flex-1 min-w-0 pr-2"
                    >
                      <div className="flex items-center gap-2 mb-0.5">
                        {page.type === 'daily' ? (
                          <Calendar size={13} className="text-primary shrink-0" />
                        ) : (
                          <FileText size={13} className="text-muted-foreground shrink-0" />
                        )}
                        <span
                          className={`text-xs font-semibold truncate ${
                            isCurrent ? 'text-primary' : 'text-foreground'
                          }`}
                        >
                          {page.title || 'Untitled Page'}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground pl-5">
                        {page._count.elements} elements
                      </div>
                    </Link>

                    {/* Action buttons on hover */}
                    <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 flex items-center gap-0.5 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setEditingPageId(page.id)
                          setEditingTitle(page.title || '')
                        }}
                        className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        title="Rename page"
                        aria-label="Rename page"
                      >
                        <Edit2 size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setDeleteConfirmId(page.id)
                        }}
                        className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                        title="Delete page"
                        aria-label="Delete page"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}

          {pages.length === 0 && !isCreating && (
            <div className="text-center py-10 text-xs text-muted-foreground">
              <p>No journal pages yet.</p>
              <button
                onClick={() => setIsCreating(true)}
                className="mt-2 text-primary font-semibold hover:underline"
              >
                Create your first page
              </button>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="pt-3 border-t border-border/60 text-[11px] md:text-xs text-muted-foreground flex items-center justify-between">
          <span>Field Notes Journal</span>
          <span className="text-xs opacity-70">Shift+L: Lock</span>
        </div>
      </aside>

      {/* Page Deletion Confirmation Modal */}
      {deleteConfirmId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/50 backdrop-blur-xs animate-fade-in"
          onClick={() => setDeleteConfirmId(null)}
        >
          <div
            className="bg-card text-card-foreground border border-border rounded-2xl shadow-modal p-5 w-full max-w-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display font-semibold text-base mb-2">Delete Journal Page?</h3>
            <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
              Are you sure you want to delete this page and all its drawings and elements? This action cannot be undone.
            </p>
            <div className="flex gap-2">
              <DrawablyButton
                variant="outline"
                tone="danger"
                onClick={() => handleDelete(deleteConfirmId)}
                className="text-xs px-3 py-1 flex-1 cursor-pointer"
              >
                Delete Page
              </DrawablyButton>
              <DrawablyButton
                variant="outline"
                tone="neutral"
                onClick={() => setDeleteConfirmId(null)}
                className="text-xs px-3 py-1 flex-1 cursor-pointer"
              >
                Cancel
              </DrawablyButton>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
