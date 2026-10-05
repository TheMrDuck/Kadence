import type { Stroke } from '@/types/journal'

export interface Point {
  x: number
  y: number
}

export interface BoundingBox {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export function pointToSegmentDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lenSq = dx * dx + dy * dy

  if (lenSq === 0) {
    return Math.hypot(p.x - a.x, p.y - a.y)
  }

  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq))
  const projX = a.x + t * dx
  const projY = a.y + t * dy

  return Math.hypot(p.x - projX, p.y - projY)
}

export function segmentsIntersect(p1: Point, p2: Point, q1: Point, q2: Point): boolean {
  function ccw(a: Point, b: Point, c: Point): boolean {
    return (c.y - a.y) * (b.x - a.x) > (b.y - a.y) * (c.x - a.x)
  }
  return (
    ccw(p1, q1, q2) !== ccw(p2, q1, q2) &&
    ccw(p1, p2, q1) !== ccw(p1, p2, q2)
  )
}

export function segmentToSegmentDistance(
  p1: Point,
  p2: Point,
  q1: Point,
  q2: Point
): number {
  if (segmentsIntersect(p1, p2, q1, q2)) {
    return 0
  }
  return Math.min(
    pointToSegmentDistance(p1, q1, q2),
    pointToSegmentDistance(p2, q1, q2),
    pointToSegmentDistance(q1, p1, p2),
    pointToSegmentDistance(q2, p1, p2)
  )
}

export function strokeBoundingBox(stroke: Stroke): BoundingBox {
  const pts = stroke.points
  if (!pts || pts.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0 }
  }
  let minX = pts[0].x
  let minY = pts[0].y
  let maxX = pts[0].x
  let maxY = pts[0].y
  for (let i = 1; i < pts.length; i++) {
    const { x, y } = pts[i]
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
  }
  return { minX, minY, maxX, maxY }
}

export function strokeIntersectsSweptSegment(
  stroke: Stroke,
  prev: Point,
  curr: Point,
  eraserRadius: number
): boolean {
  if (!stroke.points || stroke.points.length < 2) {
    return false
  }

  const R = eraserRadius + (stroke.width || 0) / 2

  // Step A — fast AABB rejection of the swept segment vs the stroke
  const sweepMinX = Math.min(prev.x, curr.x) - R
  const sweepMinY = Math.min(prev.y, curr.y) - R
  const sweepMaxX = Math.max(prev.x, curr.x) + R
  const sweepMaxY = Math.max(prev.y, curr.y) + R

  const box = strokeBoundingBox(stroke)
  if (
    box.minX - R > sweepMaxX ||
    box.maxX + R < sweepMinX ||
    box.minY - R > sweepMaxY ||
    box.maxY + R < sweepMinY
  ) {
    return false
  }

  // Step B — exact segment-to-segment distance against every stroke segment
  const pts = stroke.points
  for (let i = 1; i < pts.length; i++) {
    if (segmentToSegmentDistance(prev, curr, pts[i - 1], pts[i]) <= R) {
      return true
    }
  }
  return false
}

export function sanitizeStrokes(strokes: Stroke[]): Stroke[] {
  if (!Array.isArray(strokes)) return []
  return strokes.filter(
    (s): s is Stroke =>
      Boolean(s) &&
      s.tool !== 'eraser' &&
      Array.isArray(s.points) &&
      s.points.length >= 2
  )
}
