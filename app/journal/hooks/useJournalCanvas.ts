'use client'

import { useState, useCallback, useEffect, useRef } from 'react'

const PAN_KEY = 'journal_pan'
const ZOOM_KEY = 'journal_zoom'

interface CanvasState {
  panX: number
  panY: number
  zoom: number
  selectedElementId: string | null
  tool: 'select' | 'pen' | 'eraser' | 'text' | 'note' | 'image' | 'goal' | 'habit' | 'todo' | 'focus'
}

const DEFAULT_STATE: CanvasState = {
  panX: 0,
  panY: 0,
  zoom: 1,
  selectedElementId: null,
  tool: 'select',
}

export function useJournalCanvas() {
  const [state, setState] = useState<CanvasState>(() => {
    if (typeof window === 'undefined') return DEFAULT_STATE
    const savedPanX = localStorage.getItem(PAN_KEY)
    const savedPanY = localStorage.getItem(PAN_KEY)
    const savedZoom = localStorage.getItem(ZOOM_KEY)
    return {
      ...DEFAULT_STATE,
      panX: savedPanX ? parseFloat(savedPanX) : 0,
      panY: savedPanY ? parseFloat(savedPanY) : 0,
      zoom: savedZoom ? parseFloat(savedZoom) : 1,
    }
  })

  const isPanning = useRef(false)
  const lastPanPos = useRef({ x: 0, y: 0 })

  // Persist pan/zoom to localStorage
  useEffect(() => {
    localStorage.setItem(PAN_KEY, String(state.panX))
    localStorage.setItem(PAN_KEY, String(state.panY))
    localStorage.setItem(ZOOM_KEY, String(state.zoom))
  }, [state.panX, state.panY, state.zoom])

  const setPan = useCallback((x: number, y: number) => {
    setState(prev => ({ ...prev, panX: x, panY: y }))
  }, [])

  const setZoom = useCallback((zoom: number) => {
    const clamped = Math.min(5, Math.max(0.1, zoom))
    setState(prev => ({ ...prev, zoom: clamped }))
  }, [])

  const selectElement = useCallback((id: string | null) => {
    setState(prev => ({ ...prev, selectedElementId: id }))
  }, [])

  const deselectAll = useCallback(() => {
    setState(prev => ({ ...prev, selectedElementId: null }))
  }, [])

  const setTool = useCallback((tool: CanvasState['tool']) => {
    setState(prev => ({ ...prev, tool, selectedElementId: null }))
  }, [])

  const resetView = useCallback(() => {
    setState(prev => ({ ...prev, panX: 0, panY: 0, zoom: 1 }))
  }, [])

  // Convert screen coordinates to canvas coordinates
  const screenToCanvas = useCallback((screenX: number, screenY: number, canvasRect: DOMRect) => {
    const relX = screenX - canvasRect.left
    const relY = screenY - canvasRect.top
    return {
      x: (relX - state.panX) / state.zoom,
      y: (relY - state.panY) / state.zoom,
    }
  }, [state.panX, state.panY, state.zoom])

  // Handle wheel for zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault()
    if (e.ctrlKey || e.metaKey) {
      // Zoom
      const delta = -e.deltaY * 0.01
      setZoom(state.zoom + delta)
    } else {
      // Pan
      setPan(state.panX - e.deltaX, state.panY - e.deltaY)
    }
  }, [state.panX, state.panY, state.zoom, setPan, setZoom])

  // Handle middle-click pan
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 1) {
      e.preventDefault()
      isPanning.current = true
      lastPanPos.current = { x: e.clientX, y: e.clientY }
    }
  }, [])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning.current) {
      const dx = e.clientX - lastPanPos.current.x
      const dy = e.clientY - lastPanPos.current.y
      lastPanPos.current = { x: e.clientX, y: e.clientY }
      setPan(state.panX + dx, state.panY + dy)
    }
  }, [state.panX, state.panY, setPan])

  const handleMouseUp = useCallback(() => {
    isPanning.current = false
  }, [])

  return {
    ...state,
    setPan,
    setZoom,
    selectElement,
    deselectAll,
    setTool,
    resetView,
    screenToCanvas,
    handleWheel,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
  }
}
