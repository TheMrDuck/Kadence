'use client'

import { useEffect } from 'react'
import { toast } from 'sonner'

/**
 * Hook to register the service worker and handle PWA features
 */
export function usePWA() {
    useEffect(() => {
        if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
            registerServiceWorker()
            requestNotificationPermission()
        }
    }, [])
}

async function registerServiceWorker() {
    try {
        const registration = await navigator.serviceWorker.register('/sw.js')
        console.log('Service Worker registered:', registration.scope)

        // Handle updates
        registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing
            if (newWorker) {
                newWorker.addEventListener('statechange', () => {
                    if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                        // New content available
                        toast.info('New version available!', {
                            description: 'Refresh to update.',
                            action: {
                                label: 'Refresh',
                                onClick: () => window.location.reload(),
                            },
                        })
                    }
                })
            }
        })
    } catch (error) {
        console.log('Service Worker registration failed:', error)
    }
}

async function requestNotificationPermission() {
    if (!('Notification' in window)) return

    if (Notification.permission === 'default') {
        // Don't ask immediately, wait for user action
        return
    }
}

/**
 * Request notification permission (call from user action)
 */
export async function enableNotifications(): Promise<boolean> {
    if (!('Notification' in window)) {
        toast.error('Notifications not supported')
        return false
    }

    const permission = await Notification.requestPermission()

    if (permission === 'granted') {
        toast.success('Notifications enabled!')
        return true
    } else {
        toast.error('Notification permission denied')
        return false
    }
}

/**
 * Send a local notification
 */
export function sendNotification(title: string, body: string) {
    if (Notification.permission === 'granted') {
        new Notification(title, {
            body,
            icon: '/icon-192x192.png',
            badge: '/icon-192x192.png',
        })
    }
}

/**
 * Check if app is running as PWA
 */
export function isPWA(): boolean {
    if (typeof window === 'undefined') return false

    return window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true
}

/**
 * Check network status
 */
export function useOnlineStatus() {
    if (typeof window === 'undefined') return true
    return navigator.onLine
}

/**
 * Service Worker component to register SW
 */
export default function ServiceWorkerRegistration() {
    usePWA()
    return null
}
