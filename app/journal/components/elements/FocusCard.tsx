'use client'

import type { JournalElement } from '@/types/journal'
import { Timer, Clock, Target } from 'lucide-react'

interface FocusCardProps {
  element: JournalElement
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

  return (
    <div className="w-full h-full p-3.5 bg-card/90 dark:bg-card/80 backdrop-blur-xs rounded-xl border border-border/80 shadow-resting flex flex-col justify-between select-none overflow-hidden transition-shadow hover:shadow-hover">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5">
          <div className="w-6 h-6 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <Timer size={14} />
          </div>
          <span className="text-[11px] md:text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            Focus Session
          </span>
        </div>
      </div>
      <div className="font-display font-medium text-sm text-foreground line-clamp-2 leading-snug">
        {name}
      </div>
      {content.goalName && (
        <div className="mt-1.5 flex items-center gap-1.5 text-[10px] md:text-sm text-muted-foreground">
          <Target size={10} className={content.goalColor ? `text-[${content.goalColor}]` : 'text-primary'} />
          <span className="truncate max-w-[120px]">{content.goalName}</span>
        </div>
      )}
      <div className="mt-2 text-[10px] md:text-sm text-muted-foreground flex items-center gap-1.5 opacity-70">
        <Clock size={11} className="text-blue-500/70" />
        <span>{content.duration ? `${content.duration} min deep work` : 'Focus block'}</span>
      </div>
    </div>
  )
}
