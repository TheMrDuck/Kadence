'use client'

import { useRef, useCallback, useEffect, useState } from 'react'
import { useJournalCanvas } from '../hooks/useJournalCanvas'
import { useJournalDrawing } from '../hooks/useJournalDrawing'
import JournalToolbar from './JournalToolbar'
import JournalTextElement from './elements/JournalTextElement'
import JournalDrawingElement from './elements/JournalDrawingElement'
import JournalNoteElement from './elements/JournalNoteElement'
import GoalCard from './elements/GoalCard'
import HabitCard from './elements/HabitCard'
import TodoCard from './elements/TodoCard'
import FocusCard from './elements/FocusCard'
import EntityPicker from './EntityPicker'
import type { JournalElement } from '@/types/journal'
import { Lock } from 'lucide-react'
import { toast } from 'sonner'

interface JournalCanvasProps {
  pageId: string
  elements: JournalElement[]
  onUpdateElement: (id: string, changes: Partial<JournalElement>) => void
  onDeleteElement: (id: string) => void
}

export default function JournalCanvas({
  pageId,
  elements,
  onUpdateElement,
  onDeleteElement,
}: JournalCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [entityPicker, setEntityPicker] = useState<{
    type: 'goal' | 'habit' | 'todo' | 'focus'
    x: number
    y: number
  } | null>(null)
  const {
    panX, panY, zoom, selectedElementId, tool,
    selectElement, deselectAll, setTool, resetView,
    screenToCanvas, handleWheel, handleMouseDown, handleMouseMove, handleMouseUp,
  } = useJournalCanvas()

  // Handle canvas click (deselect or create elements)
  const handleCanvasClick = useCallback((e: React.MouseEvent) => {
    if (e.target !== canvasRef.current) return

    deselectAll()

    const rect = canvasRef.current.getBoundingClientRect()
    const { x: canvasX, y: canvasY } = screenToCanvas(e.clientX, e.clientY, rect)

    if (tool === 'text') {
      const newElement = {
        type: 'text' as const,
        x: canvasX,
        y: canvasY,
        width: 200,
        height: 40,
        rotation: 0,
        zIndex: elements.length,
        content: {
          type: 'text' as const,
          text: '',
          fontSize: 16,
          fontWeight: 'normal' as const,
          fontStyle: 'normal' as const,
          color: '#000000',
        },
      }
      fetch(`/api/journal/pages/${pageId}/elements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newElement),
      }).then(res => res.json()).then(({ data, error }) => {
        if (error) {
          toast.error(error)
        } else if (data) {
          selectElement(data.id)
          setTool('select')
        }
      }).catch(() => {
        toast.error('Failed to create element')
      })
    } else if (tool === 'note') {
      const newElement = {
        type: 'note' as const,
        x: canvasX,
        y: canvasY,
        width: 200,
        height: 200,
        rotation: 0,
        zIndex: elements.length,
        content: {
          type: 'note' as const,
          text: '',
          color: 'wheat',
          fontSize: 14,
        },
      }
      fetch(`/api/journal/pages/${pageId}/elements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newElement),
      }).then(res => res.json()).then(({ data, error }) => {
        if (error) {
          toast.error(error)
        } else if (data) {
          selectElement(data.id)
          setTool('select')
        }
      }).catch(() => {
        toast.error('Failed to create element')
      })
    } else if (tool === 'image') {
      fileInputRef.current?.click()
    } else if (tool === 'goal' || tool === 'habit' || tool === 'todo' || tool === 'focus') {
      setEntityPicker({ type: tool, x: canvasX, y: canvasY })
    }
  }, [tool, elements.length, pageId, selectElement, setTool, deselectAll, screenToCanvas])

  // Handle image upload
  const handleImageUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await fetch('/api/journal/images', {
        method: 'POST',
        body: formData,
      })

      if (res.ok) {
        const { data } = await res.json()

        // Create image element at center of viewport
        const centerX = -panX / zoom + window.innerWidth / 2 / zoom
        const centerY = -panY / zoom + window.innerHeight / 2 / zoom

        const newElement = {
          type: 'image' as const,
          x: centerX - 150,
          y: centerY - 100,
          width: 300,
          height: 200,
          rotation: 0,
          zIndex: elements.length,
          content: {
            type: 'image' as const,
            assetId: data.filename,
            filename: data.filename,
            alt: file.name,
            originalWidth: 300,
            originalHeight: 200,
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
            selectElement(created.id)
            setTool('select')
          }
        } else {
          toast.error('Failed to save image element')
        }
      } else {
        toast.error('Failed to upload image')
      }
    } catch (error) {
      toast.error('Upload failed')
    }

    // Reset file input
    e.target.value = ''
  }, [panX, zoom, panY, elements.length, pageId, selectElement, setTool])

  // Handle entity selection from picker
  const handleEntitySelect = useCallback(async (id: string, displayName: string) => {
    if (!entityPicker) return

    const typeMap = {
      goal: 'goal' as const,
      habit: 'habit' as const,
      todo: 'todo' as const,
      focus: 'focus-session' as const,
    }

    const newElement = {
      type: typeMap[entityPicker.type],
      x: entityPicker.x,
      y: entityPicker.y,
      width: 200,
      height: 100,
      rotation: 0,
      zIndex: elements.length,
      content: {
        type: typeMap[entityPicker.type],
        sourceId: id,
        displayName,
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
        selectElement(created.id)
        setTool('select')
      }
    } else {
      toast.error('Failed to create card')
    }

    setEntityPicker(null)
  }, [entityPicker, elements.length, pageId, selectElement, setTool])

  // Handle element click
  const handleElementClick = useCallback((e: React.MouseEvent, elementId: string) => {
    e.stopPropagation()
    selectElement(elementId)
  }, [selectElement])

  // Handle double-click to edit text
  const handleElementDoubleClick = useCallback((e: React.MouseEvent, element: JournalElement) => {
    e.stopPropagation()
    if (element.locked) return
    if (element.type === 'text' || element.type === 'note') {
      const target = e.currentTarget as HTMLElement
      target.dispatchEvent(new CustomEvent('startEdit', { bubbles: true }))
    }
  }, [])

  // Handle lock toggle
  const handleLockToggle = useCallback((e: React.MouseEvent, element: JournalElement) => {
    e.stopPropagation()
    onUpdateElement(element.id, { locked: !element.locked })
  }, [onUpdateElement])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedElementId) {
          const element = elements.find(el => el.id === selectedElementId)
          if (element && !element.locked) {
            onDeleteElement(selectedElementId)
            deselectAll()
          } else if (element?.locked) {
            toast.error('Element is locked')
          }
        }
      }
      if (e.key === 'Escape') {
        deselectAll()
      }
      if (e.key === 'l' && e.shiftKey && selectedElementId) {
        const element = elements.find(el => el.id === selectedElementId)
        if (element) {
          onUpdateElement(element.id, { locked: !element.locked })
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedElementId, elements, onDeleteElement, deselectAll, onUpdateElement])

  return (
    <div
      ref={canvasRef}
      className="journal-canvas paper-grain relative w-full h-full overflow-hidden cursor-grab active:cursor-grabbing"
      style={{ background: 'repeating-linear-gradient(45deg, #f5f3ee, #f5f3ee 10px, #ede8df 10px, #ede8df 20px)' }}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onClick={handleCanvasClick}
    >
      {/* Hidden file input for image uploads */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleImageUpload}
      />

      {/* Journal Toolbar */}
      <JournalToolbar
        tool={tool}
        onToolChange={setTool}
        onUndo={() => {}}
        onRedo={() => {}}
        canUndo={false}
        canRedo={false}
        onResetView={resetView}
        showLockToggle={selectedElementId !== null}
        isLocked={selectedElementId ? (elements.find(el => el.id === selectedElementId)?.locked ?? false) : false}
        onLockToggle={() => {
          if (!selectedElementId) return
          const element = elements.find(el => el.id === selectedElementId)
          if (element) {
            onUpdateElement(element.id, { locked: !element.locked })
          }
        }}
      />

      {/* Canvas transform layer with smooth transitions */}
      <div
        className="transition-transform duration-150 ease-out"
        style={{
          transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
          transformOrigin: '0 0',
        }}
      >
        {elements.map(element => {
          const isLocked = element.locked
          const isSelected = selectedElementId === element.id

          return (
            <div
              key={element.id}
              onClick={(e) => handleElementClick(e, element.id)}
              onDoubleClick={(e) => handleElementDoubleClick(e, element)}
              className={`absolute ${isSelected ? 'ring-2 ring-primary' : ''} ${
                isLocked ? 'journal-element-locked' : ''
              }`}
              style={{
                left: element.x,
                top: element.y,
                width: element.width,
                height: element.height,
                transform: `rotate(${element.rotation}deg)`,
                zIndex: element.zIndex,
              }}
            >
              {element.type === 'text' && (
                <JournalTextElement
                  element={element}
                  isSelected={isSelected}
                  onUpdate={(changes) => onUpdateElement(element.id, changes)}
                />
              )}
              {element.type === 'drawing' && (
                <JournalDrawingElement element={element} />
              )}
              {element.type === 'note' && (
                <JournalNoteElement
                  element={element}
                  isSelected={isSelected}
                  onUpdate={(changes) => onUpdateElement(element.id, changes)}
                />
              )}
              {element.type === 'image' && 'filename' in element.content && (
                <div className="w-full h-full bg-card rounded shadow-sm overflow-hidden">
                  <img
                    src={`/api/journal/images/${element.content.filename}`}
                    alt={'alt' in element.content ? String(element.content.alt) : ''}
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
              {element.type === 'goal' && <GoalCard element={element} />}
              {element.type === 'habit' && <HabitCard element={element} />}
              {element.type === 'todo' && <TodoCard element={element} />}
              {element.type === 'focus-session' && <FocusCard element={element} />}

              {/* Lock overlay for locked elements */}
              {isLocked && (
                <div
                  className="journal-lock-overlay"
                  title="This element is locked. Shift+L to unlock"
                >
                  <Lock size={14} />
                </div>
              )}

              {/* Lock toggle button for selected elements */}
              {isSelected && (
                <button
                  onClick={(e) => handleLockToggle(e, element)}
                  className="journal-lock-toggle"
                  title={isLocked ? 'Unlock element (Shift+L)' : 'Lock element (Shift+L)'}
                >
                  <Lock size={12} />
                </button>
              )}
            </div>
          )
        })}
      </div>

      {/* Zoom indicator */}
      <div className="absolute bottom-4 right-4 bg-card/80 backdrop-blur-sm rounded px-3 py-1 text-xs text-muted-foreground">
        {Math.round(zoom * 100)}%
      </div>

      {/* Entity picker modal */}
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
