'use client'

import { useState, useCallback, useRef } from 'react'
import type { Stroke, DrawingContent } from '@/types/journal'

interface UseJournalDrawingOptions {
  color: string
  strokeWidth: number
  onStrokeComplete: (strokes: Stroke[]) => void
}

export function useJournalDrawing({ color, strokeWidth, onStrokeComplete }: UseJournalDrawingOptions) {
  const [isDrawing, setIsDrawing] = useState(false)
  const [currentStroke, setCurrentStroke] = useState<{ x: number; y: number }[]>([])
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [undoStack, setUndoStack] = useState<Stroke[][]>([])
  const [redoStack, setRedoStack] = useState<Stroke[][]>([])
  const pointsRef = useRef<{ x: number; y: number }[]>([])

  const startStroke = useCallback((x: number, y: number, tool: 'pen' | 'eraser' = 'pen') => {
    setIsDrawing(true)
    pointsRef.current = [{ x, y }]
    setCurrentStroke([{ x, y }])
  }, [])

  const addPoint = useCallback((x: number, y: number) => {
    if (!isDrawing) return
    pointsRef.current.push({ x, y })
    setCurrentStroke([...pointsRef.current])
  }, [isDrawing])

  const endStroke = useCallback((tool: 'pen' | 'eraser' = 'pen') => {
    if (!isDrawing || pointsRef.current.length < 2) {
      setIsDrawing(false)
      setCurrentStroke([])
      return
    }

    const newStroke: Stroke = {
      points: [...pointsRef.current],
      color,
      width: strokeWidth,
      tool,
    }

    const newStrokes = [...strokes, newStroke]
    setStrokes(newStrokes)
    setUndoStack(prev => [...prev, strokes])
    setRedoStack([])
    setIsDrawing(false)
    setCurrentStroke([])
    pointsRef.current = []

    onStrokeComplete(newStrokes)
  }, [isDrawing, color, strokeWidth, strokes, onStrokeComplete])

  const undo = useCallback(() => {
    if (undoStack.length === 0) return
    const prev = undoStack[undoStack.length - 1]
    setRedoStack(redo => [...redo, strokes])
    setStrokes(prev)
    setUndoStack(stack => stack.slice(0, -1))
    onStrokeComplete(prev)
  }, [undoStack, strokes, onStrokeComplete])

  const redo = useCallback(() => {
    if (redoStack.length === 0) return
    const next = redoStack[redoStack.length - 1]
    setUndoStack(undo => [...undo, strokes])
    setStrokes(next)
    setRedoStack(stack => stack.slice(0, -1))
    onStrokeComplete(next)
  }, [redoStack, strokes, onStrokeComplete])

  const clear = useCallback(() => {
    setUndoStack(prev => [...prev, strokes])
    setRedoStack([])
    setStrokes([])
    onStrokeComplete([])
  }, [strokes, onStrokeComplete])

  return {
    isDrawing,
    currentStroke,
    strokes,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    startStroke,
    addPoint,
    endStroke,
    undo,
    redo,
    clear,
  }
}
