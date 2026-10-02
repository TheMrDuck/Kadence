'use client'

import { useState } from 'react'
import { useOrder } from './ReorderProvider'
import { Lock, RotateCcw, Move, X, Check } from 'lucide-react'
import { toast } from 'sonner'

export default function EditingToolbar() {
    const { isEditing, exitEditMode, cancelEditMode, resetLayout } = useOrder()
    const [confirmReset, setConfirmReset] = useState(false)

    if (!isEditing) return null

    const handleReset = () => {
        if (!confirmReset) {
            setConfirmReset(true)
            return
        }
        resetLayout()
        exitEditMode()
        setConfirmReset(false)
        toast.success('Layout reset to default')
    }

    const cancelReset = () => setConfirmReset(false)

    return (
        <div className="editing-toolbar">
            <div className="editing-toolbar-inner">
                <div className="flex items-center gap-2">
                    <Move size={14} className="text-primary" />
                    <span className="text-sm font-medium text-foreground">Editing Layout</span>
                    <span className="text-xs text-muted-foreground hidden sm:inline">
                        , reorder sections with the move controls
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    {confirmReset ? (
                        <>
                            <span className="text-xs text-muted-foreground">Reset layout?</span>
                            <button
                                onClick={handleReset}
                                className="btn btn-ghost btn-sm text-destructive"
                                aria-label="Confirm layout reset"
                            >
                                <Check size={12} />
                                Yes
                            </button>
                            <button
                                onClick={cancelReset}
                                className="btn btn-ghost btn-sm"
                                aria-label="Cancel layout reset"
                            >
                                <X size={12} />
                                No
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                onClick={handleReset}
                                className="btn btn-ghost btn-sm"
                                aria-label="Reset layout to default"
                            >
                                <RotateCcw size={12} />
                                Reset
                            </button>
                            <button
                                onClick={cancelEditMode}
                                className="btn btn-ghost btn-sm"
                                aria-label="Cancel editing and revert changes"
                            >
                                <X size={12} />
                                Cancel
                            </button>
                            <button
                                onClick={exitEditMode}
                                className="btn btn-primary btn-sm"
                                aria-label="Lock layout and exit editing"
                            >
                                <Lock size={12} />
                                Done
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}
