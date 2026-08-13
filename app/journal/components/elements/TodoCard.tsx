'use client'

import type { JournalElement } from '@/types/journal'
import { CheckSquare, Circle, CheckCircle } from 'lucide-react'

interface TodoCardProps {
  element: JournalElement
}

export default function TodoCard({ element }: TodoCardProps) {
  const content = element.content as { type: 'todo'; sourceId: string; displayName: string }

  return (
    <div className="journal-card p-3 h-full flex flex-col">
      <div className="flex items-center gap-2 mb-2">
        <CheckSquare className="w-4 h-4 text-green-500" />
        <span className="text-xs text-muted-foreground uppercase tracking-wider">Todo</span>
      </div>
      <div className="font-medium text-sm flex-1">{content.displayName}</div>
    </div>
  )
}
