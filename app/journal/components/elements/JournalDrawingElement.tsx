'use client'

import type { JournalElement, DrawingContent, Stroke } from '@/types/journal'

interface JournalDrawingElementProps {
  element: JournalElement
}

function strokeToPath(stroke: Stroke): string {
  if (!stroke.points || stroke.points.length === 0) return ''
  if (stroke.points.length === 1) {
    const p = stroke.points[0]
    return `M ${p.x} ${p.y} L ${p.x + 0.1} ${p.y + 0.1}`
  }

  // Smooth cubic/quadratic path through points
  const pts = stroke.points
  let path = `M ${pts[0].x} ${pts[0].y}`
  for (let i = 1; i < pts.length; i++) {
    const xc = (pts[i].x + pts[i - 1].x) / 2
    const yc = (pts[i].y + pts[i - 1].y) / 2
    path += ` Q ${pts[i - 1].x} ${pts[i - 1].y}, ${xc} ${yc}`
  }
  path += ` L ${pts[pts.length - 1].x} ${pts[pts.length - 1].y}`
  return path
}

export default function JournalDrawingElement({ element }: JournalDrawingElementProps) {
  const content = element.content as DrawingContent

  if (!content.strokes || content.strokes.length === 0) {
    return null
  }

  return (
    <svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${element.width} ${element.height}`}
      className="journal-drawing-svg w-full h-full pointer-events-none overflow-visible"
    >
      {content.strokes.map((stroke, i) => (
        <path
          key={i}
          d={strokeToPath(stroke)}
          stroke={
            stroke.tool === 'eraser'
              ? 'var(--paper-10, #f5f3ee)'
              : stroke.color || 'var(--ink-00, #1f1508)'
          }
          strokeWidth={stroke.width || 3}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity={stroke.tool === 'eraser' ? 0.95 : 1}
        />
      ))}
    </svg>
  )
}
