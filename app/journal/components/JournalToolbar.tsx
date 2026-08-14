'use client'

import { useState } from 'react'
import { Pen, Type, StickyNote, Image, Target, Flame, CheckSquare, Timer, Lock, Unlock } from 'lucide-react'

type ToolType = 'select' | 'pen' | 'eraser' | 'text' | 'note' | 'image' | 'goal' | 'habit' | 'todo' | 'focus'

interface JournalToolbarProps {
  tool: ToolType
  onToolChange: (tool: ToolType) => void
  onUndo: () => void
  onRedo: () => void
  canUndo: boolean
  canRedo: boolean
  onResetView: () => void
  showLockToggle: boolean
  isLocked: boolean
  onLockToggle: () => void
}

export default function JournalToolbar({
  tool,
  onToolChange,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onResetView,
  showLockToggle,
  isLocked,
  onLockToggle,
}: JournalToolbarProps) {
  const tools = [
    { id: 'select' as const, icon: null, label: 'Select', shortcut: 'V' },
    { id: 'pen' as const, icon: Pen, label: 'Pen', shortcut: 'P' },
    { id: 'text' as const, icon: Type, label: 'Text', shortcut: 'T' },
    { id: 'note' as const, icon: StickyNote, label: 'Note', shortcut: 'N' },
    { id: 'image' as const, icon: Image, label: 'Image', shortcut: 'I' },
    { id: 'goal' as const, icon: Target, label: 'Goal', shortcut: 'G' },
    { id: 'habit' as const, icon: Flame, label: 'Habit', shortcut: 'H' },
    { id: 'todo' as const, icon: CheckSquare, label: 'Todo', shortcut: 'D' },
    { id: 'focus' as const, icon: Timer, label: 'Focus', shortcut: 'F' },
  ]

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-card border border-border rounded-lg shadow-lg px-2 py-1.5 flex items-center gap-1">
      {tools.map((t) => (
        <button
          key={t.id}
          onClick={() => onToolChange(t.id)}
          className={`p-2 rounded transition-colors ${
            tool === t.id
              ? 'bg-primary text-primary-foreground'
              : 'hover:bg-muted text-muted-foreground'
          }`}
          title={`${t.label} (${t.shortcut})`}
          aria-label={t.label}
        >
          {t.icon ? <t.icon size={16} /> : (
            <span className="text-xs font-medium">{t.label[0]}</span>
          )}
        </button>
      ))}

      <div className="w-px h-6 bg-border mx-1" />

      <button
        onClick={onUndo}
        disabled={!canUndo}
        className="p-2 rounded hover:bg-muted text-muted-foreground disabled:opacity-30 disabled:cursor-not-allowed"
        title="Undo (Ctrl+Z)"
        aria-label="Undo"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 10h10a5 5 0 0 1 5 5v2" />
          <path d="M3 10l5-5" />
          <path d="M3 10l5 5" />
        </svg>
      </button>

      <button
        onClick={onRedo}
        disabled={!canRedo}
        className="p-2 rounded hover:bg-muted text-muted-foreground disabled:opacity-30 disabled:cursor-not-allowed"
        title="Redo (Ctrl+Shift+Z)"
        aria-label="Redo"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 10H11a5 5 0 0 0-5 5v2" />
          <path d="M21 10l-5-5" />
          <path d="M21 10l-5 5" />
        </svg>
      </button>

      <button
        onClick={onResetView}
        className="p-2 rounded hover:bg-muted text-muted-foreground"
        title="Reset View"
        aria-label="Reset View"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M15 3h6v6" />
          <path d="M9 21H3v-6" />
          <path d="M21 3l-7 7" />
          <path d="M3 21l7-7" />
        </svg>
      </button>

      {showLockToggle && (
        <>
          <div className="w-px h-6 bg-border mx-1" />
          <button
            onClick={onLockToggle}
            className={`p-2 rounded transition-colors ${
              isLocked
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-muted text-muted-foreground'
            }`}
            title={isLocked ? 'Unlock element (Shift+L)' : 'Lock element (Shift+L)'}
            aria-label={isLocked ? 'Unlock' : 'Lock'}
          >
            {isLocked ? <Unlock size={16} /> : <Lock size={16} />}
          </button>
        </>
      )}
    </div>
  )
}
