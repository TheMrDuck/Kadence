'use client'

import { useRef, useCallback, useEffect, useState, useMemo } from 'react'
import { useJournalCanvas, type JournalTool } from '../hooks/useJournalCanvas'
import { useJournalDrawing } from '../hooks/useJournalDrawing'
import JournalToolbar, * as JournalToolbarExports from './JournalToolbar'
import JournalTextElement from './elements/JournalTextElement'
import JournalDrawingElement from './elements/JournalDrawingElement'
import JournalNoteElement from './elements/JournalNoteElement'
import GoalCard from './elements/GoalCard'
import HabitCard from './elements/HabitCard'
import TodoCard from './elements/TodoCard'
import FocusCard from './elements/FocusCard'
import EntityPicker from './EntityPicker'
import type { JournalElement, Stroke, DrawingContent, TextContent, NoteContent } from '@/types/journal'
import { sanitizeStrokes, type Point } from '../lib/stroke-math'
import { Lock, ZoomIn, ZoomOut, RotateCcw, Sparkles } from 'lucide-react'
import { toast } from 'sonner'

interface JournalCanvasProps {
  pageId: string
  elements: JournalElement[]
  onUpdateElement?: (id: string, changes: Partial<JournalElement>) => void
  onDeleteElement?: (id: string) => void
}

type ResizeHandle = 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w'

