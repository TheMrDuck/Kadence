'use client'

import { useState, useCallback, useRef } from 'react'
import type { Stroke } from '@/types/journal'

interface UseJournalDrawingOptions {
  color: string
  strokeWidth: number
  tool: 'pen' | 'eraser'
  initialStrokes?: Stroke[]
  onStrokesChange?: (strokes: Stroke[]) => void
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
  initialStrokes = [],
  onStrokesChange,
}: UseJournalDrawingOptions) {
  const [isDrawing, setIsDrawing] = useState(false)
  const [currentStroke, setCurrentStroke] = useState<{ x: number; y: number }[]>([])
  
  const [history, setHistory] = useState<HistoryState>({
    past: [],
    present: initialStrokes,
    future: [],
  })

  const pointsRef = useRef<{ x: number; y: number }[]>([])
  const activeToolRef = useRef<'pen' | 'eraser'>(tool)
  const activeColorRef = useRef<string>(color)
  const activeWidthRef = useRef<number>(strokeWidth)

  activeToolRef.current = tool
  activeColorRef.current = color
  activeWidthRef.current = strokeWidth

  const startStroke = useCallback((x: number, y: number) => {
    setIsDrawing(true)
    const initialPoint = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }
    pointsRef.current = [initialPoint]
    setCurrentStroke([initialPoint])
  }, [])

  const addPoint = useCallback((x: number, y: number) => {
    if (!isDrawing) return
    const newPoint = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }
    const last = pointsRef.current[pointsRef.current.length - 1]

    if (last) {
      const dx = newPoint.x - last.x
      const dy = newPoint.y - last.y
      if (dx * dx + dy * dy < 2.25) return
    }

    pointsRef.current.push(newPoint)
    setCurrentStroke([...pointsRef.current])
  }, [isDrawing])

  const endStroke = useCallback(() => {
    if (!isDrawing) return
    setIsDrawing(false)

    const points = [...pointsRef.current]
    pointsRef.current = []
    setCurrentStroke([])

    if (points.length < 2) {
      return
    }

    const newStroke: Stroke = {
      points,
      color: activeColorRef.current,
      width: activeWidthRef.current,
      tool: activeToolRef.current,
    }

    setHistory((curr) => {
      const nextPresent = [...curr.present, newStroke]
      onStrokesChange?.(nextPresent)
      return {
        past: [...curr.past, curr.present],
        present: nextPresent,
        future: [],
      }
    })
  }, [isDrawing, onStrokesChange])

  const undo = useCallback(() => {
    setHistory((curr) => {
      if (curr.past.length === 0) return curr
      const previous = curr.past[curr.past.length - 1]
      const newPast = curr.past.slice(0, -1)
      onStrokesChange?.(previous)
      return {
        past: newPast,
        present: previous,
        future: [curr.present, ...curr.future],
      }
    })
  }, [onStrokesChange])

  const redo = useCallback(() => {
    setHistory((curr) => {
      if (curr.future.length === 0) return curr
      const next = curr.future[0]
      const newFuture = curr.future.slice(1)
      onStrokesChange?.(next)
      return {
        past: [...curr.past, curr.present],
        present: next,
        future: newFuture,
      }
    })
  }, [onStrokesChange])

  const clear = useCallback(() => {
    setHistory((curr) => {
      if (curr.present.length === 0) return curr
      onStrokesChange?.([])
      return {
        past: [...curr.past, curr.present],
        present: [],
        future: [],
      }
    })
  }, [onStrokesChange])

  const setStrokesDirect = useCallback((newStrokes: Stroke[]) => {
    setHistory({
      past: [],
      present: newStrokes,
      future: [],
    })
  }, [])

  return {
    isDrawing,
    currentStroke,
    strokes: history.present,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    startStroke,
    addPoint,
    endStroke,
    undo,
    redo,
    clear,
    setStrokesDirect,
  }
}
