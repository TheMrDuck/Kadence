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
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-sm z-50 journal-card paper-grain p-4 shadow-lg border border-border/50">
            <p className="type-caption text-foreground mb-3">
                This app uses cookies for authentication and theme preferences.
            </p>
            <div className="flex gap-2">
                <button
                    onClick={accept}
                    className="btn btn-primary flex-1"
                >
                    Accept
                </button>
                <button
                    onClick={decline}
                    className="btn btn-secondary flex-1"
                >
                    Decline
                </button>
            </div>
        </div>
    )
}
