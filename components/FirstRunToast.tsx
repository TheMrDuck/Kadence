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
                <div className="flex items-start gap-3 text-amber-950 dark:text-amber-950">
                    <Keyboard size={18} className="text-amber-800 dark:text-amber-800 mt-0.5 flex-shrink-0" />
                    <div>
                        <p className="font-semibold text-sm text-amber-950 dark:text-amber-950">Welcome to Kadence!</p>
                        <p className="text-xs text-amber-900/80 dark:text-amber-900/80 mt-1 leading-relaxed">
                            Press <kbd className="px-1.5 py-0.5 bg-amber-900/10 text-amber-950 border border-amber-900/25 font-mono text-[10px] rounded font-semibold">Shift + ?</kbd> for shortcuts, or <kbd className="px-1.5 py-0.5 bg-amber-900/10 text-amber-950 border border-amber-900/25 font-mono text-[10px] rounded font-semibold">Alt + K</kbd> to search.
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
