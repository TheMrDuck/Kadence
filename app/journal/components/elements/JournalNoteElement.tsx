'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { toast } from 'sonner'
import type { JournalElement, NoteContent } from '@/types/journal'
import { Paperclip, MapPin } from 'lucide-react'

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
  const colorDebounceRef = useRef<NodeJS.Timeout | null>(null)
  const attachmentDebounceRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (!isEditing) {
      setText(content.text || '')
      textRef.current = content.text || ''
    }
  }, [content.text, isEditing])

  // Focus textarea when entering edit mode (from parent or double-click)
  useEffect(() => {
    if (isEditing) {
      setTimeout(() => inputRef.current?.focus(), 0)
    }
  }, [isEditing])

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
      if (colorDebounceRef.current) {
        clearTimeout(colorDebounceRef.current)
      }
      if (attachmentDebounceRef.current) {
        clearTimeout(attachmentDebounceRef.current)
      }
    }
  }, [])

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
    } catch {
      toast.error('Failed to save note')
      setIsEditing(true)
      setTimeout(() => inputRef.current?.focus(), 0)
    }
  }, [content, onUpdate, setIsEditing])

  const handleColorChange = useCallback(
    (colorKey: string) => {
      if (colorDebounceRef.current) {
        clearTimeout(colorDebounceRef.current)
      }
      colorDebounceRef.current = setTimeout(() => {
        onUpdate({ content: { ...content, color: colorKey } as NoteContent })
      }, 300)
    },
    [content, onUpdate]
  )

  const handleAttachmentChange = useCallback(
    (attachment: NoteContent['attachment']) => {
      if (attachmentDebounceRef.current) {
        clearTimeout(attachmentDebounceRef.current)
      }
      attachmentDebounceRef.current = setTimeout(() => {
        onUpdate({ content: { ...content, attachment } as NoteContent })
      }, 300)
    },
    [content, onUpdate]
  )

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsEditing(false)
      }
    },
    [setIsEditing]
  )

  const noteStyle = NOTE_COLOR_STYLES[content.color] || NOTE_COLOR_STYLES.wheat
  const attachment = content.attachment || { type: 'none' as const }

  return (
    <div
      onDoubleClick={handleDoubleClick}
      dir="auto"
      className="w-full h-full rounded-lg shadow-md p-3.5 flex flex-col transition-all relative group"
      style={{
        backgroundColor: noteStyle.bg,
        color: noteStyle.fg,
        border: `1px solid ${noteStyle.border}`,
        boxShadow: isSelected
          ? '0 6px 16px rgba(0,0,0,0.12), 0 2px 6px rgba(0,0,0,0.08)'
          : 'var(--shadow-note)',
        overflow: attachment.type !== 'none' ? 'visible' : 'hidden',
      }}
    >
      {/* Attachment: Washi tape or Pin */}
      {attachment.type === 'washi' && (
        <div
          className="section-attachment-washi"
          data-color={attachment.washiColor || 'primary'}
          style={{
            position: 'absolute',
            top: '-7px',
            left: '50%',
            transform: 'translateX(-50%) rotate(-1.5deg)',
            width: '80px',
            height: '14px',
            borderRadius: '1px',
            boxShadow: '0 1px 4px rgba(0, 0, 0, 0.15)',
            zIndex: 20,
            pointerEvents: 'none',
            backdropFilter: 'blur(3px)',
          }}
        />
      )}
      {attachment.type === 'pin' && (
        <div
          className="section-attachment-pin"
          data-color={attachment.pinColor || 'red'}
          style={{
            position: 'absolute',
            top: '-10px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '16px',
            height: '16px',
            borderRadius: '50%',
            boxShadow: '0 3px 6px rgba(0, 0, 0, 0.35), inset 0 1px 2px rgba(255, 255, 255, 0.6)',
            zIndex: 40,
            pointerEvents: 'none',
          }}
        />
      )}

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

      {/* Note color picker + attachment picker shown when selected and unlocked */}
      {isSelected && !element.locked && (
        <div
          className="absolute bottom-2 right-2 flex items-center gap-2 bg-black/20 dark:bg-black/40 backdrop-blur-xs p-1.5 rounded-full opacity-80 hover:opacity-100 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Color picker */}
          <div className="flex items-center gap-1" role="radiogroup" aria-label="Note colors">
            {Object.keys(NOTE_COLOR_STYLES).map((colorKey) => (
              <button
                key={colorKey}
                type="button"
                onClick={() => handleColorChange(colorKey)}
                className={`w-3.5 h-3.5 rounded-full border transition-transform ${
                  content.color === colorKey ? 'scale-125 border-white shadow-xs' : 'border-black/20 hover:scale-110'
                }`}
                style={{ backgroundColor: NOTE_COLOR_STYLES[colorKey].bg }}
                title={colorKey}
                aria-label={`Set color ${colorKey}`}
                aria-pressed={content.color === colorKey}
                data-no-drag
              />
            ))}
          </div>

          <div className="w-px h-4 bg-black/20 dark:bg-white/20" />

          {/* Attachment type picker */}
          <div className="flex items-center gap-0.5" role="radiogroup" aria-label="Attachment type">
            {(['none', 'washi', 'pin'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => handleAttachmentChange({ type, washiColor: attachment.washiColor, pinColor: attachment.pinColor })}
                className={`p-1.5 rounded-full transition-all ${
                  attachment.type === type
                    ? 'bg-white/30 dark:bg-black/30 scale-110 shadow-xs'
                    : 'hover:bg-black/10 dark:hover:bg-white/10'
                }`}
                title={type === 'none' ? 'None' : type === 'washi' ? 'Washi Tape' : 'Pin'}
                aria-label={type === 'none' ? 'No attachment' : type === 'washi' ? 'Washi tape' : 'Push pin'}
                aria-pressed={attachment.type === type}
                data-no-drag
              >
                {type === 'none' ? (
                  <Paperclip size={12} className="text-muted-foreground" />
                ) : type === 'washi' ? (
                  <Paperclip size={12} className="text-primary" />
                ) : (
                  <MapPin size={12} className="text-destructive" />
                )}
              </button>
            ))}
          </div>

          {/* Washi color picker (when washi selected) */}
          {attachment.type === 'washi' && (
            <>
              <div className="w-px h-4 bg-black/20 dark:bg-white/20" />
              <div className="flex items-center gap-1" role="radiogroup" aria-label="Washi tape colors">
                {(['primary', 'ochre', 'rose', 'sage', 'sky', 'lavender', 'peach'] as const).map((washiColor) => (
                  <button
                    key={washiColor}
                    type="button"
                    onClick={() => handleAttachmentChange({ ...attachment, washiColor })}
                    className={`w-3.5 h-3.5 rounded-full border transition-transform ${
                      attachment.washiColor === washiColor ? 'scale-125 border-white shadow-xs' : 'border-black/20 hover:scale-110'
                    }`}
                    style={{ backgroundColor: `var(--washi-${washiColor}, ${getWashiColor(washiColor)})` }}
                    title={washiColor}
                    aria-label={`Washi ${washiColor}`}
                    aria-pressed={attachment.washiColor === washiColor}
                    data-no-drag
                  />
                ))}
              </div>
            </>
          )}

          {/* Pin color picker (when pin selected) */}
          {attachment.type === 'pin' && (
            <>
              <div className="w-px h-4 bg-black/20 dark:bg-white/20" />
              <div className="flex items-center gap-1" role="radiogroup" aria-label="Pin colors">
                {(['red', 'blue', 'yellow', 'green', 'pink', 'black', 'white'] as const).map((pinColor) => (
                  <button
                    key={pinColor}
                    type="button"
                    onClick={() => handleAttachmentChange({ ...attachment, pinColor })}
                    className={`w-3.5 h-3.5 rounded-full border transition-transform ${
                      attachment.pinColor === pinColor ? 'scale-125 border-white shadow-xs' : 'border-black/20 hover:scale-110'
                    }`}
                    style={{ backgroundColor: `var(--pin-${pinColor}, ${getPinColor(pinColor)})` }}
                    title={pinColor}
                    aria-label={`Pin ${pinColor}`}
                    aria-pressed={attachment.pinColor === pinColor}
                    data-no-drag
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

// Helper functions for CSS variable fallbacks
function getWashiColor(washiColor: string): string {
  const colors: Record<string, string> = {
    primary: 'hsl(var(--primary) / 0.35)',
    ochre: 'hsl(35 75% 50% / 0.4)',
    rose: 'hsl(350 65% 55% / 0.35)',
    sage: 'hsl(145 40% 55% / 0.35)',
    sky: 'hsl(205 55% 55% / 0.35)',
    lavender: 'hsl(270 50% 55% / 0.35)',
    peach: 'hsl(20 65% 55% / 0.35)',
  }
  return colors[washiColor] || colors.primary
}

function getPinColor(pinColor: string): string {
  const colors: Record<string, string> = {
    red: 'radial-gradient(circle at 35% 30%, #ff5c5c 0%, #e63946 55%, #800020 100%)',
    blue: 'radial-gradient(circle at 35% 30%, #5c9cff 0%, #3b82f6 55%, #1e3a80 100%)',
    yellow: 'radial-gradient(circle at 35% 30%, #fbbf24 0%, #eab308 55%, #713f12 100%)',
    green: 'radial-gradient(circle at 35% 30%, #4ade80 0%, #22c55e 55%, #14532d 100%)',
    pink: 'radial-gradient(circle at 35% 30%, #f472b6 0%, #ec4899 55%, #831843 100%)',
    black: 'radial-gradient(circle at 35% 30%, #555 0%, #333 55%, #111 100%)',
    white: 'radial-gradient(circle at 35% 30%, #fff 0%, #e5e5e5 55%, #a3a3a3 100%)',
  }
  return colors[pinColor] || colors.red
}
