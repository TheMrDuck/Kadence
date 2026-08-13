'use client'

import type { JournalElement } from '@/types/journal'
import { Timer, Clock } from 'lucide-react'

interface FocusCardProps {
  element: JournalElement
}

export default function FocusCard({ element }: FocusCardProps) {
  const content = element.content as { type: 'focus-session'; sourceId: string; displayName: string; duration?: number }

  return (
    <div className="journal-card p-3 h-full flex flex-col">
      <div className="flex items-center gap-2 mb-2">
        <Timer className="w-4 h-4 text-blue-500" />
        <span className="text-xs text-muted-foreground uppercase tracking-wider">Focus Session</span>
      </div>
      <div className="font-medium text-sm flex-1">{content.displayName}</div>
      {content.duration && (
        <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {content.duration} min
        </div>
      )}
    </div>
  )
}
