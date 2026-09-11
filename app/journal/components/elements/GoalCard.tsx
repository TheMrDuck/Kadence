'use client'

import type { JournalElement } from '@/types/journal'
import { Target, CheckCircle2 } from 'lucide-react'

interface GoalCardProps {
  element: JournalElement
}

export default function GoalCard({ element }: GoalCardProps) {
  const content = element.content as { type: 'goal'; sourceId: string; displayName: string }
  const name = content?.displayName || 'Goal'

  return (
    <div className="w-full h-full p-3.5 bg-card/90 dark:bg-card/80 backdrop-blur-xs rounded-xl border border-border/80 shadow-resting flex flex-col justify-between select-none overflow-hidden transition-shadow hover:shadow-hover">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5">
          <div className="w-6 h-6 rounded-md bg-primary/10 text-primary flex items-center justify-center">
            <Target size={14} />
          </div>
          <span className="text-[11px] md:text-xs font-semibold text-primary uppercase tracking-wider">Goal</span>
        </div>
      </div>
      <div className="font-display font-medium text-sm text-foreground line-clamp-2 leading-snug">
        {name}
      </div>
      <div className="mt-2 text-[10px] md:text-sm text-muted-foreground flex items-center gap-1 opacity-70">
        <CheckCircle2 size={11} className="text-primary/70" />
        <span>Connected to Goals</span>
      </div>
    </div>
  )
}
