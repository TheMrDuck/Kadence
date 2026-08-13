'use client'

import type { JournalElement } from '@/types/journal'
import { Flame, CheckCircle } from 'lucide-react'

interface HabitCardProps {
  element: JournalElement
}

export default function HabitCard({ element }: HabitCardProps) {
  const content = element.content as { type: 'habit'; sourceId: string; displayName: string }

  return (
    <div className="journal-card p-3 h-full flex flex-col">
      <div className="flex items-center gap-2 mb-2">
        <Flame className="w-4 h-4 text-orange-500" />
        <span className="text-xs text-muted-foreground uppercase tracking-wider">Habit</span>
      </div>
      <div className="font-medium text-sm flex-1">{content.displayName}</div>
    </div>
  )
}
