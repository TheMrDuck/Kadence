'use client'

import { useState, useEffect } from 'react'
import { X, Search } from 'lucide-react'

interface EntityPickerProps {
  type: 'goal' | 'habit' | 'todo' | 'focus'
  onSelect: (id: string, displayName: string) => void
  onClose: () => void
}

export default function EntityPicker({ type, onSelect, onClose }: EntityPickerProps) {
  const [entities, setEntities] = useState<{ id: string; title?: string; name?: string }[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchEntities = async () => {
      const endpoints = {
        goal: '/api/journal/cards/goals',
        habit: '/api/journal/cards/habits',
        todo: '/api/journal/cards/todos',
        focus: '/api/journal/cards/sessions',
      }

      try {
        const res = await fetch(endpoints[type])
        if (res.ok) {
          const { data } = await res.json()
          setEntities(data)
        }
      } finally {
        setLoading(false)
      }
    }

    fetchEntities()
  }, [type])

  const filtered = entities.filter(e => {
    const name = e.title || e.name || ''
    return name.toLowerCase().includes(search.toLowerCase())
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="bg-card rounded-lg shadow-lg p-4 w-80 max-h-96 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-medium capitalize">Select {type}</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative mb-3">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-2 bg-background border border-border rounded-lg text-sm"
            autoFocus
          />
        </div>

        <div className="overflow-y-auto max-h-48 space-y-1">
          {loading ? (
            <div className="text-center text-muted-foreground py-4">Loading...</div>
          ) : filtered.length === 0 ? (
            <div className="text-center text-muted-foreground py-4">No {type}s found</div>
          ) : (
            filtered.map((entity) => (
              <button
                key={entity.id}
                onClick={() => onSelect(entity.id, entity.title || entity.name || 'Untitled')}
                className="w-full text-left px-3 py-2 hover:bg-muted rounded-lg text-sm truncate"
              >
                {entity.title || entity.name || 'Untitled'}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
