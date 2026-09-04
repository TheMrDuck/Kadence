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

interface PushSubscriptionData {
    endpoint: string
    keys: {
        p256dh: string
        auth: string
    }
}

export function usePWA() {
    const [settings, setSettings] = useState<NotificationSettings>(DEFAULT_SETTINGS)
    const [swRegistration, setSwRegistration] = useState<ServiceWorkerRegistration | null>(null)
    const [pushSubscription, setPushSubscription] = useState<PushSubscriptionData | null>(null)

    useEffect(() => {
        if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
            registerServiceWorker()
            loadSettings()
            loadPushSubscription()
        }
    }, [])

    const loadSettings = () => {
        const saved = localStorage.getItem('notificationSettings')
        if (saved) {
            setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(saved) })
        }
    }

    const loadPushSubscription = async () => {
        try {
            const reg = await navigator.serviceWorker.ready
            const sub = await reg.pushManager.getSubscription()
            if (sub) {
                setPushSubscription({
                    endpoint: sub.endpoint,
                    keys: {
                        p256dh: btoa(String.fromCharCode(...new Uint8Array(sub.getKey('p256dh')!))),
                        auth: btoa(String.fromCharCode(...new Uint8Array(sub.getKey('auth')!))),
                    },
                })
            }
        } catch (error) {
            console.error('Failed to load push subscription:', error)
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
            const registration = await navigator.serviceWorker.register('/sw.js?v=7')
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

    const subscribeToPush = async (): Promise<boolean> => {
        if (!swRegistration) return false

        try {
            const response = await fetch('/api/push')
            const { publicKey } = await response.json()

            const subscription = await swRegistration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(publicKey) as unknown as BufferSource,
            })

            const subData: PushSubscriptionData = {
                endpoint: subscription.endpoint,
                keys: {
                    p256dh: btoa(String.fromCharCode(...new Uint8Array(subscription.getKey('p256dh')!))),
                    auth: btoa(String.fromCharCode(...new Uint8Array(subscription.getKey('auth')!))),
                },
            }

            await fetch('/api/push', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ subscription: subData, action: 'subscribe' }),
            })

            setPushSubscription(subData)
            toast.success('Push notifications subscribed!')
            return true
        } catch (error) {
            console.error('Push subscription failed:', error)
            toast.error('Failed to subscribe to push notifications')
            return false
        }
    }

    const unsubscribeFromPush = async (): Promise<boolean> => {
        if (!swRegistration || !pushSubscription) return false

        try {
            const subscription = await swRegistration.pushManager.getSubscription()
            if (subscription) {
                await subscription.unsubscribe()
            }

            await fetch('/api/push', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'unsubscribe' }),
            })

            setPushSubscription(null)
            toast.success('Push notifications unsubscribed')
            return true
        } catch (error) {
            console.error('Push unsubscription failed:', error)
            toast.error('Failed to unsubscribe from push notifications')
            return false
        }
    }

    return { 
        settings, 
        saveSettings, 
        swRegistration,
        pushSubscription,
        subscribeToPush,
        unsubscribeFromPush,
    }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
    const rawData = window.atob(base64)
    return Uint8Array.from([...rawData].map(char => char.charCodeAt(0)))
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
