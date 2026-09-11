'use client'

import { useEffect, useState } from 'react'

export default function CookieConsent() {
    const [visible, setVisible] = useState(false)

    useEffect(() => {
        const consent = localStorage.getItem('cookie-consent')
        if (!consent) {
            setVisible(true)
        }
    }, [])

    const accept = () => {
        localStorage.setItem('cookie-consent', 'accepted')
        setVisible(false)
    }

    const decline = () => {
        localStorage.setItem('cookie-consent', 'declined')
        setVisible(false)
    }

    if (!visible) return null

    return (
        <div
            role="dialog"
            aria-label="Cookie consent"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 sm:translate-x-0 sm:left-auto sm:right-6 sm:w-80 z-50 journal-card paper-grain p-3 shadow-modal border border-border/50"
        >
            <p className="type-label-sm text-foreground/80 leading-snug break-words">
                Cookies for login &amp; themes only. No tracking.
            </p>
            <div className="flex gap-2 mt-2.5">
                <button
                    onClick={accept}
                    className="btn btn-primary btn-sm flex-1"
                    autoFocus
                >
                    OK
                </button>
                <button
                    onClick={decline}
                    className="btn btn-ghost btn-sm flex-1"
                >
                    Decline
                </button>
            </div>
        </div>
    )
}
