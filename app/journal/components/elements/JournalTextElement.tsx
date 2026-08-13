'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import type { JournalElement, TextContent } from '@/types/journal'

interface JournalTextElementProps {
  element: JournalElement
  isSelected: boolean
  onUpdate: (changes: Partial<JournalElement>) => void
}

export default function JournalTextElement({ element, isSelected, onUpdate }: JournalTextElementProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [text, setText] = useState((element.content as TextContent).text)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const content = element.content as TextContent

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
      onUpdate({ content: { ...content, text } as TextContent })
    }
  }, [text, content, onUpdate])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setText(content.text)
      setIsEditing(false)
    }
  }, [content.text])

  // Listen for startEdit event from canvas
  useEffect(() => {
    const el = inputRef.current?.closest('[data-element-id]')
    if (!el) return

    const handleStartEdit = () => setIsEditing(true)
    el.addEventListener('startEdit', handleStartEdit)
    return () => el.removeEventListener('startEdit', handleStartEdit)
  }, [])

  if (isEditing) {
    return (
      <textarea
        ref={inputRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="w-full h-full bg-transparent border-none outline-none resize-none p-2"
        style={{
          fontSize: content.fontSize,
          fontWeight: content.fontWeight,
          fontStyle: content.fontStyle,
          color: content.color,
        }}
      />
    )
  }

  return (
    <div
      onDoubleClick={handleDoubleClick}
      className="w-full h-full p-2 whitespace-pre-wrap cursor-text"
      style={{
        fontSize: content.fontSize,
        fontWeight: content.fontWeight,
        fontStyle: content.fontStyle,
        color: content.color,
      }}
    >
      {content.text}
    </div>
  )
}
