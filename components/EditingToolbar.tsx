'use client'

import { useOrder } from './ReorderProvider'
import { Lock, RotateCcw, Move, X } from 'lucide-react'
import { toast } from 'sonner'

export default function EditingToolbar() {
    const { isEditing, exitEditMode, cancelEditMode, resetLayout } = useOrder()

    if (!isEditing) return null

    const handleReset = () => {
        if (confirm('Reset layout to default? This will not affect your data.')) {
            resetLayout()
            exitEditMode()
            toast.success('Layout reset to default')
        }
    }

    return (
        <div className="editing-toolbar">
            <div className="editing-toolbar-inner">
                <div className="flex items-center gap-2">
                    <Move size={14} className="text-primary" />
                    <span className="text-sm font-medium text-foreground">Editing Layout</span>
                    <span className="text-xs text-muted-foreground hidden sm:inline">
                        — drag sections to reposition
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={handleReset}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground bg-muted/50 hover:bg-muted rounded-lg transition-colors min-h-[36px]"
                        aria-label="Reset layout to default"
                    >
                        <RotateCcw size={12} />
                        Reset
                    </button>
                    <button
                        onClick={cancelEditMode}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground bg-muted/50 hover:bg-muted rounded-lg transition-colors min-h-[36px]"
                        aria-label="Cancel editing and revert changes"
                    >
                        <X size={12} />
                        Cancel
                    </button>
                    <button
                        onClick={exitEditMode}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors min-h-[36px]"
                        aria-label="Lock layout and exit editing"
                    >
                        <Lock size={12} />
                        Done
                    </button>
                </div>
            </div>
        </div>
    )
}
