'use client'

import type { JournalElement } from '@/types/journal'
import { CheckSquare, ListTodo } from 'lucide-react'

interface TodoCardProps {
  element: JournalElement
}

export default function TodoCard({ element }: TodoCardProps) {
  const content = element.content as { type: 'todo'; sourceId: string; displayName: string }
  const name = content?.displayName || 'Task'

  return (
    <div className="w-full h-full p-3.5 bg-card/90 dark:bg-card/80 backdrop-blur-xs rounded-xl border border-border/80 shadow-resting flex flex-col justify-between select-none overflow-hidden transition-shadow hover:shadow-hover">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5">
          <div className="w-6 h-6 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckSquare size={14} />
          </div>
          <span className="text-[11px] md:text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Todo</span>
        </div>
      </div>
      <div className="font-display font-medium text-sm text-foreground line-clamp-2 leading-snug">
        {name}
      </div>
      <div className="mt-2 text-[10px] md:text-sm text-muted-foreground flex items-center gap-1 opacity-70">
        <ListTodo size={11} className="text-emerald-500/70" />
        <span>Action Item</span>
      </div>
    </div>
  )
}
