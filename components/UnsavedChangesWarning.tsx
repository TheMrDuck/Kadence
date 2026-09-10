'use client'

import { useEffect, useState } from 'react'

export default function UnsavedChangesWarning() {
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)

    useEffect(() => {
        const handleChange = () => setHasUnsavedChanges(true)
        const handleSave = () => setHasUnsavedChanges(false)

        window.addEventListener('unsaved-changes', handleChange)
        window.addEventListener('saved-changes', handleSave)

        return () => {
            window.removeEventListener('unsaved-changes', handleChange)
            window.removeEventListener('saved-changes', handleSave)
        }
    }, [])

    useEffect(() => {
        if (!hasUnsavedChanges) return

        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            e.preventDefault()
            e.returnValue = ''
        }

        window.addEventListener('beforeunload', handleBeforeUnload)
        return () => window.removeEventListener('beforeunload', handleBeforeUnload)
    }, [hasUnsavedChanges])

    return null
}
