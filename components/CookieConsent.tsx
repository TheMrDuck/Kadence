'use client'

import { useEffect, useState } from 'react'
import { Cookie } from 'lucide-react'
import { DrawablyButton } from 'drawably/react'
import Portal from './Portal'

export default function CookieConsent() {
    const [visible, setVisible] = useState(false)

    useEffect(() => {
        try {
            const consent = localStorage.getItem('cookie-consent')
            if (!consent) {
                setVisible(true)
            }
        } catch {
            // If localStorage is unavailable, surface banner gracefully
            setVisible(true)
        }
    }, [])

    const accept = () => {
        try {
            localStorage.setItem('cookie-consent', 'accepted')
        } catch {}
        setVisible(false)
    }

    const decline = () => {
        try {
            localStorage.setItem('cookie-consent', 'declined')
        } catch {}
        setVisible(false)
    }

    if (!visible) return null

    return (
        <Portal>
            <aside
                role="dialog"
                aria-label="Cookie preferences"
                aria-describedby="cookie-consent-desc"
                className="fixed z-[70] bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:w-80 max-w-sm mx-auto md:mr-0 pointer-events-auto animate-fade-in"
                style={{ position: 'fixed' }}
            >
                <div className="journal-card paper-grain p-4 shadow-modal border border-border/60 bg-card/95 backdrop-blur-md">
                    <div className="flex items-start gap-2.5">
                        <Cookie className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                        <p id="cookie-consent-desc" className="type-label-sm text-foreground/90 leading-snug break-words">
                            Cookies for login &amp; themes only. No tracking.
                        </p>
                    </div>
                    <div className="flex items-center gap-2 mt-3">
                        <DrawablyButton
                            variant="solid"
                            onClick={accept}
                            className="flex-1 py-1.5 text-xs font-semibold cursor-pointer"
                            autoFocus
                        >
                            Accept
                        </DrawablyButton>
                        <DrawablyButton
                            tone="neutral"
                            variant="outline"
                            onClick={decline}
                            className="flex-1 py-1.5 text-xs font-semibold cursor-pointer"
                        >
                            Decline
                        </DrawablyButton>
                    </div>
                </div>
            </aside>
        </Portal>
    )
}
