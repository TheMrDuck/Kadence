'use client'

import type { JournalElement } from '@/types/journal'
import { Flame, Sparkles } from 'lucide-react'

interface HabitCardProps {
  element: JournalElement
}

export default function HabitCard({ element }: HabitCardProps) {
  const content = element.content as { type: 'habit'; sourceId: string; displayName: string }
  const name = content?.displayName || 'Habit'

  return (
    <div className="w-full h-full p-3.5 bg-card/90 dark:bg-card/80 backdrop-blur-xs rounded-xl border border-border/80 shadow-resting flex flex-col justify-between select-none overflow-hidden transition-shadow hover:shadow-hover">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5">
          <div className="w-6 h-6 rounded-md bg-orange-500/10 text-orange-500 flex items-center justify-center">
            <Flame size={14} />
          </div>
          <span className="text-[11px] md:text-xs font-semibold text-orange-600 dark:text-orange-400 uppercase tracking-wider">Habit</span>
        </div>
      </div>
      <div className="font-display font-medium text-sm text-foreground line-clamp-2 leading-snug">
        {name}
      </div>
      <div className="mt-2 text-[10px] md:text-sm text-muted-foreground flex items-center gap-1 opacity-70">
        <Sparkles size={11} className="text-orange-500/70" />
        <span>Daily Routine</span>
      </div>
    </div>
  )
}
