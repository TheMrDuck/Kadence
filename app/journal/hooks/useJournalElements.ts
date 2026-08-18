'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import type { JournalElement, JournalElementContent } from '@/types/journal'

interface UseJournalElementsOptions {
  pageId: string
  initialElements?: JournalElement[]
}

export function useJournalElements({ pageId, initialElements = [] }: UseJournalElementsOptions) {
  const [elements, setElements] = useState<JournalElement[]>(initialElements)
  const [pendingChanges, setPendingChanges] = useState<Map<string, Partial<JournalElement>>>(new Map())
  const debounceTimer = useRef<NodeJS.Timeout | null>(null)

  // Persist pending changes to server
  const persistChanges = useCallback(async () => {
    if (pendingChanges.size === 0) return

    const batch = Array.from(pendingChanges.entries()).map(([id, changes]) => ({
      id,
      ...changes,
    }))

    setPendingChanges(new Map())

    await fetch(`/api/journal/pages/${pageId}/elements/batch`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ elements: batch }),
    })
  }, [pageId, pendingChanges])

  // Add element
  const addElement = useCallback(async (data: {
    type: string
    x: number
    y: number
    width: number
    height: number
    rotation?: number
    zIndex?: number
    content: JournalElementContent
  }) => {
    const res = await fetch(`/api/journal/pages/${pageId}/elements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })

    if (!res.ok) throw new Error('Failed to create element')

    const { data: element } = await res.json()
    setElements(prev => [...prev, element])
    return element
  }, [pageId])

  // Update element (optimistic)
  const updateElement = useCallback((id: string, changes: Partial<JournalElement>) => {
    setElements(prev =>
      prev.map(el => el.id === id ? { ...el, ...changes } : el)
    )

    setPendingChanges(prev => {
      const next = new Map(prev)
      const existing = next.get(id) || {}
      next.set(id, { ...existing, ...changes })
      return next
    })

    // Debounced persist
    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    debounceTimer.current = setTimeout(() => {
      persistChanges()
    }, 800)
  }, [persistChanges])

  // Delete element
  const deleteElement = useCallback(async (id: string) => {
    const res = await fetch(`/api/journal/pages/${pageId}/elements/${id}`, {
      method: 'DELETE',
    })

    if (!res.ok) throw new Error('Failed to delete element')

    setElements(prev => prev.filter(el => el.id !== id))
  }, [pageId])

  // Flush on unmount
  const flush = useCallback(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    persistChanges()
  }, [persistChanges])

  // Auto-flush on page unload
  useEffect(() => {
    return () => {
      flush()
    }
  }, [flush])

  return {
    elements,
    setElements,
    addElement,
    updateElement,
    deleteElement,
    flush,
  }
}