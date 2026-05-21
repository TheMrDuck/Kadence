'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import ThemeScheduler from '@/components/ThemeScheduler'
import { restartOnboarding } from '@/components/OnboardingFlow'
import { exportGoalsToCSV, exportSessionsToCSV, downloadFile } from '@/lib/export'
import SnapshotManager from '@/components/SnapshotManager'
import { enableNotifications, sendNotification } from '@/hooks/usePWA'
import CalendarExport from '@/components/CalendarExport'
import EmailDigest from '@/components/EmailDigest'
import ThemeCustomizer from '@/components/ThemeCustomizer'
import ParchmentWrapper from '@/components/ParchmentWrapper'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

interface ArchivedGoal {
    id: string
    name: string
    type: string
    archivedAt?: string
}

const TIMEZONES = [
    { value: 'America/New_York', label: 'Eastern Time (ET)', offset: '-5' },
    { value: 'America/Chicago', label: 'Central Time (CT)', offset: '-6' },
    { value: 'America/Denver', label: 'Mountain Time (MT)', offset: '-7' },
    { value: 'America/Los_Angeles', label: 'Pacific Time (PT)', offset: '-8' },
    { value: 'Europe/London', label: 'London (GMT)', offset: '+0' },
    { value: 'Europe/Paris', label: 'Central Europe (CET)', offset: '+1' },
    { value: 'Europe/Berlin', label: 'Berlin (CET)', offset: '+1' },
    { value: 'Asia/Dubai', label: 'Dubai (GST)', offset: '+4' },
    { value: 'Asia/Kolkata', label: 'India (IST)', offset: '+5:30' },
    { value: 'Asia/Singapore', label: 'Singapore (SGT)', offset: '+8' },
    { value: 'Asia/Tokyo', label: 'Japan (JST)', offset: '+9' },
    { value: 'Australia/Sydney', label: 'Sydney (AEST)', offset: '+11' },
]

const DAYS_OF_WEEK = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']

