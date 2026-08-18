'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { toast } from 'sonner'
import type { JournalElement, TextContent } from '@/types/journal'

interface JournalTextElementProps {
  element: JournalElement
  isSelected: boolean
  isEditing?: boolean
  onEditingChange?: (editing: boolean) => void
  onUpdate: (changes: Partial<JournalElement>) => void
}

export default function JournalTextElement({
  element,
  isSelected,
  isEditing: externalIsEditing,
  onEditingChange,
  onUpdate,
}: JournalTextElementProps) {
  const [internalIsEditing, setInternalIsEditing] = useState(false)
  const isEditing = externalIsEditing !== undefined ? externalIsEditing : internalIsEditing

  const setIsEditing = useCallback(
    (val: boolean) => {
      setInternalIsEditing(val)
      onEditingChange?.(val)
    },
    [onEditingChange]
  )

  const content = element.content as TextContent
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
      onUpdate({ content: { ...content, text: textRef.current } as TextContent })
    }, 500)
  }

  const handleBlur = useCallback(async () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    setIsEditing(false)
    try {
      await onUpdate({ content: { ...content, text: textRef.current } as TextContent })
    } catch (err) {
      console.error('Failed to save text:', err)
      toast.error('Failed to save text')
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

  if (isEditing) {
    return (
      <div className="w-full h-full p-2 bg-card/80 backdrop-blur-xs rounded border border-primary/40 shadow-xs">
        <textarea
          ref={inputRef}
          value={text}
          dir="auto"
          onChange={handleTextChange}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder="Write your thoughts..."
          className="w-full h-full bg-transparent border-none outline-none resize-none font-body leading-relaxed text-foreground placeholder:text-muted-foreground/50"
          style={{
            fontSize: `${content.fontSize || 16}px`,
            fontWeight: content.fontWeight || 'normal',
            fontStyle: content.fontStyle || 'normal',
            color: content.color || 'inherit',
          }}
        />
      </div>
    )
  }

  return (
    <div
      onDoubleClick={handleDoubleClick}
      onClick={(e) => {
        if (isSelected && !element.locked) {
          e.stopPropagation()
          setIsEditing(true)
          setTimeout(() => inputRef.current?.focus(), 0)
        }
      }}
      dir="auto"
      className={`w-full h-full p-2 font-body leading-relaxed whitespace-pre-wrap select-none overflow-hidden cursor-text transition-colors rounded ${
        !text ? 'text-muted-foreground/60 italic' : ''
      }`}
      style={{
        fontSize: `${content.fontSize || 16}px`,
        fontWeight: content.fontWeight || 'normal',
        fontStyle: content.fontStyle || 'normal',
        color: content.color || 'inherit',
      }}
      title={element.locked ? 'Locked text element' : 'Click or double click to edit text'}
    >
      {text || 'Double click to write...'}
    </div>
  )
}
