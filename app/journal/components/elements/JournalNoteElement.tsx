'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { toast } from 'sonner'
import type { JournalElement, NoteContent } from '@/types/journal'

// Stationery palette mapping using CSS variables defined in globals.css
const NOTE_COLOR_STYLES: Record<string, { bg: string; fg: string; border: string }> = {
  wheat: {
    bg: 'hsl(var(--note-wheat, 48 85% 86%))',
    fg: 'hsl(var(--note-wheat-fg, 38 55% 18%))',
    border: 'hsl(var(--note-wheat-fg, 38 55% 18%) / 0.15)',
  },
  cream: {
    bg: 'hsl(var(--note-cream, 45 60% 91%))',
    fg: 'hsl(var(--note-cream-fg, 35 40% 20%))',
    border: 'hsl(var(--note-cream-fg, 35 40% 20%) / 0.15)',
  },
  blush: {
    bg: 'hsl(var(--note-blush, 350 70% 90%))',
    fg: 'hsl(var(--note-blush-fg, 350 50% 20%))',
    border: 'hsl(var(--note-blush-fg, 350 50% 20%) / 0.15)',
  },
  sky: {
    bg: 'hsl(var(--note-sky, 205 65% 88%))',
    fg: 'hsl(var(--note-sky-fg, 205 55% 18%))',
    border: 'hsl(var(--note-sky-fg, 205 55% 18%) / 0.15)',
  },
  sage: {
    bg: 'hsl(var(--note-sage, 145 42% 87%))',
    fg: 'hsl(var(--note-sage-fg, 145 45% 18%))',
    border: 'hsl(var(--note-sage-fg, 145 45% 18%) / 0.15)',
  },
  orange: {
    bg: 'hsl(var(--note-orange, 25 75% 87%))',
    fg: 'hsl(var(--note-orange-fg, 20 60% 18%))',
    border: 'hsl(var(--note-orange-fg, 20 60% 18%) / 0.15)',
  },
  lavender: {
    bg: 'hsl(var(--note-lavender, 270 55% 89%))',
    fg: 'hsl(var(--note-lavender-fg, 270 50% 20%))',
    border: 'hsl(var(--note-lavender-fg, 270 50% 20%) / 0.15)',
  },
}

interface JournalNoteElementProps {
  element: JournalElement
  isSelected: boolean
  isEditing?: boolean
  onEditingChange?: (editing: boolean) => void
  onUpdate: (changes: Partial<JournalElement>) => void
}

export default function JournalNoteElement({
  element,
  isSelected,
  isEditing: externalIsEditing,
  onEditingChange,
  onUpdate,
}: JournalNoteElementProps) {
  const [internalIsEditing, setInternalIsEditing] = useState(false)
  const isEditing = externalIsEditing !== undefined ? externalIsEditing : internalIsEditing

  const setIsEditing = useCallback(
    (val: boolean) => {
      setInternalIsEditing(val)
      onEditingChange?.(val)
    },
    [onEditingChange]
  )

  const content = element.content as NoteContent
  const [text, setText] = useState(content.text || '')
  const textRef = useRef(content.text || '')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (!isEditing) {
      setText(content.text || '')
      textRef.current = content.text || ''
    }
  }, [content.text, isEditing])

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [setIsEditing])

  const handleDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation()
      if (element.locked) return
      setIsEditing(true)
      setTimeout(() => inputRef.current?.focus(), 0)
    },
    [element.locked, setIsEditing]
  )

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value
    setText(val)
    textRef.current = val

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }
    debounceTimerRef.current = setTimeout(() => {
      onUpdate({ content: { ...content, text: textRef.current } as NoteContent })
    }, 500)
  }

  const handleBlur = useCallback(async () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    setIsEditing(false)
    try {
      await onUpdate({ content: { ...content, text: textRef.current } as NoteContent })
    } catch (err) {
      console.error('Failed to save note:', err)
      toast.error('Failed to save note')
      setIsEditing(true)
      setTimeout(() => inputRef.current?.focus(), 0)
    }
  }, [content, onUpdate, setIsEditing])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsEditing(false)
      }
    },
    [setIsEditing]
  )

  const noteStyle = NOTE_COLOR_STYLES[content.color] || NOTE_COLOR_STYLES.wheat

  return (
    <div
      onDoubleClick={handleDoubleClick}
      dir="auto"
      className="w-full h-full rounded-lg shadow-md p-3.5 flex flex-col transition-all overflow-hidden relative group"
      style={{
        backgroundColor: noteStyle.bg,
        color: noteStyle.fg,
        border: `1px solid ${noteStyle.border}`,
        boxShadow: isSelected
          ? '0 6px 16px rgba(0,0,0,0.12), 0 2px 6px rgba(0,0,0,0.08)'
          : 'var(--shadow-note)',
      }}
    >
      {/* Subtle top tape / pin fold highlight */}
      <div
        className="absolute top-0 left-0 right-0 h-1.5 opacity-25"
        style={{ backgroundColor: noteStyle.fg }}
      />

      {isEditing ? (
        <textarea
          ref={inputRef}
          value={text}
          dir="auto"
          onChange={handleTextChange}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder="Sticky note..."
          className="w-full h-full bg-transparent border-none outline-none resize-none font-body leading-relaxed select-text placeholder:opacity-40"
          style={{
            color: noteStyle.fg,
            fontSize: `${content.fontSize || 14}px`,
          }}
        />
      ) : (
        <div
          className="w-full h-full font-body leading-relaxed whitespace-pre-wrap select-none overflow-hidden cursor-text"
          style={{
            fontSize: `${content.fontSize || 14}px`,
          }}
          title={element.locked ? 'Locked note' : 'Double click to edit note'}
        >
          {text || (
            <span className="opacity-40 italic">Double click to write a note...</span>
          )}
        </div>
      )}

      {/* Note color picker palette shown when selected and unlocked */}
      {isSelected && !element.locked && (
        <div
          className="absolute bottom-2 right-2 flex items-center gap-1 bg-black/20 dark:bg-black/40 backdrop-blur-xs p-1 rounded-full opacity-80 hover:opacity-100 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          {Object.keys(NOTE_COLOR_STYLES).map((colorKey) => (
            <button
              key={colorKey}
              type="button"
              onClick={() => onUpdate({ content: { ...content, color: colorKey } as NoteContent })}
              className={`w-3.5 h-3.5 rounded-full border transition-transform ${
                content.color === colorKey ? 'scale-125 border-white shadow-xs' : 'border-black/20 hover:scale-110'
              }`}
              style={{ backgroundColor: NOTE_COLOR_STYLES[colorKey].bg }}
              title={colorKey}
              aria-label={`Set color ${colorKey}`}
            />
          ))}
        </div>
      )}
    </div>
  )
}
