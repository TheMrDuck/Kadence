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
    <div className="notebook-two-page-grid pb-12">
        {/* ── LEFT PAGE (Verso): Journal Index & New Entry ── */}
        <div className="notebook-page-verso space-y-6">
          <div className="journal-page-header">
            <p className="type-overline mb-1">Chapter</p>
            <h1 className="journal-page-date">Journal</h1>
            <p className="journal-page-entry-line">
              Your freehand pages. Drawings, notes, and cards.
            </p>
          </div>

          {/* Quick Create New Page Card */}
          <Link
            href="/journal/new"
            className="journal-card p-6 border-dashed border-2 border-border/80 hover:border-primary/60 transition-all flex flex-col items-center justify-center gap-3 text-muted-foreground hover:text-primary group paper-grain"
          >
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
              <Plus size={20} />
            </div>
            <div className="text-center">
              <span className="text-base font-serif italic block font-medium">Create New Page</span>
              <span className="text-xs text-muted-foreground font-mono">Open an untethered canvas</span>
            </div>
          </Link>

          <div className="journal-card p-5 paper-grain space-y-2">
            <div className="chapter-header mb-1">
              <span className="chapter-number">§ Archive</span>
              <span className="chapter-title">Living Notebook</span>
            </div>
            <p className="text-sm text-foreground/80 leading-relaxed font-body">
              Each journal entry preserves your freeform handwriting, ink drawings, and thought sketches. Browse your archives on the facing page.
            </p>
          </div>
        </div>

        {/* ── RIGHT PAGE (Recto): Saved Pages Collection ── */}
        <div className="notebook-page-recto space-y-6">
          <div className="chapter-header mb-2">
            <span className="chapter-number">§ Entries</span>
            <span className="chapter-title">{pages.length} {pages.length === 1 ? 'Page' : 'Pages'} Saved</span>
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
          </div>

          {pages.length === 0 && (
            <div className="text-center py-12 text-muted-foreground journal-card p-8">
              <p className="mb-2 font-serif italic text-base">No journal pages written yet.</p>
              <Link href="/journal/new" className="text-primary hover:underline text-sm font-mono">
                Start your first page →
              </Link>
            </div>
          )}
        </div>
    </div>
  )
}
