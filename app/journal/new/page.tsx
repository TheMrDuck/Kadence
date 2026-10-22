'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { FileText, Calendar, ArrowLeft, PenTool } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import { DrawablyButton, DrawablyInput } from 'drawably/react'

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
    <div className="max-w-xl mx-auto py-8 px-4">
      <Link
        href="/journal"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <ArrowLeft size={14} /> Back to Journal
      </Link>

      <div className="journal-page-header mb-8">
        <p className="type-overline mb-1">New Chapter</p>
        <h1 className="journal-page-date">New Journal Page</h1>
        <p className="journal-page-entry-line">
          Create a fresh page in your living journal. Choose between a freeform canvas or a daily reflection entry.
        </p>
      </div>

      <div className="space-y-6">
        {/* Page Type Selector */}
        <div>
          <label className="block text-xs font-semibold text-foreground mb-2.5">
            Page Style
          </label>
          <div className="grid grid-cols-2 gap-3">
            <DrawablyButton
              variant={type === 'freeform' ? 'solid' : 'outline'}
              tone={type === 'freeform' ? undefined : 'neutral'}
              onClick={() => setType('freeform')}
              className="p-4 flex flex-col items-center justify-center gap-2 cursor-pointer w-full text-center"
            >
              <FileText size={20} />
              <span className="text-xs font-semibold">Freeform Board</span>
            </DrawablyButton>

            <DrawablyButton
              variant={type === 'daily' ? 'solid' : 'outline'}
              tone={type === 'daily' ? undefined : 'neutral'}
              onClick={() => setType('daily')}
              className="p-4 flex flex-col items-center justify-center gap-2 cursor-pointer w-full text-center"
            >
              <Calendar size={20} />
              <span className="text-xs font-semibold">Daily Entry</span>
            </DrawablyButton>
          </div>
        </div>

        {/* Title Input */}
        <div>
          <label htmlFor="entry-title" className="block text-xs font-semibold text-foreground mb-1.5">
            Title (optional)
          </label>
          <DrawablyInput
            id="entry-title"
            value={title}
            onChange={(e: any) => setTitle(e.target.value)}
            placeholder={type === 'daily' ? "Today's Reflections..." : 'My Thoughts & Doodles...'}
            className="w-full"
            autoFocus
            onKeyDown={(e: any) => {
              if (e.key === 'Enter') handleCreate()
            }}
          />
        </div>

        {/* Date Picker if Daily */}
        {type === 'daily' && (
          <div>
            <label htmlFor="entry-date" className="block text-xs font-semibold text-foreground mb-1.5">
              Entry Date
            </label>
            <DrawablyInput
              id="entry-date"
              type="date"
              value={pageDate}
              onChange={(e: any) => setPageDate(e.target.value)}
              className="w-full"
            />
          </div>
        )}

        {/* Action Button */}
        <div className="pt-2">
          <DrawablyButton
            variant="solid"
            onClick={handleCreate}
            disabled={isCreating}
            className="w-full py-3 text-sm font-semibold cursor-pointer"
          >
            <span className="flex items-center justify-center gap-2">
              <PenTool size={16} />
              {isCreating ? 'Creating Page...' : 'Create Page'}
            </span>
          </DrawablyButton>
        </div>
      </div>
    </div>
  )
}
