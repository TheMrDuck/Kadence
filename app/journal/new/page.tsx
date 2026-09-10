'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { FileText, Calendar, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'

export default function NewJournalPage() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [type, setType] = useState<'freeform' | 'daily'>('freeform')
  const [pageDate, setPageDate] = useState(new Date().toISOString().split('T')[0])
  const [isCreating, setIsCreating] = useState(false)

  const handleCreate = async () => {
    setIsCreating(true)
    try {
      const res = await fetch('/api/journal/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim() || (type === 'daily' ? 'Daily Journal' : 'Creative Page'),
          type,
          pageDate: type === 'daily' ? pageDate : undefined,
        }),
      })

      if (res.ok) {
        const { data } = await res.json()
        toast.success('Journal page created')
        router.push(`/journal/${data.id}`)
      } else {
        toast.error('Failed to create page')
        setIsCreating(false)
      }
    } catch {
      toast.error('Network error creating page')
      setIsCreating(false)
    }
  }

  return (
    <div className="max-w-md mx-auto py-16 px-4">
      <Link
        href="/journal"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <ArrowLeft size={14} /> Back to Journal
      </Link>

      <div className="bg-card border border-border rounded-2xl p-6 md:p-8 shadow-resting">
        <h1 className="font-display font-semibold text-2xl text-foreground mb-1">New Journal Page</h1>
        <p className="text-xs text-muted-foreground mb-6">Create a freeform canvas or daily notebook page</p>

        <div className="space-y-5">
          {/* Page Type Selector */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-2">Page Style</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setType('freeform')}
                className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-[colors,shadow] ${
                  type === 'freeform'
                    ? 'border-primary bg-primary/10 text-primary shadow-xs'
                    : 'border-border bg-muted/30 text-muted-foreground hover:bg-muted/60'
                }`}
              >
                <FileText size={20} />
                <span className="text-xs font-semibold">Freeform Board</span>
              </button>

              <button
                type="button"
                onClick={() => setType('daily')}
                className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-[colors,shadow] ${
                  type === 'daily'
                    ? 'border-primary bg-primary/10 text-primary shadow-xs'
                    : 'border-border bg-muted/30 text-muted-foreground hover:bg-muted/60'
                }`}
              >
                <Calendar size={20} />
                <span className="text-xs font-semibold">Daily Entry</span>
              </button>
            </div>
          </div>

          {/* Title Input */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1.5">
              Title (optional)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={type === 'daily' ? "Today's Reflections..." : 'My Thoughts & Doodles...'}
              className="w-full px-3.5 py-2.5 bg-muted/60 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreate()
              }}
            />
          </div>

          {/* Date Picker if Daily */}
          {type === 'daily' && (
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">Entry Date</label>
              <input
                type="date"
                value={pageDate}
                onChange={(e) => setPageDate(e.target.value)}
                className="w-full px-3.5 py-2 bg-muted/60 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
              />
            </div>
          )}

          <button
            onClick={handleCreate}
            disabled={isCreating}
            className="w-full py-3 bg-primary text-primary-foreground font-bold rounded-xl hover:bg-primary/90 disabled:opacity-50 transition-[colors,transform] active:scale-98 shadow-resting text-sm"
          >
            {isCreating ? 'Creating Page...' : 'Create Page'}
          </button>
        </div>
      </div>
    </div>
  )
}
