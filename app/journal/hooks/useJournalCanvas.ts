'use client'

import { useState, useCallback, useEffect, useRef } from 'react'

export type JournalTool =
  | 'select'
  | 'pen'
  | 'eraser'
  | 'text'
  | 'note'
  | 'image'
  | 'goal'
  | 'habit'
  | 'todo'
  | 'focus'

interface CanvasState {
  panX: number
  panY: number
  zoom: number
  selectedElementId: string | null
  tool: JournalTool
}

const DEFAULT_STATE: CanvasState = {
  panX: 0,
  panY: 0,
  zoom: 1,
  selectedElementId: null,
  tool: 'select',
}

export function useJournalCanvas(canvasRef: React.RefObject<HTMLDivElement | null>) {
  const [state, setState] = useState<CanvasState>(DEFAULT_STATE)
  const [isSpacePressed, setIsSpacePressed] = useState(false)

  const isPanningRef = useRef(false)
  const lastPointerPosRef = useRef({ x: 0, y: 0 })
  const touchStartDistRef = useRef<number | null>(null)
  const touchStartCenterRef = useRef<{ x: number; y: number } | null>(null)
  const stateRef = useRef(state)
  stateRef.current = state

  const setPan = useCallback((x: number, y: number) => {
    setState((prev) => ({ ...prev, panX: Math.round(x * 10) / 10, panY: Math.round(y * 10) / 10 }))
  }, [])

  const setZoom = useCallback((zoom: number) => {
    const clamped = Math.min(5, Math.max(0.15, zoom))
    setState((prev) => ({ ...prev, zoom: Math.round(clamped * 100) / 100 }))
  }, [])

  const zoomIn = useCallback(() => {
    setState((prev) => ({ ...prev, zoom: Math.min(5, Math.round((prev.zoom + 0.15) * 100) / 100) }))
  }, [])

  const zoomOut = useCallback(() => {
    setState((prev) => ({ ...prev, zoom: Math.max(0.15, Math.round((prev.zoom - 0.15) * 100) / 100) }))
  }, [])

  const selectElement = useCallback((id: string | null) => {
    setState((prev) => ({ ...prev, selectedElementId: id }))
  }, [])

  const deselectAll = useCallback(() => {
    setState((prev) => ({ ...prev, selectedElementId: null }))
  }, [])

  const setTool = useCallback((tool: JournalTool) => {
    setState((prev) => ({ ...prev, tool, selectedElementId: null }))
  }, [])

  const resetView = useCallback(() => {
    setState((prev) => ({ ...prev, panX: 0, panY: 0, zoom: 1 }))
  }, [])

  // Convert screen coordinates to canvas logical coordinates
  const screenToCanvas = useCallback(
    (screenX: number, screenY: number, canvasRect: DOMRect) => {
      const relX = screenX - canvasRect.left
      const relY = screenY - canvasRect.top
      return {
        x: (relX - stateRef.current.panX) / stateRef.current.zoom,
        y: (relY - stateRef.current.panY) / stateRef.current.zoom,
      }
    },
    []
  )

  // Track spacebar for pan tool
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        !isSpacePressed &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault()
        setIsSpacePressed(true)
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [isSpacePressed])

  // Wheel listener: Ctrl/Meta+Wheel for Zoom, standard Wheel for Pan
  useEffect(() => {
    const el = canvasRef.current
    if (!el) return

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const s = stateRef.current

      if (e.ctrlKey || e.metaKey) {
        // Zoom toward pointer position
        const rect = el.getBoundingClientRect()
        const mouseX = e.clientX - rect.left
        const mouseY = e.clientY - rect.top

        const zoomDelta = -e.deltaY * 0.0025
        const newZoom = Math.min(5, Math.max(0.15, s.zoom + zoomDelta))
        const zoomFactor = newZoom / s.zoom

        const newPanX = mouseX - (mouseX - s.panX) * zoomFactor
        const newPanY = mouseY - (mouseY - s.panY) * zoomFactor

        setState((prev) => ({
          ...prev,
          zoom: Math.round(newZoom * 100) / 100,
          panX: Math.round(newPanX * 10) / 10,
          panY: Math.round(newPanY * 10) / 10,
        }))
      } else {
        // Pan
        setPan(s.panX - e.deltaX, s.panY - e.deltaY)
      }
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [canvasRef, setPan])

  // Mouse pan handlers
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      // Middle click (1) or left click (0) when space is pressed or tool is hand
      if (e.button === 1 || (e.button === 0 && isSpacePressed)) {
        e.preventDefault()
        isPanningRef.current = true
        lastPointerPosRef.current = { x: e.clientX, y: e.clientY }
      }
    },
    [isSpacePressed]
  )

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanningRef.current) {
      const dx = e.clientX - lastPointerPosRef.current.x
      const dy = e.clientY - lastPointerPosRef.current.y
      lastPointerPosRef.current = { x: e.clientX, y: e.clientY }
      setState((prev) => ({
        ...prev,
        panX: prev.panX + dx,
        panY: prev.panY + dy,
      }))
    }
  }, [])

  const handleMouseUp = useCallback(() => {
    isPanningRef.current = false
  }, [])

  // Touch gesture handlers for mobile
  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (e.touches.length === 1) {
        // 1 finger touch
        if (stateRef.current.tool === 'select' || isSpacePressed) {
          isPanningRef.current = true
          lastPointerPosRef.current = {
            x: e.touches[0].clientX,
            y: e.touches[0].clientY,
          }
        }
      } else if (e.touches.length === 2) {
        // 2 finger pinch zoom / pan
        isPanningRef.current = false
        const t1 = e.touches[0]
        const t2 = e.touches[1]
        const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY)
        const center = {
          x: (t1.clientX + t2.clientX) / 2,
          y: (t1.clientY + t2.clientY) / 2,
        }
        touchStartDistRef.current = dist
        touchStartCenterRef.current = center
      }
    },
    [isSpacePressed]
  )

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1 && isPanningRef.current) {
      const touch = e.touches[0]
      const dx = touch.clientX - lastPointerPosRef.current.x
      const dy = touch.clientY - lastPointerPosRef.current.y
      lastPointerPosRef.current = { x: touch.clientX, y: touch.clientY }
      setState((prev) => ({
        ...prev,
        panX: prev.panX + dx,
        panY: prev.panY + dy,
      }))
    } else if (e.touches.length === 2 && touchStartDistRef.current && touchStartCenterRef.current) {
      const t1 = e.touches[0]
      const t2 = e.touches[1]
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY)
      const center = {
        x: (t1.clientX + t2.clientX) / 2,
        y: (t1.clientY + t2.clientY) / 2,
      }

      const scaleChange = dist / touchStartDistRef.current
      touchStartDistRef.current = dist

      const s = stateRef.current
      const newZoom = Math.min(5, Math.max(0.15, s.zoom * scaleChange))

      const dx = center.x - touchStartCenterRef.current.x
      const dy = center.y - touchStartCenterRef.current.y
      touchStartCenterRef.current = center

      setState((prev) => ({
        ...prev,
        zoom: Math.round(newZoom * 100) / 100,
        panX: prev.panX + dx,
        panY: prev.panY + dy,
      }))
    }
  }, [])

  const handleTouchEnd = useCallback(() => {
    isPanningRef.current = false
    touchStartDistRef.current = null
    touchStartCenterRef.current = null
  }, [])

  return {
    ...state,
    isSpacePressed,
    setPan,
    setZoom,
    zoomIn,
    zoomOut,
    selectElement,
    deselectAll,
    setTool,
    resetView,
    screenToCanvas,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
  }
}
