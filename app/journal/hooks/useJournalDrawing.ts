'use client'

import { useState, useCallback, useRef, useMemo, useEffect } from 'react'
import type { Stroke } from '@/types/journal'
import {
  sanitizeStrokes,
  strokeIntersectsSweptSegment,
  type Point,
} from '../lib/stroke-math'

interface UseJournalDrawingOptions {
  color: string
  strokeWidth: number
  tool: 'pen' | 'eraser'
  eraserRadius?: number
  initialStrokes?: Stroke[]
  onStrokesChange?: (strokes: Stroke[]) => void
  onActiveStrokeUpdate?: (points: Point[] | null) => void
}

interface HistoryState {
  past: Stroke[][]
  present: Stroke[]
  future: Stroke[][]
}

export function useJournalDrawing({
  color,
  strokeWidth,
  tool,
  eraserRadius = 16,
  initialStrokes = [],
  onStrokesChange,
  onActiveStrokeUpdate,
}: UseJournalDrawingOptions) {
  const [isDrawing, setIsDrawing] = useState(false)
  const [isErasing, setIsErasing] = useState(false)
  const [erasedIds, setErasedIds] = useState<Set<number>>(new Set())

  const [history, setHistory] = useState<HistoryState>({
    past: [],
    present: sanitizeStrokes(initialStrokes),
    future: [],
  })

  // ── High-frequency gesture data lives in refs — zero setState per move ──
  const pointsRef = useRef<Point[]>([])
  const isDrawingRef = useRef(false)
  const isErasingRef = useRef(false)
  const rafRef = useRef<number | null>(null)
  const historyRef = useRef(history)
  historyRef.current = history

  // Eraser transaction state
  const snapshotRef = useRef<Stroke[]>([])
  const erasedIdsRef = useRef<Set<number>>(new Set())
  const lastEraserPointRef = useRef<Point | null>(null)

  const activeToolRef = useRef<'pen' | 'eraser'>(tool)
  const activeColorRef = useRef<string>(color)
  const activeWidthRef = useRef<number>(strokeWidth)
  const eraserRadiusRef = useRef<number>(eraserRadius)
  const onStrokesChangeRef = useRef(onStrokesChange)
  const onActiveStrokeUpdateRef = useRef(onActiveStrokeUpdate)

  activeToolRef.current = tool
  activeColorRef.current = color
  activeWidthRef.current = strokeWidth
  eraserRadiusRef.current = eraserRadius
  onStrokesChangeRef.current = onStrokesChange
  onActiveStrokeUpdateRef.current = onActiveStrokeUpdate

  const cancelPreviewFrame = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }, [])

  // Cancel any in-flight gesture on unmount (stranded-RAF hygiene)
  useEffect(
    () => () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
      }
    },
    []
  )

  // ─────────────────────────────────────────────────────────────────────
  // PEN FLOW — RAF preview feed, commit on pointerup
  // ─────────────────────────────────────────────────────────────────────
  const startStroke = useCallback((x: number, y: number) => {
    if (isErasingRef.current) return
    isDrawingRef.current = true
    setIsDrawing(true)
    const initialPoint = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }
    pointsRef.current = [initialPoint]
    onActiveStrokeUpdateRef.current?.([initialPoint])
  }, [])

  const addPoint = useCallback((x: number, y: number) => {
    if (!isDrawingRef.current) return
    const newPoint = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }
    const last = pointsRef.current[pointsRef.current.length - 1]

    if (last) {
      const dx = newPoint.x - last.x
      const dy = newPoint.y - last.y
      if (dx * dx + dy * dy < 2.25) return
    }

    pointsRef.current.push(newPoint)

    // Schedule a single RAF per frame — React state is never touched here
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null
        if (isDrawingRef.current) {
          onActiveStrokeUpdateRef.current?.([...pointsRef.current])
        }
      })
    }
  }, [])

  const endStroke = useCallback(() => {
    if (!isDrawingRef.current) return
    isDrawingRef.current = false
    setIsDrawing(false)

    cancelPreviewFrame()
    onActiveStrokeUpdateRef.current?.(null)

    const points = [...pointsRef.current]
    pointsRef.current = []

    if (points.length < 2) {
      return
    }

    const newStroke: Stroke = {
      points,
      color: activeColorRef.current,
      width: activeWidthRef.current,
      tool: 'pen',
    }

    const curr = historyRef.current
    const nextPresent = [...curr.present, newStroke]
    setHistory({
      past: [...curr.past, curr.present],
      present: nextPresent,
      future: [],
    })
    onStrokesChangeRef.current?.(nextPresent)
  }, [cancelPreviewFrame])

  // ─────────────────────────────────────────────────────────────────────
  // ERASER FLOW — one transaction per gesture (snapshot → sweep → commit)
  // ─────────────────────────────────────────────────────────────────────
  const startEraser = useCallback((x: number, y: number) => {
    if (isDrawingRef.current) return
    isErasingRef.current = true
    setIsErasing(true)
    snapshotRef.current = historyRef.current.present
    erasedIdsRef.current = new Set<number>()
    setErasedIds(new Set<number>())
    lastEraserPointRef.current = { x, y }
  }, [])

  const moveEraser = useCallback((x: number, y: number) => {
    if (!isErasingRef.current) return
    const prev = lastEraserPointRef.current
    if (!prev) return
    if (prev.x === x && prev.y === y) return

    const curr = { x, y }
    const snapshot = snapshotRef.current
    let hit = false
    for (let i = 0; i < snapshot.length; i++) {
      if (erasedIdsRef.current.has(i)) continue
      if (strokeIntersectsSweptSegment(snapshot[i], prev, curr, eraserRadiusRef.current)) {
        erasedIdsRef.current.add(i)
        hit = true
      }
    }

    // Visual filter updates immediately; history and persistence do not
    if (hit) {
      setErasedIds(new Set(erasedIdsRef.current))
    }
    lastEraserPointRef.current = curr
  }, [])

  const endEraser = useCallback(() => {
    if (!isErasingRef.current) return
    isErasingRef.current = false
    setIsErasing(false)

    const ids = erasedIdsRef.current
    const snapshot = snapshotRef.current

    if (ids.size > 0) {
      // Exactly one history entry for the whole gesture
      const nextPresent = snapshot.filter((_, i) => !ids.has(i))
      const curr = historyRef.current
      setHistory({
        past: [...curr.past, snapshot],
        present: nextPresent,
        future: [],
      })
      onStrokesChangeRef.current?.(nextPresent)
    }

    erasedIdsRef.current = new Set<number>()
    setErasedIds(new Set<number>())
    snapshotRef.current = []
    lastEraserPointRef.current = null
  }, [])

  // ─────────────────────────────────────────────────────────────────────
  // UNDO / REDO / CLEAR / DIRECT SET
  // ─────────────────────────────────────────────────────────────────────
  const undo = useCallback(() => {
    const curr = historyRef.current
    if (curr.past.length === 0) return
    const previous = curr.past[curr.past.length - 1]
    setHistory({
      past: curr.past.slice(0, -1),
      present: previous,
      future: [curr.present, ...curr.future],
    })
    onStrokesChangeRef.current?.(previous)
  }, [])

  const redo = useCallback(() => {
    const curr = historyRef.current
    if (curr.future.length === 0) return
    const next = curr.future[0]
    setHistory({
      past: [...curr.past, curr.present],
      present: next,
      future: curr.future.slice(1),
    })
    onStrokesChangeRef.current?.(next)
  }, [])

  const clear = useCallback(() => {
    const curr = historyRef.current
    if (curr.present.length === 0) return
    setHistory({ past: [...curr.past, curr.present], present: [], future: [] })
    onStrokesChangeRef.current?.([])
  }, [])

  const setStrokesDirect = useCallback((newStrokes: Stroke[]) => {
    setHistory({
      past: [],
      present: sanitizeStrokes(newStrokes),
      future: [],
    })
  }, [])

  // Eraser hides hits visually the moment they are swept
  const visibleStrokes = useMemo(
    () =>
      erasedIds.size > 0
        ? history.present.filter((_, i) => !erasedIds.has(i))
        : history.present,
    [history.present, erasedIds]
  )

  return {
    isDrawing,
    isErasing,
    erasedIds,
    visibleStrokes,
    strokes: history.present,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    startStroke,
    addPoint,
    endStroke,
    startEraser,
    moveEraser,
    endEraser,
    undo,
    redo,
    clear,
    setStrokesDirect,
  }
}
