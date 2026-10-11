'use client'

import { useState } from 'react'
import {
  MousePointer,
  Pen,
  Eraser,
  Type,
  StickyNote,
  Image as ImageIcon,
  Target,
  Flame,
  CheckSquare,
  Timer,
  Undo2,
  Redo2,
  RotateCcw,
  Lock,
  Unlock,
  Trash2,
  ChevronDown,
} from 'lucide-react'
import type { JournalTool } from '../hooks/useJournalCanvas'

export const INK_PALETTE = [
  { id: 'sienna', label: 'Burnt Sienna', color: '#8b4513' },
  { id: 'charcoal', label: 'Charcoal Ink', color: '#241c14' },
  { id: 'verdigris', label: 'Verdigris Green', color: '#2e6f5e' },
  { id: 'ochre', label: 'Ochre Gold', color: '#b8860b' },
  { id: 'madder', label: 'Madder Red', color: '#9b2c2c' },
  { id: 'indigo', label: 'Indigo Ink', color: '#2b3a67' },
]

export const PEN_SIZES = [
  { id: 'fine', label: 'Fine', width: 2 },
  { id: 'medium', label: 'Medium', width: 4 },
  { id: 'bold', label: 'Bold', width: 8 },
]

interface JournalToolbarProps {
  tool: JournalTool
  onToolChange: (tool: JournalTool) => void
  penColor: string
  onPenColorChange: (color: string) => void
  penWidth: number
  onPenWidthChange: (width: number) => void
  onUndo: () => void
  onRedo: () => void
  canUndo: boolean
  canRedo: boolean
  onResetView: () => void
  showElementActions: boolean
  isLocked: boolean
  onLockToggle: () => void
  onDeleteElement: () => void
}

