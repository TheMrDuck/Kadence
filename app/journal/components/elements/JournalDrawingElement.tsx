'use client'

import type { JournalElement, DrawingContent, Stroke } from '@/types/journal'

interface JournalDrawingElementProps {
  element: JournalElement
}

function strokeToPath(stroke: Stroke): string {
  return stroke.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ')
}

export default function JournalDrawingElement({ element }: JournalDrawingElementProps) {
  const content = element.content as DrawingContent

  if (!content.strokes || content.strokes.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
        Empty drawing
      </div>
    )
  }

  return (
    <svg
      width={element.width}
      height={element.height}
      viewBox={`0 0 ${element.width} ${element.height}`}
      className="w-full h-full"
    >
      {content.strokes.map((stroke, i) => (
        <path
          key={i}
          d={strokeToPath(stroke)}
          stroke={stroke.tool === 'eraser' ? '#f5f3ee' : stroke.color}
          strokeWidth={stroke.width}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      ))}
    </svg>
  )
}
