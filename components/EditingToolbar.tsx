'use client'

import { useState } from 'react'
import { useOrder } from './ReorderProvider'
import { Lock, RotateCcw, Move, X, Check } from 'lucide-react'
import { DrawablyButton } from 'drawably/react'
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
                            <DrawablyButton
                                onClick={handleReset}
                                variant="solid" tone="danger"
                                aria-label="Confirm layout reset"
                            >
                                <Check size={12} className="mr-1" />
                                Yes
                            </DrawablyButton>
                            <DrawablyButton
                                onClick={cancelReset}
                                variant="outline" tone="neutral"
                                aria-label="Cancel layout reset"
                            >
                                <X size={12} className="mr-1" />
                                No
                            </DrawablyButton>
                        </>
                    ) : (
                        <>
                            <DrawablyButton
                                tone="neutral"
                                variant="outline"
                                onClick={handleReset}
                                className="px-2.5 py-1 text-xs flex items-center gap-1 cursor-pointer"
                                aria-label="Reset layout to default"
                            >
                                <RotateCcw size={12} />
                                Reset
                            </DrawablyButton>
                            <DrawablyButton
                                tone="neutral"
                                variant="outline"
                                onClick={cancelEditMode}
                                className="px-2.5 py-1 text-xs flex items-center gap-1 cursor-pointer"
                                aria-label="Cancel editing and revert changes"
                            >
                                <X size={12} />
                                Cancel
                            </DrawablyButton>
                            <DrawablyButton
                                variant="solid"
                                onClick={exitEditMode}
                                className="px-3 py-1 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                                aria-label="Lock layout and exit editing"
                            >
                                <Lock size={12} />
                                Done
                            </DrawablyButton>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}
