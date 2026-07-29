'use client'

import { useEffect, useState, useCallback } from 'react'
import { toast } from 'sonner'

interface NotificationSettings {
    enabled: boolean
    dailyReminder: boolean
    reminderTime: string
    streakReminder: boolean
    goalDeadlineReminder: boolean
}

const DEFAULT_SETTINGS: NotificationSettings = {
    enabled: false,
    dailyReminder: true,
    reminderTime: '09:00',
    streakReminder: true,
    goalDeadlineReminder: true,
}

export function usePWA() {
    const [settings, setSettings] = useState<NotificationSettings>(DEFAULT_SETTINGS)
    const [swRegistration, setSwRegistration] = useState<ServiceWorkerRegistration | null>(null)

    useEffect(() => {
        if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
            registerServiceWorker()
            loadSettings()
        }
    }, [])

    const loadSettings = () => {
        const saved = localStorage.getItem('notificationSettings')
        if (saved) {
            setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(saved) })
        }
    }

    const saveSettings = (newSettings: NotificationSettings) => {
        setSettings(newSettings)
        localStorage.setItem('notificationSettings', JSON.stringify(newSettings))
        scheduleNotifications(newSettings)
    }

    const scheduleNotifications = useCallback((notifSettings: NotificationSettings) => {
        if (!swRegistration || !notifSettings.enabled) return

        if (notifSettings.dailyReminder) {
            swRegistration.active?.postMessage({
                type: 'SCHEDULE_REMINDER',
                time: notifSettings.reminderTime,
            })
        }
    }, [swRegistration])

    async function registerServiceWorker() {
        try {
            const registration = await navigator.serviceWorker.register('/sw.js?v=6')
            setSwRegistration(registration)

            // Auto-refresh when a new SW takes over
            let refreshing = false
            navigator.serviceWorker.addEventListener('controllerchange', () => {
                if (!refreshing) {
                    refreshing = true
                    window.location.reload()
                }
            })

            registration.addEventListener('updatefound', () => {
                const newWorker = registration.installing
                if (newWorker) {
                    newWorker.addEventListener('statechange', () => {
                        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                            // New SW installed — it will activate via skipWaiting()
                            // controllerchange listener above will handle the reload
                            toast.info('Updating app...', {
                                description: 'New version loaded.',
                                duration: 3000,
                            })
                        }
                    })
                }
            })
        } catch (error) {
            // Service Worker registration skipped
        }
    }

    return { settings, saveSettings, swRegistration }
}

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

export function sendNotification(title: string, body: string, url?: string) {
    if (Notification.permission === 'granted') {
        new Notification(title, {
            body,
            icon: '/icon-192.png',
            badge: '/icon-192.png',
            data: { url: url || '/' },
        })
    }
}

export function isPWA(): boolean {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true
}

export function useOnlineStatus() {
    const [online, setOnline] = useState(true)

    useEffect(() => {
        if (typeof window === 'undefined') return

        setOnline(navigator.onLine)

        const handleOnline = () => setOnline(true)
        const handleOffline = () => setOnline(false)

        window.addEventListener('online', handleOnline)
        window.addEventListener('offline', handleOffline)

        return () => {
            window.removeEventListener('online', handleOnline)
            window.removeEventListener('offline', handleOffline)
        }
    }, [])

    return online
}

export default function ServiceWorkerRegistration() {
    usePWA()
    return null
}
