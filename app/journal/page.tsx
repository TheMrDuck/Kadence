import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getUserIdFromCookies } from '@/lib/auth'
import Link from 'next/link'
import { FileText, Calendar, Plus } from 'lucide-react'
import NotebookFolio from '@/components/NotebookFolio'

export const dynamic = 'force-dynamic'

export default async function JournalPage() {
  const { userId, authenticated } = await getUserIdFromCookies()

  if (!authenticated || !userId) {
    redirect('/login')
  }

  const pages = await prisma.journalPage.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    include: { _count: { select: { elements: true } } },
  })

  return (
    <NotebookFolio>
      <div className="max-w-3xl mx-auto py-4">
        {/* Journal Page Header */}
        <div className="journal-page-header mb-8">
          <p className="type-overline mb-1">Chapter</p>
          <h1 className="journal-page-date">Journal</h1>
          <p className="journal-page-entry-line">
            Your freehand pages. Drawings, notes, and cards.
          </p>
        </div>

        {/* Pages Grid */}
        <div className="grid gap-4 sm:grid-cols-2">
          {pages.map((page) => (
            <Link
              key={page.id}
              href={`/journal/${page.id}`}
              className="journal-card p-4 hover:shadow-hover transition-shadow"
            >
              <div className="flex items-center gap-2 mb-2">
                {page.type === 'daily' ? <Calendar size={16} /> : <FileText size={16} />}
                <h3 className="font-display text-sm font-medium">
                  {page.title || 'Untitled'}
                </h3>
              </div>
              {page.pageDate && (
                <p className="text-xs text-muted-foreground mb-1">
                  {new Date(page.pageDate).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                {page._count.elements} elements
              </p>
            </Link>
          ))}

          {/* Create new page */}
          <Link
            href="/journal/new"
            className="journal-card p-4 border-dashed border border-border/80 hover:border-primary/60 transition-colors flex items-center justify-center gap-2 text-muted-foreground hover:text-primary"
          >
            <Plus size={16} />
            <span className="text-sm font-serif italic">New Page</span>
          </Link>
        </div>

        {pages.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p className="mb-2 font-serif italic">No journal pages yet.</p>
            <Link href="/journal/new" className="text-primary hover:underline">
              Create your first page
            </Link>
          </div>
        )}
      </div>
    </NotebookFolio>
  )
}
