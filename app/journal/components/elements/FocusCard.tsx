'use client'

import { useEffect, useState } from 'react'
import type { JournalElement } from '@/types/journal'
import { Timer, Clock, Target, CheckSquare, StickyNote } from 'lucide-react'

interface FocusCardProps {
  element: JournalElement
}

interface SessionDetails {
  id: string
  durationMinutes: number
  note: string | null
  goalName: string | null
  taskTitle: string | null
}

export default function FocusCard({ element }: FocusCardProps) {
  const content = element.content as {
    type: 'focus-session'
    sourceId: string
    displayName: string
    duration?: number
    goalId?: string
    goalName?: string
    goalColor?: string
  }
  const name = content?.displayName || 'Focus Session'

  const [details, setDetails] = useState<SessionDetails | null>(null)

  useEffect(() => {
    if (!content?.sourceId) return
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch('/api/journal/cards/sessions')
        if (!res.ok) return
        const json = await res.json()
        const session = (json.data || []).find(
          (s: { id: string }) => s.id === content.sourceId
        )
        if (!cancelled && session) {
          setDetails({
            id: session.id,
            durationMinutes: session.durationMinutes,
            note: session.note || null,
            goalName: session.goal?.name || session.dailyBlock?.goal?.name || null,
            taskTitle: session.todo?.title || null,
          })
        }
      } catch {
        // Card renders with embedded content only
      }
    })()
    return () => {
      cancelled = true
    }
  }, [content?.sourceId])

  return (
    <div className="w-full h-full p-3.5 bg-card/90 dark:bg-card/80 backdrop-blur-xs rounded-xl border border-border/80 shadow-resting flex flex-col justify-between select-none overflow-hidden transition-shadow hover:shadow-hover">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5">
          <div className="w-6 h-6 rounded-md bg-gold/10 text-gold flex items-center justify-center">
            <Timer size={14} />
          </div>
          <span className="text-[11px] md:text-xs font-semibold text-gold tracking-wide">
            Focus Session
          </span>
        </div>
      </div>
      <div className="font-display font-medium text-sm text-foreground line-clamp-2 leading-snug">
        {name}
      </div>
      {(content.goalName || details?.goalName) && (
        <div className="mt-1.5 flex items-center gap-1.5 text-[10px] md:text-sm text-muted-foreground">
          <Target size={10} className="text-primary" />
          <span className="truncate max-w-[120px]">
            {content.goalName || details?.goalName}
          </span>
        </div>
      )}
      {details?.taskTitle && (
        <div className="mt-1 flex items-center gap-1.5 text-[10px] md:text-sm text-muted-foreground">
          <CheckSquare size={10} className="text-emerald-500" />
          <span className="truncate max-w-[140px]">{details.taskTitle}</span>
        </div>
      )}
      {details?.note && (
        <div className="mt-1 flex items-center gap-1.5 text-[10px] md:text-sm text-muted-foreground/80">
          <StickyNote size={10} className="text-ochre" />
          <span className="truncate">{details.note}</span>
        </div>
      )}
      <div className="mt-2 text-[10px] md:text-sm text-muted-foreground flex items-center gap-1.5 opacity-70">
        <Clock size={11} className="text-gold/70" />
        <span>{content.duration ? `${content.duration} min deep work` : 'Focus block'}</span>
      </div>
    </div>
  )
}
