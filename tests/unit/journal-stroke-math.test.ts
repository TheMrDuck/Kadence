import { describe, it, expect } from 'vitest'
import {
  pointToSegmentDistance,
  segmentsIntersect,
  segmentToSegmentDistance,
  strokeBoundingBox,
  strokeIntersectsSweptSegment,
  sanitizeStrokes,
  type Point,
} from '@/app/journal/lib/stroke-math'
import type { Stroke } from '@/types/journal'

function makeStroke(points: Point[], overrides: Partial<Stroke> = {}): Stroke {
  return {
    points,
    color: '#241c14',
    width: 3,
    tool: 'pen',
    ...overrides,
  }
}

describe('pointToSegmentDistance', () => {
  it('returns the perpendicular distance when the projection lands on the segment', () => {
    const p: Point = { x: 5, y: 3 }
    const a: Point = { x: 0, y: 0 }
    const b: Point = { x: 10, y: 0 }
    expect(pointToSegmentDistance(p, a, b)).toBeCloseTo(3, 10)
  })

  it('clamps to the start point when the projection falls before the segment', () => {
    const p: Point = { x: -4, y: 0 }
    const a: Point = { x: 0, y: 0 }
    const b: Point = { x: 10, y: 0 }
    expect(pointToSegmentDistance(p, a, b)).toBeCloseTo(4, 10)
  })

  it('clamps to the end point when the projection falls after the segment', () => {
    const p: Point = { x: 14, y: 0 }
    const a: Point = { x: 0, y: 0 }
    const b: Point = { x: 10, y: 0 }
    expect(pointToSegmentDistance(p, a, b)).toBeCloseTo(4, 10)
  })

  it('handles zero-length segments (point-to-point distance)', () => {
    const p: Point = { x: 3, y: 4 }
    const a: Point = { x: 0, y: 0 }
    expect(pointToSegmentDistance(p, a, a)).toBeCloseTo(5, 10)
  })
})

describe('segmentsIntersect / segmentToSegmentDistance', () => {
  it('returns 0 for perpendicular segments that cross', () => {
    expect(segmentsIntersect({ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 10, y: 0 })).toBe(true)
    expect(
      segmentToSegmentDistance({ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 10, y: 0 })
    ).toBe(0)
  })

  it('computes the gap between parallel segments', () => {
    const d = segmentToSegmentDistance(
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 0, y: 5 },
      { x: 10, y: 5 }
    )
    expect(d).toBeCloseTo(5, 10)
  })

  it('computes the gap between non-overlapping segments', () => {
    const d = segmentToSegmentDistance(
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 20, y: 0 },
      { x: 30, y: 0 }
    )
    expect(d).toBeCloseTo(10, 10)
  })

  it('handles collinear overlapping segments as distance 0', () => {
    const d = segmentToSegmentDistance(
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 5, y: 0 },
      { x: 15, y: 0 }
    )
    expect(d).toBe(0)
  })
})

describe('strokeBoundingBox', () => {
  it('computes min/max across all points regardless of order', () => {
    const box = strokeBoundingBox(
      makeStroke([
        { x: 10, y: -5 },
        { x: -3, y: 7 },
        { x: 4, y: 2 },
      ])
    )
    expect(box).toEqual({ minX: -3, minY: -5, maxX: 10, maxY: 7 })
  })
})

describe('strokeIntersectsSweptSegment', () => {
  const vertical = makeStroke(
    [
      { x: 100, y: 0 },
      { x: 100, y: 100 },
    ],
    { width: 1 }
  )

  it('detects a high-speed leap: a 200px sweep crossing a 1px vertical stroke', () => {
    // Single swept segment from (0,50) to (200,50) — crosses x=100 at y=50
    expect(strokeIntersectsSweptSegment(vertical, { x: 0, y: 50 }, { x: 200, y: 50 }, 16)).toBe(true)
  })

  it('rejects a near miss 20px away (radius 16 + width/2 = 16.5 < 20)', () => {
    expect(strokeIntersectsSweptSegment(vertical, { x: 0, y: 120 }, { x: 200, y: 120 }, 16)).toBe(false)
  })

  it('hits a sweep passing within the eraser radius', () => {
    // Endpoint at (100,100); sweep along y=110 is 10px away → within 16.5
    expect(strokeIntersectsSweptSegment(vertical, { x: 0, y: 110 }, { x: 200, y: 110 }, 16)).toBe(true)
  })

  it('rejects via AABB when the stroke is far outside the sweep area', () => {
    const far = makeStroke([
      { x: 5000, y: 5000 },
      { x: 5100, y: 5000 },
    ])
    expect(strokeIntersectsSweptSegment(far, { x: 0, y: 0 }, { x: 200, y: 200 }, 16)).toBe(false)
  })

  it('rejects when bboxes overlap but no segment is within the radius', () => {
    // Stroke bbox sits inside the sweep's expanded AABB, but both segments
    // run parallel with a gap larger than R
    const wide = makeStroke(
      [
        { x: 0, y: 0 },
        { x: 300, y: 0 },
      ],
      { width: 1 }
    )
    expect(strokeIntersectsSweptSegment(wide, { x: 0, y: 30 }, { x: 300, y: 30 }, 16)).toBe(false)
  })

  it('returns false for degenerate strokes with fewer than 2 points', () => {
    const dot = makeStroke([{ x: 50, y: 50 }])
    expect(strokeIntersectsSweptSegment(dot, { x: 40, y: 50 }, { x: 60, y: 50 }, 16)).toBe(false)
  })
})

describe('sanitizeStrokes', () => {
  it('drops legacy eraser strokes while keeping valid pen strokes', () => {
    const pen = makeStroke([
      { x: 0, y: 0 },
      { x: 10, y: 10 },
    ])
    const eraser = makeStroke(
      [
        { x: 0, y: 0 },
        { x: 5, y: 5 },
      ],
      { tool: 'eraser', color: '#f5f3ee' }
    )
    const result = sanitizeStrokes([pen, eraser])
    expect(result).toHaveLength(1)
    expect(result[0]).toBe(pen)
    expect(result[0].tool).toBe('pen')
  })

  it('drops strokes with fewer than 2 points and non-array point data', () => {
    const single = makeStroke([{ x: 1, y: 1 }])
    const valid = makeStroke([
      { x: 0, y: 0 },
      { x: 1, y: 1 },
    ])
    const broken = { points: 'nope', color: '#000', width: 2, tool: 'pen' } as unknown as Stroke
    expect(sanitizeStrokes([single, valid, broken])).toEqual([valid])
  })

  it('tolerates a non-array input', () => {
    expect(sanitizeStrokes(undefined as unknown as Stroke[])).toEqual([])
  })
})
