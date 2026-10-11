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
                    <Keyboard size={18} className="text-amber-800 mt-0.5" />
                    <div>
                        <p className="font-semibold text-amber-950 dark:text-amber-950">Welcome to Kadence!</p>
                        <p className="text-xs text-amber-900/80 dark:text-amber-900/80 mt-1">
                            Press <kbd className="px-1.5 py-0.5 bg-amber-200/60 text-amber-950 border border-amber-300/80 font-mono text-[10px] rounded">Shift + ?</kbd> for shortcuts, or <kbd className="px-1.5 py-0.5 bg-amber-200/60 text-amber-950 border border-amber-300/80 font-mono text-[10px] rounded">Alt + K</kbd> to search.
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