export default function JournalToolbar({
  tool,
  onToolChange,
  penColor,
  onPenColorChange,
  penWidth,
  onPenWidthChange,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onResetView,
  showElementActions,
  isLocked,
  onLockToggle,
  onDeleteElement,
}: JournalToolbarProps) {
  const [showPenMenu, setShowPenMenu] = useState(false)

  const tools: { id: JournalTool; icon: any; label: string; shortcut: string }[] = [
    { id: 'select', icon: MousePointer, label: 'Select', shortcut: 'V' },
    { id: 'pen', icon: Pen, label: 'Pen', shortcut: 'P' },
    { id: 'eraser', icon: Eraser, label: 'Eraser', shortcut: 'E' },
    { id: 'text', icon: Type, label: 'Text', shortcut: 'T' },
    { id: 'note', icon: StickyNote, label: 'Sticky Note', shortcut: 'N' },
    { id: 'image', icon: ImageIcon, label: 'Image', shortcut: 'I' },
    { id: 'goal', icon: Target, label: 'Goal', shortcut: 'G' },
    { id: 'habit', icon: Flame, label: 'Habit', shortcut: 'H' },
    { id: 'todo', icon: CheckSquare, label: 'Todo', shortcut: 'D' },
    { id: 'focus', icon: Timer, label: 'Focus', shortcut: 'F' },
  ]

  return (
    <div className="fixed top-3.5 left-1/2 -translate-x-1/2 z-40 max-w-[95vw] flex flex-col items-center gap-1.5 pointer-events-none">
      {/* Main Toolbar Floating Bar */}
      <div className="pointer-events-auto bg-card/90 dark:bg-card/90 backdrop-blur-md border border-border/80 rounded-2xl shadow-hover p-1.5 flex items-center gap-1 overflow-x-auto max-w-full no-scrollbar">
        {/* Creation Tools */}
        <div className="flex items-center gap-0.5 shrink-0">
          {tools.map((t) => {
            const Icon = t.icon
            const isActive = tool === t.id

            return (
              <div key={t.id} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    onToolChange(t.id)
                    if (t.id === 'pen') {
                      setShowPenMenu((prev) => !prev)
                    } else {
                      setShowPenMenu(false)
                    }
                  }}
                  className={`relative p-2 rounded-xl transition-[colors,transform] flex items-center justify-center ${
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-xs scale-105'
                      : 'hover:bg-muted text-muted-foreground hover:text-foreground'
                  }`}
                  title={`${t.label} (${t.shortcut})`}
                  aria-label={t.label}
                >
                  <Icon size={16} />
                  {t.id === 'pen' && isActive && (
                    <span
                      className="absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full border border-card"
                      style={{ backgroundColor: penColor }}
                    />
                  )}
                </button>
              </div>
            )
          })}
        </div>

        {/* Divider */}
        <div className="w-px h-6 bg-border/80 mx-1 shrink-0" />

        {/* History Controls */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="p-2 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:pointer-events-none transition-colors"
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            <Undo2 size={16} />
          </button>

          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            className="p-2 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:pointer-events-none transition-colors"
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
          >
            <Redo2 size={16} />
          </button>

          <button
            type="button"
            onClick={onResetView}
            className="p-2 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            title="Reset Zoom & Pan"
            aria-label="Reset View"
          >
            <RotateCcw size={16} />
          </button>
        </div>

        {/* Selected Element Actions (Lock / Delete) */}
        {showElementActions && (
          <>
            <div className="w-px h-6 bg-border/80 mx-1 shrink-0" />
            <div className="flex items-center gap-0.5 shrink-0 animate-fade-in">
              <button
                type="button"
                onClick={onLockToggle}
                className={`p-2 rounded-xl transition-colors ${
                  isLocked
                    ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                    : 'hover:bg-muted text-muted-foreground hover:text-foreground'
                }`}
                title={isLocked ? 'Unlock Element (Shift+L)' : 'Lock Element (Shift+L)'}
                aria-label={isLocked ? 'Unlock' : 'Lock'}
              >
                {isLocked ? <Lock size={16} /> : <Unlock size={16} />}
              </button>

              <button
                type="button"
                onClick={onDeleteElement}
                disabled={isLocked}
                className="p-2 rounded-xl hover:bg-destructive/10 text-muted-foreground hover:text-destructive disabled:opacity-30 disabled:pointer-events-none transition-colors"
                title="Delete Selected (Del)"
                aria-label="Delete"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </>
        )}
      </div>

      {/* Secondary Pen Palette Drawer (when Pen is active) */}
      {tool === 'pen' && (
        <div
          data-testid="pen-palette-drawer"
          role="toolbar"
          aria-label="Pen color and stroke options"
          className="pointer-events-auto bg-card/95 dark:bg-card/95 backdrop-blur-md border border-border/80 rounded-2xl shadow-resting px-3 py-2 flex items-center gap-3 animate-fade-in"
        >
          {/* Colors */}
          <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Ink colors">
            {INK_PALETTE.map((ink) => (
              <button
                key={ink.id}
                type="button"
                data-testid={`pen-color-${ink.id}`}
                data-color={ink.color}
                onClick={() => onPenColorChange(ink.color)}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-muted/40 transition-colors cursor-pointer"
                title={ink.label}
                aria-label={`Select color ${ink.label}`}
                aria-pressed={penColor === ink.color}
              >
                <span
                  className={`w-5 h-5 rounded-full transition-transform ${
                    penColor === ink.color
                      ? 'ring-2 ring-primary ring-offset-2 ring-offset-background scale-110 shadow-xs'
                      : 'opacity-85 hover:opacity-100 hover:scale-105'
                  }`}
                  style={{ backgroundColor: ink.color }}
                />
              </button>
            ))}
          </div>

          <div className="w-px h-4 bg-border/80" />

          {/* Stroke Widths */}
          <div className="flex items-center gap-1" role="radiogroup" aria-label="Stroke sizes">
            {PEN_SIZES.map((size) => (
              <button
                key={size.id}
                type="button"
                data-testid={`pen-size-${size.id}`}
                onClick={() => onPenWidthChange(size.width)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  penWidth === size.width
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
                title={`${size.label} stroke (${size.width}px)`}
                aria-label={`${size.label} stroke (${size.width}px)`}
                aria-pressed={penWidth === size.width}
              >
                {size.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