export default function SettingsPage() {
    const [pin, setPin] = useState('')
    const [pomodoroWork, setPomodoroWork] = useState(25)
    const [pomodoroBreak, setPomodoroBreak] = useState(5)
    const [syncInterval, setSyncInterval] = useState(30)
    const [notificationSound, setNotificationSound] = useState('bell')
    const [timezone, setTimezone] = useState('')
    const [universityDays, setUniversityDays] = useState<string[]>(['Saturday', 'Sunday', 'Monday', 'Tuesday'])
    const [restDays, setRestDays] = useState<string[]>(['Friday'])

    const [notificationsEnabled, setNotificationsEnabled] = useState(false)
    const [dailyReminder, setDailyReminder] = useState(true)
    const [reminderTime, setReminderTime] = useState('09:00')
    const [streakReminder, setStreakReminder] = useState(true)
    const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default')

    const [archivedGoals, setArchivedGoals] = useState<ArchivedGoal[]>([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [exporting, setExporting] = useState(false)

    useEffect(() => {
        fetch('/api/settings')
            .then(res => res.json())
            .then(data => {
                if (data.success && data.data) {
                    setPomodoroWork(data.data.pomodoroWork || 25)
                    setPomodoroBreak(data.data.pomodoroBreak || 5)
                    setSyncInterval(data.data.syncInterval || 30)
                    setNotificationSound(data.data.notificationSound || 'bell')
                    if (data.data.universityDays) setUniversityDays(data.data.universityDays)
                    if (data.data.restDays) setRestDays(data.data.restDays)
                }
            })
            .finally(() => setLoading(false))

        fetch('/api/goals?status=ARCHIVED')
            .then(res => res.json())
            .then(data => {
                if (data.success && data.data) {
                    setArchivedGoals(data.data.map((g: any) => ({
                        id: g.id,
                        name: g.name,
                        type: g.type,
                        archivedAt: g.updatedAt
                    })))
                }
            })
            .catch(() => {
                const archived = localStorage.getItem('archivedGoals')
                if (archived) {
                    setArchivedGoals(JSON.parse(archived))
                }
            })

        if ('Notification' in window) {
            setNotificationPermission(Notification.permission)
        }

        const savedSettings = localStorage.getItem('notificationSettings')
        if (savedSettings) {
            const settings = JSON.parse(savedSettings)
            setNotificationsEnabled(settings.enabled)
            setDailyReminder(settings.dailyReminder)
            setReminderTime(settings.reminderTime)
            setStreakReminder(settings.streakReminder)
        }

        // Load timezone
        const savedTimezone = localStorage.getItem('userTimezone') || Intl.DateTimeFormat().resolvedOptions().timeZone
        setTimezone(savedTimezone)
    }, [])

    const handleSave = async () => {
        setSaving(true)
        try {
            const res = await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    pin: pin || undefined,
                    pomodoroWork,
                    pomodoroBreak,
                    syncInterval,
                    notificationSound,
                    universityDays,
                    restDays,
                })
            })
            if (res.ok) {
                localStorage.setItem('notificationSettings', JSON.stringify({
                    enabled: notificationsEnabled,
                    dailyReminder,
                    reminderTime,
                    streakReminder,
                }))

                if (navigator.serviceWorker.controller) {
                    navigator.serviceWorker.controller.postMessage({
                        type: notificationsEnabled && dailyReminder ? 'SCHEDULE_REMINDER' : 'CANCEL_REMINDER',
                        time: reminderTime,
                    })
                }

                toast.success('Settings saved successfully!')
            } else {
                throw new Error('Failed to save')
            }
        } catch (e) {
            console.error(e)
            toast.error('Failed to save settings')
        } finally {
            setSaving(false)
        }
    }

    const handleEnableNotifications = async () => {
        const granted = await enableNotifications()
        if (granted) {
            setNotificationPermission('granted')
            setNotificationsEnabled(true)
            toast.success('Push notifications enabled!')
        }
    }

    const testNotification = () => {
        sendNotification('Test Notification', 'Notifications are working!', '/settings')
    }

    const handleExport = async () => {
        setExporting(true)
        try {
            // Gather all data
            const [goalsRes, weeklyPlanRes, statsRes] = await Promise.all([
                fetch('/api/goals'),
                fetch('/api/weekly-plan'),
                fetch('/api/stats'),
            ])

            // Check status before parsing JSON to avoid "<!DOCTYPE" error
            if (!goalsRes.ok || !weeklyPlanRes.ok || !statsRes.ok) {
                throw new Error(`API error: ${goalsRes.status} ${weeklyPlanRes.status} ${statsRes.status}`)
            }

            const goals = await goalsRes.json()
            const weeklyPlan = await weeklyPlanRes.json()
            const stats = await statsRes.json()

            // Get focus sessions from localStorage
            const focusSessions = JSON.parse(localStorage.getItem('focusSessions') || '[]')
            const reflections = JSON.parse(localStorage.getItem('weeklyReflections') || '[]')

            const exportData = {
                exportDate: new Date().toISOString(),
                version: '1.0',
                goals: goals.data || [],
                weeklyPlan: weeklyPlan.data || null,
                stats,
                focusSessions,
                reflections,
            }

            // Download as JSON
            const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `learning-os-backup-${new Date().toISOString().split('T')[0]}.json`
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
            URL.revokeObjectURL(url)

            toast.success('Data exported successfully!')
        } catch (e) {
            console.error('Export failed:', e)
            toast.error('Failed to export data')
        } finally {
            setExporting(false)
        }
    }

    const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (!file) return

        const reader = new FileReader()
        reader.onload = async (e) => {
            try {
                const data = JSON.parse(e.target?.result as string)

                // Validate
                if (!data.version) {
                    throw new Error('Invalid backup file')
                }

                // Import focus sessions
                if (data.focusSessions) {
                    localStorage.setItem('focusSessions', JSON.stringify(data.focusSessions))
                }

                // Import reflections
                if (data.reflections) {
                    localStorage.setItem('weeklyReflections', JSON.stringify(data.reflections))
                }

                toast.success('Data imported! Refresh the page to see changes.')
            } catch (e) {
                console.error('Import failed:', e)
                toast.error('Failed to import data. Invalid file format.')
            }
        }
        reader.readAsText(file)
    }

    const handleRestoreGoal = (goalId: string) => {
        const goal = archivedGoals.find(g => g.id === goalId)
        if (!goal) return

        // Remove from archived
        const newArchived = archivedGoals.filter(g => g.id !== goalId)
        setArchivedGoals(newArchived)
        localStorage.setItem('archivedGoals', JSON.stringify(newArchived))

        toast.success(`"${goal.name}" restored! Refresh to see it.`)
    }

    const handleDeleteArchivedGoal = (goalId: string) => {
        const goal = archivedGoals.find(g => g.id === goalId)
        if (!goal) return

        const newArchived = archivedGoals.filter(g => g.id !== goalId)
        setArchivedGoals(newArchived)
        localStorage.setItem('archivedGoals', JSON.stringify(newArchived))

        toast.info(`"${goal.name}" deleted permanently`)
    }

    const playTestSound = () => {
        try {
            const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
            const oscillator = audioContext.createOscillator()
            const gainNode = audioContext.createGain()

            oscillator.connect(gainNode)
            gainNode.connect(audioContext.destination)

            oscillator.frequency.value = notificationSound === 'bell' ? 800 : notificationSound === 'chime' ? 523 : 440
            oscillator.type = notificationSound === 'bell' ? 'sine' : 'triangle'
            gainNode.gain.value = 0.3

            oscillator.start()
            setTimeout(() => oscillator.stop(), 200)
        } catch (e) {
            console.log('Audio test failed', e)
        }
    }

    const toggleDay = (list: string[], setList: (v: string[]) => void, day: string) => {
        if (list.includes(day)) {
            if (list.length > 1) {
                setList(list.filter(d => d !== day))
            }
        } else {
            setList([...list, day])
        }
    }

    const DaySelector = ({ label, description, days, setDays }: { label: string; description: string; days: string[]; setDays: (v: string[]) => void }) => (
        <div>
            <label className="block text-sm font-medium mb-2">{label}</label>
            <p className="text-xs text-muted-foreground mb-3">{description}</p>
            <div className="flex flex-wrap gap-2">
                {DAYS_OF_WEEK.map(day => (
                    <button
                        key={day}
                        onClick={() => toggleDay(days, setDays, day)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                            days.includes(day)
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-secondary text-muted-foreground hover:bg-secondary/80'
                        }`}
                    >
                        {day.slice(0, 3)}
                    </button>
                ))}
            </div>
        </div>
    )

    const handleLogout = async () => {
        if (!confirm('Are you sure you want to logout?')) {
            return
        }

        setSaving(true)
        try {
            const response = await fetch('/api/auth/logout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
            })

            if (!response.ok) {
                throw new Error('Logout failed')
            }

            toast.success('Logged out successfully')
            
            // Redirect to login page
            setTimeout(() => {
                window.location.href = '/login'
            }, 500)
        } catch (error) {
            console.error('Logout error:', error)
            toast.error('Failed to logout')
        } finally {
            setSaving(false)
        }
    }

    const handleDeleteAccount = async () => {
        const confirmed = confirm(
            'Are you absolutely sure you want to delete your account? This action cannot be undone and will remove all your data (goals, todos, habits, etc.).'
        )
        if (!confirmed) return

        const finalConfirm = prompt(
            'Type "DELETE MY ACCOUNT" to confirm permanent deletion:'
        )
        if (finalConfirm !== 'DELETE MY ACCOUNT') {
            toast.error('Deletion cancelled. Confirmation text did not match.')
            return
        }

        setSaving(true)
        try {
            const response = await fetch('/api/users/delete', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ confirmDelete: true }),
            })

            if (!response.ok) {
                throw new Error('Failed to delete account')
            }

            toast.success('Account deleted successfully')
            
            // Redirect to login page
            setTimeout(() => {
                window.location.href = '/login'
            }, 500)
        } catch (error) {
            console.error('Delete account error:', error)
            toast.error('Failed to delete account')
        } finally {
            setSaving(false)
        }
    }

    if (loading) {
        return (
            <ParchmentWrapper>
                <div className="max-w-2xl mx-auto p-3 md:p-4">
                    <div className="animate-pulse space-y-4">
                        <div className="h-8 bg-secondary rounded w-1/4"></div>
                        <div className="h-40 bg-secondary rounded"></div>
                        <div className="h-40 bg-secondary rounded"></div>
                    </div>
                </div>
            </ParchmentWrapper>
        )
    }

    return (
        <ParchmentWrapper>
            <div className="max-w-2xl mx-auto space-y-4 md:space-y-8 p-3 md:p-4">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center">
                            <span className="text-lg">⚙️</span>
                        </div>
                        <div>
                            <h1 className="font-serif text-2xl text-foreground italic">Settings</h1>
                            <p className="text-xs text-muted-foreground/60 tabular-mono">App configurations</p>
                        </div>
                    </div>
                    <Link href="/" className="flex items-center gap-1.5 text-sm text-muted-foreground/60 hover:text-foreground transition-colors">
                        <ArrowLeft size={14} />
                        Dashboard
                    </Link>
                </div>

            {/* Security */}
            <div className="space-y-4 bg-card p-4 md:p-6 rounded-xl border border-border">
                <h2 className="text-lg md:text-xl font-semibold flex items-center gap-2">
                    🔒 Security
                </h2>
                <div>
                    <label className="block text-sm font-medium mb-1">Update PIN</label>
                    <input
                        type="password"
                        value={pin}
                        onChange={(e) => setPin(e.target.value)}
                        placeholder="Enter new 4-digit PIN"
                        className="w-full p-2 rounded-lg bg-secondary border border-border"
                        maxLength={4}
                    />
                    <p className="text-xs text-muted-foreground mt-1">Leave empty to keep current PIN.</p>
                </div>
            </div>

            {/* Focus Timer Settings */}
            <div className="space-y-4 bg-card p-6 rounded-xl border border-border">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                    ⏱️ Focus Timer
                </h2>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Work Duration (min)</label>
                        <input
                            type="number"
                            value={pomodoroWork}
                            onChange={(e) => setPomodoroWork(Number(e.target.value))}
                            className="w-full p-2 rounded-lg bg-secondary border border-border"
                            min={1}
                            max={120}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Break Duration (min)</label>
                        <input
                            type="number"
                            value={pomodoroBreak}
                            onChange={(e) => setPomodoroBreak(Number(e.target.value))}
                            className="w-full p-2 rounded-lg bg-secondary border border-border"
                            min={1}
                            max={30}
                        />
                    </div>
                </div>
            </div>

            {/* Sync Settings */}
            <div className="space-y-4 bg-card p-6 rounded-xl border border-border">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                    🔄 Sync Settings
                </h2>
                <div>
                    <label className="block text-sm font-medium mb-1">Auto-refresh interval (seconds)</label>
                    <select
                        value={syncInterval}
                        onChange={(e) => setSyncInterval(Number(e.target.value))}
                        className="w-full p-2 rounded-lg bg-secondary border border-border"
                    >
                        <option value={15}>15 seconds</option>
                        <option value={30}>30 seconds</option>
                        <option value={60}>1 minute</option>
                        <option value={120}>2 minutes</option>
                        <option value={300}>5 minutes</option>
                    </select>
                    <p className="text-xs text-muted-foreground mt-1">
                        How often to check for updates from other devices
                    </p>
                </div>
            </div>

            {/* Schedule Settings */}
            <div className="space-y-4 bg-card p-6 rounded-xl border border-border">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                    📅 Schedule Settings
                </h2>
                <DaySelector
                    label="University Days"
                    description="Days when you have university classes. Schedule section will only show on these days."
                    days={universityDays}
                    setDays={setUniversityDays}
                />
                <div className="mt-4">
                    <DaySelector
                        label="Rest Days"
                        description="Days when no study goals are scheduled. Use these for recovery and personal time."
                        days={restDays}
                        setDays={setRestDays}
                    />
                </div>
            </div>

            {/* Notification Settings */}
            <div className="space-y-4 bg-card p-6 rounded-xl border border-border">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                    🔔 Notifications
                </h2>

                {notificationPermission !== 'granted' ? (
                    <div className="space-y-3">
                        <p className="text-sm text-muted-foreground">
                            Enable push notifications to receive reminders and updates.
                        </p>
                        <button
                            onClick={handleEnableNotifications}
                            className="w-full px-4 py-3 bg-primary text-primary-foreground rounded-lg 
                                hover:bg-primary/90 transition font-medium"
                        >
                            🔔 Enable Push Notifications
                        </button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">Push Notifications</span>
                            <button
                                onClick={() => setNotificationsEnabled(!notificationsEnabled)}
                                className={`relative w-12 h-6 rounded-full transition-colors ${
                                    notificationsEnabled ? 'bg-primary' : 'bg-muted'
                                }`}
                            >
                                <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                                    notificationsEnabled ? 'translate-x-6' : ''
                                }`} />
                            </button>
                        </div>

                        {notificationsEnabled && (
                            <>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">Daily Reminder</span>
                                    <button
                                        onClick={() => setDailyReminder(!dailyReminder)}
                                        className={`relative w-12 h-6 rounded-full transition-colors ${
                                            dailyReminder ? 'bg-primary' : 'bg-muted'
                                        }`}
                                    >
                                        <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                                            dailyReminder ? 'translate-x-6' : ''
                                        }`} />
                                    </button>
                                </div>

                                {dailyReminder && (
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Reminder Time</label>
                                        <input
                                            type="time"
                                            value={reminderTime}
                                            onChange={(e) => setReminderTime(e.target.value)}
                                            className="w-full p-2 rounded-lg bg-secondary border border-border"
                                        />
                                    </div>
                                )}

                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">Streak Reminders</span>
                                    <button
                                        onClick={() => setStreakReminder(!streakReminder)}
                                        className={`relative w-12 h-6 rounded-full transition-colors ${
                                            streakReminder ? 'bg-primary' : 'bg-muted'
                                        }`}
                                    >
                                        <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                                            streakReminder ? 'translate-x-6' : ''
                                        }`} />
                                    </button>
                                </div>

                                <button
                                    onClick={testNotification}
                                    className="px-4 py-2 bg-secondary hover:bg-secondary/80 rounded-lg text-sm transition"
                                >
                                    🧪 Test Notification
                                </button>
                            </>
                        )}

                        <div>
                            <label className="block text-sm font-medium mb-1">Timer Complete Sound</label>
                            <div className="flex gap-2">
                                <select
                                    value={notificationSound}
                                    onChange={(e) => setNotificationSound(e.target.value)}
                                    className="flex-1 p-2 rounded-lg bg-secondary border border-border"
                                >
                                    <option value="bell">🔔 Bell</option>
                                    <option value="chime">🎵 Chime</option>
                                    <option value="tone">🎶 Tone</option>
                                    <option value="none">🔇 None</option>
                                </select>
                                <button
                                    onClick={playTestSound}
                                    className="px-4 py-2 bg-secondary rounded-lg hover:bg-secondary/80 transition"
                                >
                                    Test
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Data Management */}
            <div className="space-y-4 bg-card p-6 rounded-xl border border-border">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                    💾 Data Management
                </h2>
                <div className="flex flex-col sm:flex-row gap-3">
                    <button
                        onClick={handleExport}
                        disabled={exporting}
                        className="flex-1 px-4 py-3 bg-primary text-primary-foreground rounded-lg 
                            hover:bg-primary/90 transition font-medium disabled:opacity-50"
                    >
                        {exporting ? 'Exporting...' : '📤 Export Data'}
                    </button>
                    <label className="flex-1">
                        <input
                            type="file"
                            accept=".json"
                            onChange={handleImport}
                            className="hidden"
                        />
                        <span className="block px-4 py-3 bg-secondary text-foreground rounded-lg 
                            hover:bg-secondary/80 transition font-medium text-center cursor-pointer">
                            📥 Import Data
                        </span>
                    </label>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={async () => {
                            try {
                                const res = await fetch('/api/goals')
                                const data = await res.json()
                                if (data.success) {
                                    const csv = exportGoalsToCSV(data.data)
                                    downloadFile(csv, `goals-${new Date().toISOString().split('T')[0]}.csv`)
                                    toast.success('Goals exported to CSV!')
                                }
                            } catch {
                                toast.error('Failed to export CSV')
                            }
                        }}
                        className="px-4 py-2 bg-secondary hover:bg-secondary/80 rounded-lg text-sm"
                    >
                        📊 Export Goals CSV
                    </button>
                    <button
                        onClick={() => {
                            const sessions = JSON.parse(localStorage.getItem('focusSessions') || '[]')
                            const csv = exportSessionsToCSV(sessions)
                            downloadFile(csv, `focus-sessions-${new Date().toISOString().split('T')[0]}.csv`)
                            toast.success('Focus sessions exported to CSV!')
                        }}
                        className="px-4 py-2 bg-secondary hover:bg-secondary/80 rounded-lg text-sm"
                    >
                        ⏱️ Export Sessions CSV
                    </button>
                </div>
                <p className="text-xs text-muted-foreground">
                    Export your goals, focus sessions, and reflections as backup files.
                </p>
            </div>

            {/* Timezone Settings */}
            <div className="space-y-4 bg-card p-6 rounded-xl border border-border">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                    🌍 Timezone Settings
                </h2>
                <p className="text-sm text-muted-foreground">
                    Your timezone helps sync your schedule with local services and ensures correct day assignment for goals.
                </p>
                <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                        Your Timezone
                    </label>
                    <select
                        value={timezone}
                        onChange={(e) => {
                            setTimezone(e.target.value)
                            localStorage.setItem('userTimezone', e.target.value)
                            toast.success('Timezone updated!')
                        }}
                        className="w-full bg-secondary border border-border rounded-lg px-4 py-2.5 
                            focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
                    >
                        <option value="">Auto-detect</option>
                        {TIMEZONES.map(tz => (
                            <option key={tz.value} value={tz.value}>
                                {tz.label} (UTC{ tz.offset })
                            </option>
                        ))}
                    </select>
                </div>
                <p className="text-xs text-muted-foreground">
                    Current device time: {new Date().toLocaleTimeString([], { timeZone: timezone || undefined })}
                </p>
            </div>

            {/* Theme Scheduler */}
            <ThemeScheduler />

            {/* Theme Customizer */}
            <ThemeCustomizer />

            {/* Calendar Integration */}
            <CalendarExport />

            {/* Email Digest */}
            <EmailDigest />

            {/* Help & Support */}
            <div className="space-y-4 bg-card p-6 rounded-xl border border-border">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                    ❓ Help & Support
                </h2>
                <button
                    onClick={restartOnboarding}
                    className="px-4 py-2 bg-secondary hover:bg-secondary/80 rounded-lg text-sm"
                >
                    🎯 Restart Onboarding Tour
                </button>
                <button
                    onClick={async () => {
                        try {
                            const res = await fetch('/api/reset-streaks', { method: 'POST' })
                            const data = await res.json()
                            if (data.success) {
                                toast.success(data.message)
                            } else {
                                toast.error('Failed to reset streaks')
                            }
                        } catch {
                            toast.error('Error resetting streaks')
                        }
                    }}
                    className="px-4 py-2 bg-amber-500/20 text-amber-500 hover:bg-amber-500/30 rounded-lg text-sm"
                >
                    🔥 Reset All Stale Streaks
                </button>
                <p className="text-xs text-muted-foreground">
                    Resets streaks for goals and courses if you haven&apos;t worked on them in over 1 day.
                </p>
                <p className="text-xs text-muted-foreground">
                    Show the guided tour again to learn about all features.
                </p>
            </div>

            {/* Archived Goals */}
            {archivedGoals.length > 0 && (
                <div className="space-y-4 bg-card p-6 rounded-xl border border-border">
                    <h2 className="text-xl font-semibold flex items-center gap-2">
                        📦 Archived Goals
                    </h2>
                    <div className="space-y-2">
                        {archivedGoals.map(goal => (
                            <div
                                key={goal.id}
                                className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg"
                            >
                                <div>
                                    <span className="font-medium">{goal.name}</span>
                                    <span className="text-xs text-muted-foreground ml-2">
                                        ({goal.type})
                                    </span>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => handleRestoreGoal(goal.id)}
                                        className="text-primary hover:underline text-sm"
                                    >
                                        Restore
                                    </button>
                                    <button
                                        onClick={() => handleDeleteArchivedGoal(goal.id)}
                                        className="text-destructive hover:underline text-sm"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Snapshots */}
            <div className="bg-card p-4 md:p-6 rounded-xl border border-border">
                <SnapshotManager />
            </div>

            {/* Logout Section */}
            <div className="bg-card p-4 md:p-6 rounded-xl border border-destructive/30 bg-destructive/5">
                <h3 className="text-lg font-semibold text-destructive mb-2">Session Management</h3>
                <p className="text-muted-foreground text-sm mb-4">Sign out from your account and clear your session.</p>
                <button
                    onClick={handleLogout}
                    disabled={saving}
                    className="w-full px-6 py-3 bg-destructive text-destructive-foreground rounded-xl 
                        hover:bg-destructive/90 transition font-semibold disabled:opacity-50"
                >
                    {saving ? 'Logging out...' : '🚪 Logout'}
                </button>
            </div>

            {/* Delete Account Section */}
            <div className="bg-card p-4 md:p-6 rounded-xl border border-red-700/30 bg-red-950/10">
                <h3 className="text-lg font-semibold text-red-600 dark:text-red-500 mb-2">⚠️ Danger Zone</h3>
                <p className="text-muted-foreground text-sm mb-4">
                    Permanently delete your account and all associated data. This action cannot be undone.
                </p>
                <button
                    onClick={handleDeleteAccount}
                    disabled={saving}
                    className="w-full px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl 
                        transition font-semibold disabled:opacity-50"
                >
                    {saving ? 'Deleting...' : '🗑️ Delete Account'}
                </button>
            </div>

            {/* Save Button */}
            <button
                onClick={handleSave}
                disabled={saving}
                className="w-full px-6 py-3 bg-primary text-primary-foreground rounded-xl 
                    hover:bg-primary/90 transition font-semibold disabled:opacity-50"
            >
                {saving ? 'Saving...' : '💾 Save Changes'}
            </button>
            </div>
        </ParchmentWrapper>
    )
}
