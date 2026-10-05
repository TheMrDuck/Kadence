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

  // ─────────────────────────────────────────────────────────────────────
  // POINTER PIPELINE — pan / pinch unified across mouse + touch
  // (replaces the legacy onMouse*/onTouch* handlers)
  // ─────────────────────────────────────────────────────────────────────
  const touchPointersRef = useRef(new Map<number, { x: number; y: number }>())
  const panMovedRef = useRef(false)

  // Returns true when the pan/pinch system claims this pointerdown
  const handlePanPointerDown = useCallback(
    (e: React.PointerEvent): boolean => {
      if (e.pointerType === 'touch') {
        const map = touchPointersRef.current
        map.set(e.pointerId, { x: e.clientX, y: e.clientY })

        if (map.size === 1) {
          if (stateRef.current.tool === 'select' || isSpacePressed) {
            isPanningRef.current = true
            panMovedRef.current = false
            lastPointerPosRef.current = { x: e.clientX, y: e.clientY }
            e.currentTarget.setPointerCapture(e.pointerId)
            return true
          }
          return false // pen/eraser touch belongs to the drawing overlay
        }
        if (map.size === 2) {
          // Two fingers → pinch takes over from single-finger pan
          isPanningRef.current = false
          const [a, b] = [...map.values()]
          touchStartDistRef.current = Math.hypot(a.x - b.x, a.y - b.y)
          touchStartCenterRef.current = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
          return true
        }
        return false
      }

      // Mouse: middle button, or left button while spacebar is held
      if (e.button === 1 || (e.button === 0 && isSpacePressed)) {
        e.preventDefault()
        isPanningRef.current = true
        panMovedRef.current = false
        lastPointerPosRef.current = { x: e.clientX, y: e.clientY }
        e.currentTarget.setPointerCapture(e.pointerId)
        return true
      }
      return false
    },
    [isSpacePressed]
  )

  // Returns true when this pointermove belongs to pan/pinch
  const handlePanPointerMove = useCallback((e: React.PointerEvent): boolean => {
    if (e.pointerType === 'touch' && touchPointersRef.current.has(e.pointerId)) {
      touchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

      if (
        touchPointersRef.current.size >= 2 &&
        touchStartDistRef.current &&
        touchStartCenterRef.current
      ) {
        const [a, b] = [...touchPointersRef.current.values()]
        const dist = Math.hypot(a.x - b.x, a.y - b.y)
        const center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }

        const scaleChange = dist / touchStartDistRef.current
        touchStartDistRef.current = dist

        const s = stateRef.current
        const newZoom = Math.min(5, Math.max(0.15, s.zoom * scaleChange))
        const dx = center.x - touchStartCenterRef.current.x
        const dy = center.y - touchStartCenterRef.current.y
        touchStartCenterRef.current = center

        panMovedRef.current = true
        setState((prev) => ({
          ...prev,
          zoom: Math.round(newZoom * 100) / 100,
          panX: prev.panX + dx,
          panY: prev.panY + dy,
        }))
        return true
      }
    }

    if (isPanningRef.current) {
      const dx = e.clientX - lastPointerPosRef.current.x
      const dy = e.clientY - lastPointerPosRef.current.y
      if (Math.abs(dx) + Math.abs(dy) > 0) panMovedRef.current = true
      lastPointerPosRef.current = { x: e.clientX, y: e.clientY }
      setState((prev) => ({
        ...prev,
        panX: prev.panX + dx,
        panY: prev.panY + dy,
      }))
      return true
    }
    return false
  }, [])

  // Reports whether pan/pinch claimed the gesture and whether it actually
  // moved (a touch pan with no movement counts as a tap for the caller)
  const handlePanPointerUp = useCallback(
    (e: React.PointerEvent): { panning: boolean; moved: boolean } => {
      let wasPinching = false
      if (e.pointerType === 'touch') {
        wasPinching = touchPointersRef.current.size >= 2
        touchPointersRef.current.delete(e.pointerId)
        if (touchPointersRef.current.size < 2) {
          touchStartDistRef.current = null
          touchStartCenterRef.current = null
        }
      }

      const wasPanning = isPanningRef.current
      isPanningRef.current = false
      if (wasPanning) {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId)
        }
        return { panning: true, moved: panMovedRef.current }
      }
      return { panning: wasPinching, moved: true }
    },
    []
  )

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
    handlePanPointerDown,
    handlePanPointerMove,
    handlePanPointerUp,
  }
}
