'use client'

import type { JournalElement } from '@/types/journal'
import { Target, CheckCircle, Clock, Calendar } from 'lucide-react'

interface GoalCardProps {
  element: JournalElement
}

export default function GoalCard({ element }: GoalCardProps) {
  const content = element.content as { type: 'goal'; sourceId: string; displayName: string }

  return (
    <div className="journal-card p-3 h-full flex flex-col">
      <div className="flex items-center gap-2 mb-2">
        <Target className="w-4 h-4 text-primary" />
        <span className="text-xs text-muted-foreground uppercase tracking-wider">Goal</span>
      </div>
      <div className="font-medium text-sm flex-1">{content.displayName}</div>
    </div>
  )
}