function strokeToPath(stroke: Stroke): string {
  if (!stroke.points || stroke.points.length === 0) return ''
  if (stroke.points.length === 1) {
    const p = stroke.points[0]
    return `M ${p.x} ${p.y} L ${p.x + 0.1} ${p.y + 0.1}`
  }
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

export default function JournalCanvas({
  pageId,
  elements: initialElements,
  onUpdateElement: externalUpdateElement,
  onDeleteElement: externalDeleteElement,
}: JournalCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const isInteractingWithElement = useRef(false)

  // Local elements state for instant optimistic updates
  const [elements, setElements] = useState<JournalElement[]>(initialElements)
  const elementsRef = useRef(elements)
  elementsRef.current = elements

  // Sync when initialElements changes (e.g. page navigation)
  useEffect(() => {
    setElements(initialElements)
  }, [initialElements])

  // Drawing settings
  const [penColor, setPenColor] = useState(JournalToolbarExports.INK_PALETTE[0].color)
  const [penWidth, setPenWidth] = useState(JournalToolbarExports.PEN_SIZES[0].width)

  // Entity Picker state
  const [entityPicker, setEntityPicker] = useState<{
    type: 'goal' | 'habit' | 'todo' | 'focus'
    x: number
    y: number
  } | null>(null)

  // Canvas View & Tool Hook
  const {
    panX,
    panY,
    zoom,
    selectedElementId,
    tool,
    isSpacePressed,
    selectElement,
    deselectAll,
    setTool,
    setZoom,
    zoomIn,
    zoomOut,
    resetView,
    screenToCanvas,
    handlePanPointerDown,
    handlePanPointerMove,
    handlePanPointerUp,
  } = useJournalCanvas(canvasRef)

  // Find active drawing element for page
  const drawingElement = useMemo(
    () => initialElements.find((el) => el.type === 'drawing'),
    [initialElements]
  )

  const drawingElementIdRef = useRef<string | null>(drawingElement?.id || null)

  const initialStrokes = useMemo(() => {
    if (!drawingElement) return []
    let content = drawingElement.content as any
    if (typeof content === 'string') {
      try {
        content = JSON.parse(content)
      } catch {
        content = {}
      }
    }
    return content && Array.isArray(content.strokes) ? sanitizeStrokes(content.strokes) : []
  }, [drawingElement])

  // Callback when drawings are updated
  const handleStrokesChange = useCallback(
    async (newStrokes: Stroke[]) => {
      const updatedContent: DrawingContent = {
        type: 'drawing',
        version: 1,
        strokes: newStrokes,
      }

      if (drawingElementIdRef.current) {
        const id = drawingElementIdRef.current
        setElements((prev) =>
          prev.map((el) => (el.id === id ? { ...el, content: updatedContent } : el))
        )

        try {
          await fetch(`/api/journal/pages/${pageId}/elements/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content: updatedContent }),
          })
        } catch {
          // Failed to sync strokes - handled by retry logic
        }
      } else if (newStrokes.length > 0) {
        // Create initial drawing element for page
        const newDrawing: Partial<JournalElement> = {
          type: 'drawing',
          x: -2000,
          y: -2000,
          width: 5000,
          height: 5000,
          rotation: 0,
          zIndex: 1,
          content: updatedContent,
        }

        try {
          const res = await fetch(`/api/journal/pages/${pageId}/elements`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newDrawing),
          })
          if (res.ok) {
            const { data } = await res.json()
            if (data) {
              drawingElementIdRef.current = data.id
              setElements((prev) => [data, ...prev])
            }
          }
        } catch {
          // Failed to create drawing element
        }
      }
    },
    [pageId]
  )

  // Editing state for elements
  const [editingElementId, setEditingElementId] = useState<string | null>(null)
  const lastClickTimeRef = useRef<{ id: string; time: number } | null>(null)

  // Drawing Hook — RAF preview feeds a raw DOM path; committed strokes are
  // the only React state that changes
  const activePreviewPathRef = useRef<SVGPathElement>(null)
  const eraserCursorRef = useRef<HTMLDivElement>(null)

  const handleActiveStrokeUpdate = useCallback(
    (points: Point[] | null) => {
      const path = activePreviewPathRef.current
      if (!path) return
      if (!points || points.length < 2) {
        path.setAttribute('d', '')
        return
      }
      path.setAttribute(
        'd',
        strokeToPath({ points, color: penColor, width: penWidth, tool: 'pen' })
      )
    },
    [penColor, penWidth]
  )

  const {
    isDrawing,
    isErasing,
    visibleStrokes,
    canUndo: canUndoDrawing,
    canRedo: canRedoDrawing,
    startStroke,
    addPoint,
    endStroke,
    startEraser,
    moveEraser,
    endEraser,
    undo: undoDrawing,
    redo: redoDrawing,
    setStrokesDirect,
  } = useJournalDrawing({
    color: penColor,
    strokeWidth: penWidth,
    tool: tool === 'eraser' ? 'eraser' : 'pen',
    eraserRadius: 16,
    initialStrokes,
    onStrokesChange: handleStrokesChange,
    onActiveStrokeUpdate: handleActiveStrokeUpdate,
  })

  // Sync strokes on page change or initial page load
  useEffect(() => {
    if (drawingElement) {
      drawingElementIdRef.current = drawingElement.id
    }
    if (initialStrokes.length > 0) {
      setStrokesDirect(initialStrokes)
    }
  }, [initialStrokes, drawingElement, setStrokesDirect])

  const pendingUpdatesRef = useRef<Map<string, Partial<JournalElement>>>(new Map())

  // Server element updater with keepalive so requests survive navigation/unmount
  const updateElementOnServer = useCallback(
    async (id: string, changes: Partial<JournalElement>) => {
      if (id.startsWith('temp_')) {
        const existing = pendingUpdatesRef.current.get(id) || {}
        pendingUpdatesRef.current.set(id, { ...existing, ...changes })
        return
      }
      const body = JSON.stringify(changes)
      try {
        const res = await fetch(`/api/journal/pages/${pageId}/elements/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body,
          keepalive: true,
        })
        if (!res.ok) {
          const errorText = await res.text().catch(() => 'Unknown error')
          throw new Error(`Server error: ${res.status} ${errorText}`)
        }
      } catch (err) {
        // Re-throw so calling code can handle it if needed
        throw err
      }
    },
    [pageId]
  )

  // Optimistic update element
  const handleUpdateElement = useCallback(
    (id: string, changes: Partial<JournalElement>) => {
      setElements((prev) =>
        prev.map((el) => (el.id === id ? { ...el, ...changes } : el))
      )
      externalUpdateElement?.(id, changes)
      updateElementOnServer(id, changes)
    },
    [externalUpdateElement, updateElementOnServer]
  )

  // Delete element
  const handleDeleteElement = useCallback(
    async (id: string) => {
      const el = elementsRef.current.find((e) => e.id === id)
      if (el?.locked) {
        toast.error('Element is locked')
        return
      }

      setElements((prev) => prev.filter((e) => e.id !== id))
      deselectAll()
      externalDeleteElement?.(id)

      try {
        const res = await fetch(`/api/journal/pages/${pageId}/elements/${id}`, {
          method: 'DELETE',
        })
        if (res.ok) {
          toast.success('Element deleted')
        } else {
          toast.error('Failed to delete element')
        }
      } catch {
        toast.error('Network error deleting element')
      }
    },
    [pageId, deselectAll, externalDeleteElement]
  )

  // Bring selected element to front
  const bringToFront = useCallback(
    (id: string) => {
      setElements((prev) => {
        const target = prev.find((e) => e.id === id)
        if (!target) return prev
        const maxZ = Math.max(...prev.map((e) => e.zIndex || 0), 0)
        if (target.zIndex >= maxZ) return prev
        const newZ = maxZ + 1
        updateElementOnServer(id, { zIndex: newZ })
        return prev.map((e) => (e.id === id ? { ...e, zIndex: newZ } : e))
      })
    },
    [updateElementOnServer]
  )

  // ============================================
  // ELEMENT DRAGGING SYSTEM
  // ============================================
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const dragStartRef = useRef<{
    startX: number
    startY: number
    elementInitialX: number
    elementInitialY: number
  } | null>(null)

  const startDrag = useCallback(
    (e: React.PointerEvent, element: JournalElement) => {
      if (element.locked || tool === 'pen' || tool === 'eraser') return

      // Don't start drag if clicking on interactive elements (buttons, inputs, color pickers, etc.)
      const target = e.target as HTMLElement
      if (target.closest('button, input, textarea, select, a, [role="button"], [data-no-drag]')) return

      e.stopPropagation()
      selectElement(element.id)
      bringToFront(element.id)

      const targetEl = e.currentTarget as HTMLElement
      targetEl.setPointerCapture(e.pointerId)

      setDraggingId(element.id)
      dragStartRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        elementInitialX: element.x,
        elementInitialY: element.y,
      }
      isInteractingWithElement.current = true
    },
    [tool, selectElement, bringToFront]
  )

  const onDragMove = useCallback(
    (e: React.PointerEvent) => {
      if (!draggingId || !dragStartRef.current) return
      e.stopPropagation()

      const dx = (e.clientX - dragStartRef.current.startX) / zoom
      const dy = (e.clientY - dragStartRef.current.startY) / zoom

      const newX = Math.round(dragStartRef.current.elementInitialX + dx)
      const newY = Math.round(dragStartRef.current.elementInitialY + dy)

      setElements((prev) =>
        prev.map((el) => (el.id === draggingId ? { ...el, x: newX, y: newY } : el))
      )
    },
    [draggingId, zoom]
  )

  const endDrag = useCallback(
    (e: React.PointerEvent) => {
      if (!draggingId) return
      e.stopPropagation()

      const el = elementsRef.current.find((e) => e.id === draggingId)
      if (el) {
        handleUpdateElement(draggingId, { x: el.x, y: el.y })
      }

      setDraggingId(null)
      dragStartRef.current = null
      setTimeout(() => {
        isInteractingWithElement.current = false
      }, 50)
    },
    [draggingId, handleUpdateElement]
  )

  // ============================================
  // ELEMENT RESIZING SYSTEM
  // ============================================
  const [resizing, setResizing] = useState<{
    id: string
    handle: ResizeHandle
    startX: number
    startY: number
    initX: number
    initY: number
    initW: number
    initH: number
  } | null>(null)

  const startResize = useCallback(
    (e: React.PointerEvent, handle: ResizeHandle, element: JournalElement) => {
      if (element.locked) return
      e.stopPropagation()
      const target = e.currentTarget as HTMLElement
      target.setPointerCapture(e.pointerId)

      setResizing({
        id: element.id,
        handle,
        startX: e.clientX,
        startY: e.clientY,
        initX: element.x,
        initY: element.y,
        initW: element.width,
        initH: element.height,
      })
      isInteractingWithElement.current = true
    },
    []
  )

  const onResizeMove = useCallback(
    (e: React.PointerEvent) => {
      if (!resizing) return
      e.stopPropagation()

      const dx = (e.clientX - resizing.startX) / zoom
      const dy = (e.clientY - resizing.startY) / zoom

      let { initX, initY, initW, initH, handle, id } = resizing
      let newX = initX
      let newY = initY
      let newW = initW
      let newH = initH

      const MIN_SIZE = 40

      if (handle.includes('e')) newW = Math.max(MIN_SIZE, initW + dx)
      if (handle.includes('s')) newH = Math.max(MIN_SIZE, initH + dy)
      if (handle.includes('w')) {
        const potentialW = initW - dx
        if (potentialW >= MIN_SIZE) {
          newW = potentialW
          newX = initX + dx
        }
      }
      if (handle.includes('n')) {
        const potentialH = initH - dy
        if (potentialH >= MIN_SIZE) {
          newH = potentialH
          newY = initY + dy
        }
      }

      setElements((prev) =>
        prev.map((el) =>
          el.id === id
            ? {
                ...el,
                x: Math.round(newX),
                y: Math.round(newY),
                width: Math.round(newW),
                height: Math.round(newH),
              }
            : el
        )
      )
    },
    [resizing, zoom]
  )

  const endResize = useCallback(
    (e: React.PointerEvent) => {
      if (!resizing) return
      e.stopPropagation()

      const el = elementsRef.current.find((e) => e.id === resizing.id)
      if (el) {
        handleUpdateElement(resizing.id, {
          x: el.x,
          y: el.y,
          width: el.width,
          height: el.height,
        })
      }

      setResizing(null)
      setTimeout(() => {
        isInteractingWithElement.current = false
      }, 50)
    },
    [resizing, handleUpdateElement]
  )

  // ============================================
  // ELEMENT ROTATION SYSTEM
  // ============================================
  const [rotating, setRotating] = useState<{
    id: string
    centerX: number
    centerY: number
    initAngle: number
    initElementAngle: number
  } | null>(null)

  const startRotate = useCallback(
    (e: React.PointerEvent, element: JournalElement) => {
      if (element.locked) return
      e.stopPropagation()
      const target = e.currentTarget as HTMLElement
      target.setPointerCapture(e.pointerId)

      const rect = canvasRef.current?.getBoundingClientRect()
      if (!rect) return

      // Center in screen pixels
      const centerScreenX = rect.left + panX + (element.x + element.width / 2) * zoom
      const centerScreenY = rect.top + panY + (element.y + element.height / 2) * zoom

      const currentAngleRad = Math.atan2(e.clientY - centerScreenY, e.clientX - centerScreenX)
      const currentAngleDeg = (currentAngleRad * 180) / Math.PI

      setRotating({
        id: element.id,
        centerX: centerScreenX,
        centerY: centerScreenY,
        initAngle: currentAngleDeg,
        initElementAngle: element.rotation || 0,
      })
      isInteractingWithElement.current = true
    },
    [panX, panY, zoom]
  )

  const onRotateMove = useCallback(
    (e: React.PointerEvent) => {
      if (!rotating) return
      e.stopPropagation()

      const angleRad = Math.atan2(e.clientY - rotating.centerY, e.clientX - rotating.centerX)
      const angleDeg = (angleRad * 180) / Math.PI

      const delta = angleDeg - rotating.initAngle
      let newRotation = Math.round((rotating.initElementAngle + delta) % 360)
      if (newRotation > 180) newRotation -= 360
      if (newRotation < -180) newRotation += 360

      setElements((prev) =>
        prev.map((el) => (el.id === rotating.id ? { ...el, rotation: newRotation } : el))
      )
    },
    [rotating]
  )

  const endRotate = useCallback(
    (e: React.PointerEvent) => {
      if (!rotating) return
      e.stopPropagation()

      const el = elementsRef.current.find((e) => e.id === rotating.id)
      if (el) {
        handleUpdateElement(rotating.id, { rotation: el.rotation })
      }

      setRotating(null)
      setTimeout(() => {
        isInteractingWithElement.current = false
      }, 50)
    },
    [rotating, handleUpdateElement]
  )

  // ============================================
  // DRAWING INTERACTION OVERLAY (pen / eraser)
  // Owns pointer capture so strokes commit even when the pointer leaves
  // the canvas window, and cards never see draw events.
  // ============================================
  const handleDrawPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0) return
      if (isSpacePressed) return // spacebar belongs to the pan pipeline

      const rect = canvasRef.current?.getBoundingClientRect()
      if (!rect) return

      e.currentTarget.setPointerCapture(e.pointerId)
      const { x, y } = screenToCanvas(e.clientX, e.clientY, rect)
      if (tool === 'pen') startStroke(x, y)
      else if (tool === 'eraser') startEraser(x, y)
    },
    [isSpacePressed, tool, screenToCanvas, startStroke, startEraser]
  )

  const handleDrawPointerMove = useCallback(
    (e: React.PointerEvent) => {
      const rect = canvasRef.current?.getBoundingClientRect()
      if (!rect) return

      if (tool === 'pen' || tool === 'eraser') {
        const { x, y } = screenToCanvas(e.clientX, e.clientY, rect)
        if (tool === 'pen') addPoint(x, y)
        else moveEraser(x, y)
      }

      // Eraser radius cursor tracks the pointer in screen space
      if (tool === 'eraser' && eraserCursorRef.current) {
        eraserCursorRef.current.style.transform = `translate(${e.clientX - rect.left - 16}px, ${e.clientY - rect.top - 16}px)`
      }
    },
    [tool, screenToCanvas, addPoint, moveEraser]
  )

  const handleDrawPointerUp = useCallback(
    (e: React.PointerEvent) => {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId)
      }
      if (tool === 'pen') endStroke()
      else if (tool === 'eraser') endEraser()
    },
    [tool, endStroke, endEraser]
  )

  // ============================================
  // CANVAS POINTER & CREATION HANDLERS
  // ============================================
  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent) => {
      // Pan / pinch pipeline first (middle button, space+drag, touch)
      if (handlePanPointerDown(e)) return

      // Ignore middle/right mouse buttons - only left click (button 0) should interact
      if (e.button !== 0) return

      // Drawing is owned by the interaction overlay above; never start a
      // stroke or creation gesture from the root while a draw tool is active
      if (tool === 'pen' || tool === 'eraser') return

      const rect = canvasRef.current?.getBoundingClientRect()
      if (!rect) return

      const { x: canvasX, y: canvasY } = screenToCanvas(e.clientX, e.clientY, rect)

      const isInteractive = Boolean((e.target as HTMLElement).closest('[data-element-id], button, input, textarea, .no-canvas-click'))

      // If clicking canvas background
      if (!isInteractive) {
        deselectAll()

        if (tool === 'text') {
          const tempId = `temp_${Date.now()}`
          const newElement = {
            type: 'text' as const,
            x: Math.round(canvasX - 100),
            y: Math.round(canvasY - 20),
            width: 260,
            height: 60,
            rotation: 0,
            zIndex: elementsRef.current.length + 1,
            content: {
              type: 'text' as const,
              text: '',
              fontSize: 16,
              fontWeight: 'normal' as const,
              fontStyle: 'normal' as const,
              color: 'inherit',
            },
          }

          const optimisticElement: JournalElement = {
            id: tempId,
            pageId,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            locked: false,
            ...newElement,
          }

          setElements((prev) => [...prev, optimisticElement])
          selectElement(tempId)
          setEditingElementId(tempId)
          setTool('select')

          fetch(`/api/journal/pages/${pageId}/elements`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newElement),
          })
            .then((res) => res.json())
            .then(({ data, error }) => {
              if (error) {
                toast.error(error)
                setElements((prev) => prev.filter((e) => e.id !== tempId))
                pendingUpdatesRef.current.delete(tempId)
              } else if (data) {
                const currentEl = elementsRef.current.find((e) => e.id === tempId)
                const currentContent = currentEl?.content

                setElements((prev) =>
                  prev.map((e) => (e.id === tempId ? { ...e, id: data.id } : e))
                )
                selectElement(data.id)
                setEditingElementId((curr) => (curr === tempId ? data.id : curr))

                const pending = pendingUpdatesRef.current.get(tempId)
                pendingUpdatesRef.current.delete(tempId)

                if (pending) {
                  updateElementOnServer(data.id, pending)
                } else if (currentContent && JSON.stringify(currentContent) !== JSON.stringify(newElement.content)) {
                  updateElementOnServer(data.id, { content: currentContent })
                }
              }
            })
            .catch(() => {
              toast.error('Failed to create text')
              setElements((prev) => prev.filter((e) => e.id !== tempId))
              pendingUpdatesRef.current.delete(tempId)
            })
        } else if (tool === 'note') {
          const tempId = `temp_${Date.now()}`
          const newElement = {
            type: 'note' as const,
            x: Math.round(canvasX - 100),
            y: Math.round(canvasY - 100),
            width: 220,
            height: 220,
            rotation: 0,
            zIndex: elementsRef.current.length + 1,
            content: {
              type: 'note' as const,
              text: '',
              color: 'wheat',
              fontSize: 14,
            },
          }

          const optimisticElement: JournalElement = {
            id: tempId,
            pageId,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            locked: false,
            ...newElement,
          }

          setElements((prev) => [...prev, optimisticElement])
          selectElement(tempId)
          setEditingElementId(tempId)
          setTool('select')

          fetch(`/api/journal/pages/${pageId}/elements`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newElement),
          })
            .then((res) => res.json())
            .then(({ data, error }) => {
              if (error) {
                toast.error(error)
                setElements((prev) => prev.filter((e) => e.id !== tempId))
                pendingUpdatesRef.current.delete(tempId)
              } else if (data) {
                const currentEl = elementsRef.current.find((e) => e.id === tempId)
                const currentContent = currentEl?.content

                setElements((prev) =>
                  prev.map((e) => (e.id === tempId ? { ...e, id: data.id } : e))
                )
                selectElement(data.id)
                setEditingElementId((curr) => (curr === tempId ? data.id : curr))

                const pending = pendingUpdatesRef.current.get(tempId)
                pendingUpdatesRef.current.delete(tempId)

                if (pending) {
                  updateElementOnServer(data.id, pending)
                } else if (currentContent && JSON.stringify(currentContent) !== JSON.stringify(newElement.content)) {
                  updateElementOnServer(data.id, { content: currentContent })
                }
              }
            })
            .catch(() => {
              toast.error('Failed to create note')
              setElements((prev) => prev.filter((e) => e.id !== tempId))
              pendingUpdatesRef.current.delete(tempId)
            })
        } else if (tool === 'image') {
          fileInputRef.current?.click()
        } else if (tool === 'goal' || tool === 'habit' || tool === 'todo' || tool === 'focus') {
          setEntityPicker({ type: tool, x: canvasX, y: canvasY })
        }
      }
    },
    [tool, pageId, selectElement, deselectAll, setTool, screenToCanvas, handlePanPointerDown, updateElementOnServer]
  )

  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (handlePanPointerMove(e)) return
      if (resizing) {
        onResizeMove(e)
        return
      }
      if (rotating) {
        onRotateMove(e)
        return
      }
      if (draggingId) {
        onDragMove(e)
        return
      }
    },
    [resizing, rotating, draggingId, handlePanPointerMove, onResizeMove, onRotateMove, onDragMove]
  )

  const handleCanvasPointerUp = useCallback(
    (e: React.PointerEvent) => {
      const pan = handlePanPointerUp(e)
      if (pan.panning) {
        // A single-finger tap in select mode with no movement = deselect
        if (!pan.moved && e.pointerType === 'touch' && tool === 'select') {
          deselectAll()
        }
        return
      }
      if (resizing) {
        endResize(e)
        return
      }
      if (rotating) {
        endRotate(e)
        return
      }
      if (draggingId) {
        endDrag(e)
        return
      }
    },
    [resizing, rotating, draggingId, tool, handlePanPointerUp, endResize, endRotate, endDrag, deselectAll]
  )

  // ============================================
  // IMAGE UPLOAD HANDLER
  // ============================================
  const handleImageUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      const formData = new FormData()
      formData.append('file', file)

      const toastId = toast.loading('Uploading image...')

      try {
        const res = await fetch('/api/journal/images', {
          method: 'POST',
          body: formData,
        })

        if (res.ok) {
          const { data } = await res.json()

          // Calculate center of current viewport in logical coordinates
          const rect = canvasRef.current?.getBoundingClientRect() || { width: 800, height: 600 }
          const centerX = -panX / zoom + rect.width / 2 / zoom
          const centerY = -panY / zoom + rect.height / 2 / zoom

          const newElement = {
            type: 'image' as const,
            x: Math.round(centerX - 160),
            y: Math.round(centerY - 120),
            width: 320,
            height: 240,
            rotation: 0,
            zIndex: elementsRef.current.length + 1,
            content: {
              type: 'image' as const,
              assetId: data.filename,
              filename: data.filename,
              alt: file.name,
              originalWidth: 320,
              originalHeight: 240,
            },
          }

          const createRes = await fetch(`/api/journal/pages/${pageId}/elements`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newElement),
          })

          if (createRes.ok) {
            const { data: created } = await createRes.json()
            if (created) {
              setElements((prev) => [...prev, created])
              selectElement(created.id)
              setTool('select')
              toast.success('Image added', { id: toastId })
            }
          } else {
            toast.error('Failed to create image element', { id: toastId })
          }
        } else {
          const err = await res.json().catch(() => ({}))
          toast.error(err.error || 'Failed to upload image', { id: toastId })
        }
      } catch {
        toast.error('Upload failed', { id: toastId })
      }

      e.target.value = ''
    },
    [panX, panY, zoom, pageId, selectElement, setTool]
  )

  // ============================================
  // ENTITY SELECT HANDLER
  // ============================================
  const handleEntitySelect = useCallback(
    async (id: string, displayName: string, extra?: { duration?: number; goalName?: string; goalId?: string; goalColor?: string }) => {
      if (!entityPicker) return

      const typeMap = {
        goal: 'goal' as const,
        habit: 'habit' as const,
        todo: 'todo' as const,
        focus: 'focus-session' as const,
      }

      const selectedType = typeMap[entityPicker.type]

      const newElement = {
        type: selectedType,
        x: Math.round(entityPicker.x - 110),
        y: Math.round(entityPicker.y - 50),
        width: 220,
        height: 105,
        rotation: 0,
        zIndex: elementsRef.current.length + 1,
        content: {
          type: selectedType,
          sourceId: id,
          displayName,
          ...(extra?.duration ? { duration: extra.duration } : {}),
          ...(extra?.goalName ? { goalName: extra.goalName } : {}),
          ...(extra?.goalId ? { goalId: extra.goalId } : {}),
          ...(extra?.goalColor ? { goalColor: extra.goalColor } : {}),
        },
      }

      try {
        const createRes = await fetch(`/api/journal/pages/${pageId}/elements`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newElement),
        })

        if (createRes.ok) {
          const { data: created } = await createRes.json()
          if (created) {
            setElements((prev) => [...prev, created])
            selectElement(created.id)
            setTool('select')
            toast.success(`Linked ${entityPicker.type}`)
          }
        } else {
          toast.error('Failed to place card')
        }
      } catch {
        toast.error('Network error creating card')
      }

      setEntityPicker(null)
    },
    [entityPicker, pageId, selectElement, setTool]
  )

  // ============================================
  // KEYBOARD SHORTCUTS
  // ============================================
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in inputs/textareas
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target as HTMLElement).isContentEditable
      ) {
        return
      }

      // Tool shortcuts
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.key === 'v' || e.key === 'V') setTool('select')
        if (e.key === 'p' || e.key === 'P') setTool('pen')
        if (e.key === 'e' || e.key === 'E') setTool('eraser')
        if (e.key === 't' || e.key === 'T') setTool('text')
        if (e.key === 'n' || e.key === 'N') setTool('note')
        if (e.key === 'i' || e.key === 'I') setTool('image')
        if (e.key === 'g' || e.key === 'G') setTool('goal')
        if (e.key === 'h' || e.key === 'H') setTool('habit')
        if (e.key === 'd' || e.key === 'D') setTool('todo')
        if (e.key === 'f' || e.key === 'F') setTool('focus')
      }

      // Delete key
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedElementId) {
          e.preventDefault()
          handleDeleteElement(selectedElementId)
        }
      }

      // Escape
      if (e.key === 'Escape') {
        deselectAll()
        setTool('select')
      }

      // Shift + L to toggle lock
      if (e.key === 'L' && e.shiftKey && selectedElementId) {
        e.preventDefault()
        const el = elementsRef.current.find((item) => item.id === selectedElementId)
        if (el) {
          handleUpdateElement(el.id, { locked: !el.locked })
          toast(el.locked ? 'Element unlocked' : 'Element locked')
        }
      }

      // Undo / Redo
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault()
        if (canUndoDrawing) undoDrawing()
      }
      if (
        ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'z' || e.key === 'Z')) ||
        ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y'))
      ) {
        e.preventDefault()
        if (canRedoDrawing) redoDrawing()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    selectedElementId,
    canUndoDrawing,
    canRedoDrawing,
    undoDrawing,
    redoDrawing,
    handleDeleteElement,
    handleUpdateElement,
    deselectAll,
    setTool,
  ])

  const selectedElement = elements.find((el) => el.id === selectedElementId)

  return (
    <div
      ref={canvasRef}
      className={`journal-canvas relative w-full h-full overflow-hidden select-none touch-none ${
        isSpacePressed || tool === 'select'
          ? 'cursor-default'
          : tool === 'pen' || tool === 'eraser'
          ? 'cursor-crosshair'
          : 'cursor-default'
      }`}
      style={{
        backgroundColor: 'hsl(var(--paper-10, 42 22% 94%))',
        backgroundImage: `
          linear-gradient(to right, hsl(var(--border, 38 15% 80%) / 0.35) 1px, transparent 1px),
          linear-gradient(to bottom, hsl(var(--border, 38 15% 80%) / 0.35) 1px, transparent 1px)
        `,
        backgroundSize: `${32 * zoom}px ${32 * zoom}px`,
        backgroundPosition: `${panX}px ${panY}px`,
      }}
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handleCanvasPointerMove}
      onPointerUp={handleCanvasPointerUp}
      onPointerCancel={handleCanvasPointerUp}
    >
      {/* Hidden file input for image uploads */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleImageUpload}
      />

      {/* Floating Dynamic Toolbar */}
      <JournalToolbar
        tool={tool}
        onToolChange={(newTool) => {
          if (newTool === 'image') {
            fileInputRef.current?.click()
            setTool('select')
          } else {
            setTool(newTool)
          }
        }}
        penColor={penColor}
        onPenColorChange={setPenColor}
        penWidth={penWidth}
        onPenWidthChange={setPenWidth}
        onUndo={undoDrawing}
        onRedo={redoDrawing}
        canUndo={canUndoDrawing}
        canRedo={canRedoDrawing}
        onResetView={resetView}
        showElementActions={selectedElementId !== null && selectedElement?.type !== 'drawing'}
        isLocked={selectedElement?.locked ?? false}
        onLockToggle={() => {
          if (selectedElement) {
            handleUpdateElement(selectedElement.id, { locked: !selectedElement.locked })
            toast(selectedElement.locked ? 'Element unlocked' : 'Element locked')
          }
        }}
        onDeleteElement={() => {
          if (selectedElementId) handleDeleteElement(selectedElementId)
        }}
      />

      {/* Canvas Transform Layer */}
      <div
        className="journal-canvas-layer absolute inset-0 origin-top-left pointer-events-auto"
        style={{
          transform: `translate3d(${panX}px, ${panY}px, 0) scale(${zoom})`,
        }}
      >
        {/* Drawing strokes layer (persistent ink only — legacy eraser
            "whiteout" strokes are stripped by sanitizeStrokes) */}
        <svg
          className="journal-drawing-svg absolute inset-0 w-full h-full pointer-events-none overflow-visible"
          style={{ zIndex: 1 }}
        >
          {visibleStrokes.map((stroke, i) => (
            <path
              key={i}
              d={strokeToPath(stroke)}
              stroke={stroke.color || 'var(--ink-00, #1f1508)'}
              strokeWidth={stroke.width || 3}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ))}

          {/* Live active-stroke preview — updated via RAF through a raw DOM
              ref so pointer moves never re-render the canvas */}
          <path
            ref={activePreviewPathRef}
            d=""
            stroke={penColor}
            strokeWidth={penWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            data-testid="active-preview"
          />
        </svg>

        {/* Canvas Elements (Text, Notes, Cards, Images) */}
        {elements
          .filter((el) => el.type !== 'drawing')
          .map((element) => {
            const isSelected = selectedElementId === element.id
            const isLocked = element.locked

            return (
              <div
                key={element.id}
                data-element-id={element.id}
                onPointerDown={(e) => startDrag(e, element)}
                onClick={(e) => {
                  e.stopPropagation()
                  selectElement(element.id)
                  bringToFront(element.id)

                  const now = Date.now()
                  if (
                    lastClickTimeRef.current &&
                    lastClickTimeRef.current.id === element.id &&
                    now - lastClickTimeRef.current.time < 500
                  ) {
                    if (!isLocked) {
                      setEditingElementId(element.id)
                    }
                    lastClickTimeRef.current = null
                  } else {
                    lastClickTimeRef.current = { id: element.id, time: now }
                  }
                }}
                className={`absolute group transition-shadow ${
                  isSelected
                    ? 'ring-2 ring-primary ring-offset-2 ring-offset-background z-30'
                    : isLocked
                    ? 'opacity-85 filter grayscale-15'
                    : 'hover:ring-1 hover:ring-border'
                }`}
                style={{
                  left: element.x,
                  top: element.y,
                  width: element.width,
                  height: element.height,
                  transform: `rotate(${element.rotation || 0}deg)`,
                  zIndex: element.zIndex || 2,
                  cursor: isLocked ? 'default' : tool === 'select' ? 'move' : 'default',
                }}
              >
                {/* Element Type Renderers */}
                {element.type === 'text' && (
                  <JournalTextElement
                    element={element}
                    isSelected={isSelected}
                    isEditing={editingElementId === element.id}
                    onEditingChange={(editing) =>
                      setEditingElementId(editing ? element.id : null)
                    }
                    onUpdate={(changes) => handleUpdateElement(element.id, changes)}
                  />
                )}

                {element.type === 'note' && (
                  <JournalNoteElement
                    element={element}
                    isSelected={isSelected}
                    isEditing={editingElementId === element.id}
                    onEditingChange={(editing) =>
                      setEditingElementId(editing ? element.id : null)
                    }
                    onUpdate={(changes) => handleUpdateElement(element.id, changes)}
                  />
                )}

                {element.type === 'image' && 'filename' in element.content && (
                  <div className="w-full h-full bg-card/60 backdrop-blur-xs rounded-xl shadow-xs border border-border/60 overflow-hidden select-none">
                    {/* eslint-disable-next-line @next/next/no-img-element -- authenticated endpoint requires <img> */}
                    <img
                      src={`/api/journal/images/${element.content.filename}`}
                      alt={'alt' in element.content ? String(element.content.alt) : 'Journal image'}
                      loading="lazy"
                      className="w-full h-full object-cover pointer-events-none select-none"
                    />
                  </div>
                )}

                {element.type === 'goal' && <GoalCard element={element} />}
                {element.type === 'habit' && <HabitCard element={element} />}
                {element.type === 'todo' && <TodoCard element={element} />}
                {element.type === 'focus-session' && <FocusCard element={element} />}

                {/* Locked Badge Overlay */}
                {isLocked && (
                  <div
                    className="absolute top-1.5 right-1.5 p-1 rounded-md bg-background/90 border border-border shadow-xs text-muted-foreground z-10 pointer-events-none"
                    title="Element is locked. Press Shift+L to unlock"
                  >
                    <Lock size={12} />
                  </div>
                )}

                {/* Resize & Rotate Handles (when selected and unlocked) */}
                {isSelected && !isLocked && (
                  <>
                    {/* Rotate Handle */}
                    <div
                      onPointerDown={(e) => startRotate(e, element)}
                      className="absolute -top-7 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-card border-2 border-primary shadow-resting flex items-center justify-center cursor-grab active:cursor-grabbing hover:scale-115 transition-transform z-40"
                      title="Drag to rotate element"
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                    </div>
                    {/* Rotate Line Connector */}
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-0.5 h-3.5 bg-primary/60 pointer-events-none" />

                    {/* Corner Resize Handles */}
                    <div
                      onPointerDown={(e) => startResize(e, 'nw', element)}
                      className="absolute -top-2 -left-2 w-3.5 h-3.5 rounded-full bg-card border-2 border-primary shadow-xs cursor-nwse-resize hover:scale-125 transition-transform z-40"
                    />
                    <div
                      onPointerDown={(e) => startResize(e, 'ne', element)}
                      className="absolute -top-2 -right-2 w-3.5 h-3.5 rounded-full bg-card border-2 border-primary shadow-xs cursor-nesw-resize hover:scale-125 transition-transform z-40"
                    />
                    <div
                      onPointerDown={(e) => startResize(e, 'sw', element)}
                      className="absolute -bottom-2 -left-2 w-3.5 h-3.5 rounded-full bg-card border-2 border-primary shadow-xs cursor-nesw-resize hover:scale-125 transition-transform z-40"
                    />
                    <div
                      onPointerDown={(e) => startResize(e, 'se', element)}
                      className="absolute -bottom-2 -right-2 w-3.5 h-3.5 rounded-full bg-card border-2 border-primary shadow-xs cursor-nwse-resize hover:scale-125 transition-transform z-40"
                    />

                    {/* Edge Resize Handles */}
                    <div
                      onPointerDown={(e) => startResize(e, 'n', element)}
                      className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-4 h-2.5 rounded-xs bg-card border border-primary cursor-ns-resize hover:scale-110 transition-transform z-40"
                    />
                    <div
                      onPointerDown={(e) => startResize(e, 's', element)}
                      className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-4 h-2.5 rounded-xs bg-card border border-primary cursor-ns-resize hover:scale-110 transition-transform z-40"
                    />
                    <div
                      onPointerDown={(e) => startResize(e, 'w', element)}
                      className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-4 rounded-xs bg-card border border-primary cursor-ew-resize hover:scale-110 transition-transform z-40"
                    />
                    <div
                      onPointerDown={(e) => startResize(e, 'e', element)}
                      className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-2.5 h-4 rounded-xs bg-card border border-primary cursor-ew-resize hover:scale-110 transition-transform z-40"
                    />
                  </>
                )}
              </div>
            )
          })}
      </div>

      {/* Drawing interaction overlay — active only for pen/eraser. Sits
          above the transform layer so cards/grid never receive draw events,
          and captures the pointer so strokes survive leaving the window. */}
      <div
        data-testid="draw-overlay"
        data-drawing={isDrawing || isErasing ? 'true' : 'false'}
        className="absolute inset-0 z-20 touch-none"
        style={{
          pointerEvents: tool === 'pen' || tool === 'eraser' ? 'auto' : 'none',
        }}
        onPointerDown={handleDrawPointerDown}
        onPointerMove={handleDrawPointerMove}
        onPointerUp={handleDrawPointerUp}
        onPointerCancel={handleDrawPointerUp}
      />

      {/* Visual eraser radius cursor (16px radius) */}
      {tool === 'eraser' && (
        <div
          ref={eraserCursorRef}
          data-testid="eraser-cursor"
          aria-hidden="true"
          className="absolute left-0 top-0 z-30 rounded-full border-2 border-primary/70 bg-primary/10 pointer-events-none"
          style={{ width: 32, height: 32, transform: 'translate(-100px, -100px)' }}
        />
      )}

      {/* Floating Zoom Controls & Percentage at bottom-right */}
      <div className="fixed bottom-4 right-4 z-40 bg-card/90 dark:bg-card/90 backdrop-blur-md border border-border/80 rounded-2xl shadow-hover p-1.5 flex items-center gap-1 text-xs">
        <button
          type="button"
          onClick={zoomOut}
          className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          title="Zoom out"
          aria-label="Zoom out"
        >
          <ZoomOut size={14} />
        </button>

        <button
          type="button"
          onClick={resetView}
          className="px-2 py-1 rounded-lg font-mono font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          title="Reset zoom to 100%"
          aria-label="Reset zoom"
        >
          {Math.round(zoom * 100)}%
        </button>

        <button
          type="button"
          onClick={zoomIn}
          className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          title="Zoom in"
          aria-label="Zoom in"
        >
          <ZoomIn size={14} />
        </button>
      </div>

      {/* Entity Picker Modal */}
      {entityPicker && (
        <EntityPicker
          type={entityPicker.type}
          onSelect={handleEntitySelect}
          onClose={() => setEntityPicker(null)}
        />
      )}
    </div>
  )
}
