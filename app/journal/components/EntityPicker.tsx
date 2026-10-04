'use client'

import { useState, useEffect } from 'react'
import { X, Search, Target, Flame, CheckSquare, Timer, Loader2 } from 'lucide-react'

interface EntityPickerProps {
  type: 'goal' | 'habit' | 'todo' | 'focus'
  onSelect: (id: string, displayName: string, extra?: { duration?: number; goalName?: string; goalId?: string; goalColor?: string }) => void
  onClose: () => void
}

const TYPE_CONFIG = {
  goal: { title: 'Link Goal', icon: Target, endpoint: '/api/journal/cards/goals', color: 'text-primary' },
  habit: { title: 'Link Habit', icon: Flame, endpoint: '/api/journal/cards/habits', color: 'text-orange-500' },
  todo: { title: 'Link Todo', icon: CheckSquare, endpoint: '/api/journal/cards/todos', color: 'text-emerald-500' },
  focus: { title: 'Link Focus Session', icon: Timer, endpoint: '/api/journal/cards/sessions', color: 'text-blue-500' },
}

export default function EntityPicker({ type, onSelect, onClose }: EntityPickerProps) {
  const [entities, setEntities] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const config = TYPE_CONFIG[type] || TYPE_CONFIG.goal
  const Icon = config.icon

  useEffect(() => {
    let isMounted = true
    const fetchEntities = async () => {
      setLoading(true)
      try {
        const res = await fetch(config.endpoint)
        if (res.ok) {
          const json = await res.json()
          if (isMounted) {
            setEntities(json.data || [])
          }
        }
      } catch {
        // Failed to load entities - handled by empty state
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    fetchEntities()
    return () => {
      isMounted = false
    }
  }, [config.endpoint])

  // Handle escape key in capture phase
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [onClose])

  const filtered = entities.filter((e) => {
    const haystack = [
      e.title,
      e.name,
      e.todo?.title,
      e.note,
      type === 'focus' ? `Session (${e.durationMinutes || 25}m)` : '',
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return haystack.includes(search.toLowerCase())
  })

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/50 backdrop-blur-xs animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-card text-card-foreground border border-border rounded-2xl shadow-modal p-5 w-full max-w-md max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className={`p-2 rounded-lg bg-muted ${config.color}`}>
              <Icon size={18} />
            </div>
            <div>
              <h3 className="font-display font-semibold text-base">{config.title}</h3>
              <p className="text-xs text-muted-foreground">Select an item to place on your journal canvas</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder={`Search ${type}s...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-muted/60 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            autoFocus
            aria-label="Search"
          />
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto min-h-[150px] max-h-[300px] space-y-1.5 pr-1">
          {loading ? (
            <div className="h-32 flex flex-col items-center justify-center text-muted-foreground gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span className="text-xs">Loading items...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="h-32 flex flex-col items-center justify-center text-muted-foreground text-center p-4">
              <p className="text-sm font-medium">No items found</p>
              <p className="text-xs mt-1 opacity-70">
                {search ? 'Try another search query.' : `You haven't created any ${type}s yet.`}
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const isFocus = type === 'focus'
              const focusDuration = item.durationMinutes
              const focusTaskTitle = item.todo?.title || null
              const focusNote = typeof item.note === 'string' && item.note.trim() ? item.note.trim() : null
              const displayName =
                item.title ||
                item.name ||
                (isFocus
                  ? `Focus Session (${focusDuration || 25}m)`
                  : 'Untitled Item')

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    onSelect(item.id, displayName, {
                      duration: item.durationMinutes,
                      goalName: item.goal?.name || item.dailyBlock?.goal?.name,
                      goalId: item.goal?.id || item.dailyBlock?.goal?.id,
                      goalColor: item.goal?.category || item.dailyBlock?.goal?.category,
                    })
                  }
                  className="w-full text-left p-3 rounded-xl hover:bg-muted/80 border border-transparent hover:border-border transition-colors flex items-center justify-between group"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <Icon size={16} className={`${config.color} shrink-0`} />
                    <div className="min-w-0 flex-1">
                      <span className="text-sm font-medium truncate text-foreground group-hover:text-primary transition-colors block">
                        {isFocus && focusTaskTitle ? focusTaskTitle : displayName}
                      </span>
                      {isFocus && (
                        <span className="text-xs text-muted-foreground truncate block">
                          {focusDuration || 25}m
                          {focusNote ? ` · ${focusNote}` : ''}
                        </span>
                      )}
                    </div>
                  </div>
                  {item.category && (
                    <span className="text-[11px] md:text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground shrink-0">
                      {item.category}
                    </span>
                  )}
                  {(item.goal?.name || item.dailyBlock?.goal?.name) && (
                    <span className="text-[11px] md:text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary shrink-0">
                      {item.goal?.name || item.dailyBlock.goal.name}
                    </span>
                  )}
                </button>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
