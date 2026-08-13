'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import type { JournalElement, NoteContent } from '@/types/journal'

const NOTE_COLORS: Record<string, string> = {
  wheat: 'bg-[hsl(48,85%,86%)]',
  cream: 'bg-[hsl(45,60%,91%)]',
  blush: 'bg-[hsl(350,70%,90%)]',
  sky: 'bg-[hsl(205,65%,88%)]',
  sage: 'bg-[hsl(145,42%,87%)]',
  orange: 'bg-[hsl(25,75%,87%)]',
  lavender: 'bg-[hsl(270,55%,89%)]',
}

interface JournalNoteElementProps {
  element: JournalElement
  isSelected: boolean
  onUpdate: (changes: Partial<JournalElement>) => void
}

export default function JournalNoteElement({ element, isSelected, onUpdate }: JournalNoteElementProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [text, setText] = useState((element.content as NoteContent).text)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const content = element.content as NoteContent

  useEffect(() => {
    setText(content.text)
  }, [content.text])

  const handleDoubleClick = useCallback(() => {
    if (element.locked) return
    setIsEditing(true)
    setTimeout(() => inputRef.current?.focus(), 0)
  }, [element.locked])

  const handleBlur = useCallback(() => {
    setIsEditing(false)
    if (text !== content.text) {
      onUpdate({ content: { ...content, text } as NoteContent })
    }
  }, [text, content, onUpdate])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setText(content.text)
      setIsEditing(false)
    }
  }, [content.text])

  if (isEditing) {
    return (
      <div className={`w-full h-full rounded shadow-md p-3 ${NOTE_COLORS[content.color] || NOTE_COLORS.wheat}`}>
        <textarea
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className="w-full h-full bg-transparent border-none outline-none resize-none"
          style={{ fontSize: content.fontSize }}
        />
      </div>
    )
  }

  return (
    <div
      onDoubleClick={handleDoubleClick}
      className={`w-full h-full rounded shadow-md p-3 cursor-text whitespace-pre-wrap ${NOTE_COLORS[content.color] || NOTE_COLORS.wheat}`}
      style={{ fontSize: content.fontSize }}
    >
      {content.text}
    </div>
  )
}
