'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function NewJournalPage() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [isCreating, setIsCreating] = useState(false)

  const handleCreate = async () => {
    setIsCreating(true)
    const res = await fetch('/api/journal/pages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: title || undefined,
        type: 'freeform',
      }),
    })

    if (res.ok) {
      const { data } = await res.json()
      router.push(`/journal/${data.id}`)
    } else {
      setIsCreating(false)
    }
  }

  return (
    <div className="max-w-md mx-auto py-16 px-4">
      <h1 className="font-display text-xl mb-6">New Journal Page</h1>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-muted-foreground mb-1">
            Title (optional)
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="My thoughts..."
            className="w-full px-3 py-2 bg-card border border-border rounded-lg"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreate()
            }}
          />
        </div>

        <button
          onClick={handleCreate}
          disabled={isCreating}
          className="w-full px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
        >
          {isCreating ? 'Creating...' : 'Create Page'}
        </button>
      </div>
    </div>
  )
}
