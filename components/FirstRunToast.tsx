'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Keyboard } from 'lucide-react'

export default function FirstRunToast() {
    const [hasShown, setHasShown] = useState(false)

    useEffect(() => {
        const hasSeenToast = localStorage.getItem('firstRunToastShown')
        if (hasSeenToast) return

        const timer = setTimeout(() => {
            toast.info(
                <div className="flex items-start gap-3">
                    <Keyboard size={18} className="text-primary mt-0.5" />
                    <div>
                        <p className="font-semibold text-foreground">Welcome to Kadence!</p>
                        <p className="text-xs text-muted-foreground mt-1">
                            Press <kbd className="px-1.5 py-0.5 bg-muted text-foreground border border-border font-mono text-[10px] rounded">Shift + ?</kbd> for shortcuts, or <kbd className="px-1.5 py-0.5 bg-muted text-foreground border border-border font-mono text-[10px] rounded">Alt + K</kbd> to search.
                        </p>
                    </div>
                </div>,
                {
                    duration: 8000,
                    position: 'bottom-right',
                }
            )
            localStorage.setItem('firstRunToastShown', 'true')
            setHasShown(true)
        }, 2000)

        return () => clearTimeout(timer)
    }, [])

    return null
}
