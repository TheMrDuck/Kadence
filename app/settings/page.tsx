'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import ThemeScheduler from '@/components/ThemeScheduler'
import { restartOnboarding } from '@/components/OnboardingFlow'
import { exportGoalsToCSV, exportSessionsToCSV, exportHabitsToCSV, exportTodosToCSV, downloadFile } from '@/lib/export'
import SessionManager from '@/components/SessionManager'
import SnapshotManager from '@/components/SnapshotManager'
import { enableNotifications, sendNotification } from '@/hooks/usePWA'
import CalendarExport from '@/components/CalendarExport'
import EmailDigest from '@/components/EmailDigest'
import ThemeCustomizer from '@/components/ThemeCustomizer'
import ParchmentWrapper from '@/components/ParchmentWrapper'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { useRoleLabels } from '@/hooks/useRoleLabels'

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
    const [pomodoroWork, setPomodoroWork] = useState(25)
    const [pomodoroBreak, setPomodoroBreak] = useState(5)
    const [notificationSound, setNotificationSound] = useState('bell')
    const [timezone, setTimezone] = useState('')
    const [activeDays, setActiveDays] = useState<string[]>(['Saturday', 'Sunday', 'Monday', 'Tuesday'])
    const [restDays, setRestDays] = useState<string[]>(['Friday'])
    const [role, setRole] = useState<string>('STUDENT')
    const { schedule, study } = useRoleLabels()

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
                    setNotificationSound(data.data.notificationSound || 'bell')
                    if (data.data.activeDays) setActiveDays(data.data.activeDays)
                    if (data.data.restDays) setRestDays(data.data.restDays)
                    if (data.data.role) setRole(data.data.role)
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
                    pomodoroWork,
                    pomodoroBreak,
                    notificationSound,
                    activeDays,
                    restDays,
                    role,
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
            const [goalsRes, weeklyPlanRes, statsRes, habitsRes, todosRes] = await Promise.all([
                fetch('/api/goals'),
                fetch('/api/weekly-plan'),
                fetch('/api/stats'),
                fetch('/api/habits'),
                fetch('/api/todos'),
            ])

            if (!goalsRes.ok || !weeklyPlanRes.ok || !statsRes.ok) {
                throw new Error(`API error: ${goalsRes.status} ${weeklyPlanRes.status} ${statsRes.status}`)
            }

            const goals = await goalsRes.json()
            const weeklyPlan = await weeklyPlanRes.json()
            const stats = await statsRes.json()
            const habits = habitsRes.ok ? await habitsRes.json() : { data: [] }
            const todos = todosRes.ok ? await todosRes.json() : { data: [] }

            const focusSessions = JSON.parse(localStorage.getItem('focusSessions') || '[]')
            const reflections = JSON.parse(localStorage.getItem('weeklyReflections') || '[]')

            const exportData = {
                exportDate: new Date().toISOString(),
                version: '1.0',
                goals: goals.data || [],
                weeklyPlan: weeklyPlan.data || null,
                habits: habits.data || [],
                todos: todos.data || [],
                stats,
                focusSessions,
                reflections,
            }

            const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `kadence-backup-${new Date().toISOString().split('T')[0]}.json`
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

                if (!data.version) {
                    throw new Error('Invalid backup file')
                }

                if (data.focusSessions) {
                    localStorage.setItem('focusSessions', JSON.stringify(data.focusSessions))
                }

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

    const handleRestoreGoal = async (goalId: string) => {
        const goal = archivedGoals.find(g => g.id === goalId)
        if (!goal) return

        try {
            const res = await fetch('/api/goals', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ goalId, status: 'ACTIVE' }),
            })
            const data = await res.json()
            if (data.success) {
                setArchivedGoals(prev => prev.filter(g => g.id !== goalId))
                toast.success(`"${goal.name}" restored!`)
            } else {
                toast.error(data.error || 'Failed to restore')
            }
        } catch {
            toast.error('Failed to restore goal')
        }
    }

    const handleDeleteArchivedGoal = async (goalId: string) => {
        const goal = archivedGoals.find(g => g.id === goalId)
        if (!goal) return

        try {
            const res = await fetch(`/api/goals?goalId=${goalId}`, { method: 'DELETE' })
            const data = await res.json()
            if (data.success) {
                setArchivedGoals(prev => prev.filter(g => g.id !== goalId))
                toast.success(`"${goal.name}" deleted permanently`)
            } else {
                toast.error(data.error || 'Failed to delete')
            }
        } catch {
            toast.error('Failed to delete goal')
        }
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
        } catch {
            // Audio test failed
        }
    }

    const toggleDay = (list: string[], setList: (v: string[]) => void, day: string, minCount: number = 1) => {
        if (list.includes(day)) {
            if (list.length > minCount) {
                setList(list.filter(d => d !== day))
            }
        } else {
            setList([...list, day])
        }
    }

    const DaySelector = ({ label, description, days, setDays, minCount = 1 }: { label: string; description: string; days: string[]; setDays: (v: string[]) => void; minCount?: number }) => (
        <div>
            <label className="block text-sm font-medium mb-2">{label}</label>
            <p className="text-xs text-muted-foreground mb-3">{description}</p>
            <div className="flex flex-wrap gap-2">
                {DAYS_OF_WEEK.map(day => (
                    <button
                        key={day}
                        onClick={() => toggleDay(days, setDays, day, minCount)}
                        className={`min-h-[44px] px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                            days.includes(day)
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-secondary text-foreground/70 hover:bg-secondary/80'
                        }`}
                    >
                        {day.slice(0, 3)}
                    </button>
                ))}
            </div>
        </div>
    )

    const handleLogout = async () => {
        if (!confirm('Are you sure you want to logout?')) return

        setSaving(true)
        try {
            const response = await fetch('/api/auth/logout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
            })

            if (!response.ok) throw new Error('Logout failed')

            toast.success('Logged out successfully')
            setTimeout(() => { window.location.href = '/login' }, 500)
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

        const finalConfirm = prompt('Type "DELETE MY ACCOUNT" to confirm permanent deletion:')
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

            if (!response.ok) throw new Error('Failed to delete account')

            toast.success('Account deleted successfully')
            setTimeout(() => { window.location.href = '/login' }, 500)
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
                <div className="max-w-5xl mx-auto p-3 md:p-4">
                    <div className="animate-pulse space-y-4">
                        <div className="h-8 bg-secondary rounded w-1/4"></div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="h-64 bg-secondary rounded"></div>
                            <div className="h-64 bg-secondary rounded"></div>
                        </div>
                    </div>
                </div>
            </ParchmentWrapper>
        )
    }

    return (
        <ParchmentWrapper>
            <div className="max-w-5xl mx-auto space-y-6 p-3 md:p-4">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center">
                            <span className="text-lg">⚙️</span>
                        </div>
                        <div>
                            <h1 className="font-serif text-2xl text-foreground italic">Settings</h1>
                            <p className="text-xs text-foreground/60 tabular-mono">App configurations</p>
                        </div>
                    </div>
                    <Link href="/" className="flex items-center gap-1.5 text-sm text-muted-foreground/60 hover:text-foreground transition-colors min-h-[44px] py-2">
                        <ArrowLeft size={14} />
                        Dashboard
                    </Link>
                </div>

                {/* ═══ 2-Column Super-Card Grid ═══ */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

                    {/* ── LEFT COLUMN ── */}
                    <div className="space-y-5">

                        {/* Super-Card 1: Preferences & Schedule */}
                        <div className="dashboard-card p-6 space-y-5">
                            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                                <span className="text-primary">📋</span> Preferences & Schedule
                            </h2>
                            <hr className="super-card-divider" />

                            {/* Focus Timer */}
                            <div className="space-y-3">
                                <h3 className="text-sm font-medium text-foreground/80">Focus Timer</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs text-muted-foreground mb-1">Work (min)</label>
                                        <input
                                            type="number"
                                            value={pomodoroWork}
                                            onChange={(e) => setPomodoroWork(Number(e.target.value))}
                                            className="journal-input"
                                            min={1}
                                            max={120}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs text-muted-foreground mb-1">Break (min)</label>
                                        <input
                                            type="number"
                                            value={pomodoroBreak}
                                            onChange={(e) => setPomodoroBreak(Number(e.target.value))}
                                            className="journal-input"
                                            min={1}
                                            max={30}
                                        />
                                    </div>
                                </div>
                            </div>

                            <hr className="super-card-divider" />

                            {/* Role */}
                            <div className="space-y-3">
                                <h3 className="text-sm font-medium text-foreground/80">Your Role</h3>
                                <p className="text-xs text-muted-foreground/50">Changes how labels appear throughout the app.</p>
                                <select
                                    value={role}
                                    onChange={(e) => setRole(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-muted/30 border border-border/30 text-sm text-foreground focus:outline-none focus:border-primary/50"
                                >
                                    <option value="STUDENT">Student</option>
                                    <option value="PROFESSIONAL">Professional</option>
                                    <option value="FREELANCER">Freelancer</option>
                                    <option value="HOBBYIST">Hobbyist</option>
                                </select>
                            </div>

                            <hr className="super-card-divider" />

                            {/* Schedule */}
                            <div className="space-y-3">
                                <DaySelector
                                    label={schedule}
                                    description={`Days when you have ${schedule.toLowerCase()} commitments.`}
                                    days={activeDays}
                                    setDays={setActiveDays}
                                    minCount={0}
                                />
                                <DaySelector
                                    label="Rest Days"
                                    description={`Days when no ${study.toLowerCase()} goals are scheduled.`}
                                    days={restDays}
                                    setDays={setRestDays}
                                    minCount={0}
                                />
                            </div>

                            <hr className="super-card-divider" />

                            {/* Timezone */}
                            <div className="space-y-3">
                                <h3 className="text-sm font-medium text-foreground/80">Timezone</h3>
                                <select
                                    value={timezone}
                                    onChange={(e) => {
                                        setTimezone(e.target.value)
                                        localStorage.setItem('userTimezone', e.target.value)
                                        toast.success('Timezone updated!')
                                    }}
                                    className="journal-select w-full"
                                >
                                    <option value="">Auto-detect</option>
                                    {TIMEZONES.map(tz => (
                                        <option key={tz.value} value={tz.value}>
                                            {tz.label} (UTC{ tz.offset })
                                        </option>
                                    ))}
                                </select>
                                <p className="text-[11px] text-muted-foreground">
                                    Current: {new Date().toLocaleTimeString([], { timeZone: timezone || undefined })}
                                </p>
                            </div>
                        </div>

                        {/* Super-Card 2: Appearance & Theme */}
                        <div className="dashboard-card p-6 space-y-5">
                            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                                <span className="text-primary">🎨</span> Appearance & Theme
                            </h2>
                            <hr className="super-card-divider" />

                            <ThemeScheduler embedded />

                            <hr className="super-card-divider" />

                            <ThemeCustomizer embedded />
                        </div>

                    </div>

                    {/* ── RIGHT COLUMN ── */}
                    <div className="space-y-5">

                        {/* Super-Card 3: Integrations & Sync */}
                        <div className="dashboard-card p-6 space-y-5">
                            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                                <span className="text-primary">🔗</span> Integrations & Sync
                            </h2>
                            <hr className="super-card-divider" />

                            {/* Notifications */}
                            <div className="space-y-4">
                                <h3 className="text-sm font-medium text-foreground/80">Notifications</h3>

                                {notificationPermission !== 'granted' ? (
                                    <div className="space-y-3">
                                        <p className="text-sm text-muted-foreground">
                                            Enable push notifications to receive reminders and updates.
                                        </p>
                                        <button
                                            onClick={handleEnableNotifications}
                                            className="btn-settings-primary w-full"
                                        >
                                            Enable Push Notifications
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
                                                        <label className="block text-xs text-muted-foreground mb-1">Reminder Time</label>
                                                        <input
                                                            type="time"
                                                            value={reminderTime}
                                                            onChange={(e) => setReminderTime(e.target.value)}
                                                            className="journal-input"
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

                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={testNotification}
                                                        className="btn-settings-secondary text-xs"
                                                    >
                                                        Test Notification
                                                    </button>
                                                    <div className="flex-1">
                                                        <select
                                                            value={notificationSound}
                                                            onChange={(e) => setNotificationSound(e.target.value)}
                                                            className="journal-select w-full text-sm"
                                                        >
                                                            <option value="bell">Bell</option>
                                                            <option value="chime">Chime</option>
                                                            <option value="tone">Tone</option>
                                                            <option value="none">None</option>
                                                        </select>
                                                    </div>
                                                    <button
                                                        onClick={playTestSound}
                                                        className="btn-settings-secondary text-xs"
                                                    >
                                                        Test
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>

                            <hr className="super-card-divider" />

                            {/* Calendar Export */}
                            <CalendarExport embedded />

                            <hr className="super-card-divider" />

                            {/* Data Management */}
                            <div className="space-y-3">
                                <h3 className="text-sm font-medium text-foreground/80">Data Management</h3>
                                <div className="flex gap-2">
                                    <button
                                        onClick={handleExport}
                                        disabled={exporting}
                                        className="btn-settings-primary flex-1"
                                    >
                                        {exporting ? 'Exporting...' : 'Export JSON'}
                                    </button>
                                    <label className="flex-1">
                                        <input
                                            type="file"
                                            accept=".json"
                                            onChange={handleImport}
                                            className="hidden"
                                        />
                                        <span className="btn-settings-secondary block text-center cursor-pointer">
                                            Import JSON
                                        </span>
                                    </label>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        onClick={async () => {
                                            try {
                                                const res = await fetch('/api/goals')
                                                const data = await res.json()
                                                if (data.success) {
                                                    const csv = exportGoalsToCSV(data.data)
                                                    downloadFile(csv, `goals-${new Date().toISOString().split('T')[0]}.csv`)
                                                    toast.success('Goals exported!')
                                                }
                                            } catch {
                                                toast.error('Failed to export')
                                            }
                                        }}
                                        className="btn-settings-secondary text-xs"
                                    >
                                        Goals CSV
                                    </button>
                                    <button
                                        onClick={async () => {
                                            try {
                                                const res = await fetch('/api/focus-sessions')
                                                const data = await res.json()
                                                if (data.success) {
                                                    const csv = exportSessionsToCSV(
                                                        (data.data || []).map((s: any) => ({
                                                            goalName: s.goalName || s.tag || null,
                                                            duration: s.durationMinutes,
                                                            completedAt: s.createdAt,
                                                        }))
                                                    )
                                                    downloadFile(csv, `sessions-${new Date().toISOString().split('T')[0]}.csv`)
                                                    toast.success('Sessions exported!')
                                                }
                                            } catch {
                                                toast.error('Failed to export')
                                            }
                                        }}
                                        className="btn-settings-secondary text-xs"
                                    >
                                        Sessions CSV
                                    </button>
                                    <button
                                        onClick={async () => {
                                            try {
                                                const res = await fetch('/api/habits')
                                                const data = await res.json()
                                                if (data.success) {
                                                    const csv = exportHabitsToCSV(data.data || [])
                                                    downloadFile(csv, `habits-${new Date().toISOString().split('T')[0]}.csv`)
                                                    toast.success('Habits exported!')
                                                }
                                            } catch {
                                                toast.error('Failed to export')
                                            }
                                        }}
                                        className="btn-settings-secondary text-xs"
                                    >
                                        Habits CSV
                                    </button>
                                    <button
                                        onClick={async () => {
                                            try {
                                                const res = await fetch('/api/todos')
                                                const data = await res.json()
                                                if (data.success) {
                                                    const csv = exportTodosToCSV(data.data || [])
                                                    downloadFile(csv, `todos-${new Date().toISOString().split('T')[0]}.csv`)
                                                    toast.success('Todos exported!')
                                                }
                                            } catch {
                                                toast.error('Failed to export')
                                            }
                                        }}
                                        className="btn-settings-secondary text-xs"
                                    >
                                        Todos CSV
                                    </button>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => window.open('/api/export?format=json&type=all', '_blank')}
                                        className="btn-settings-secondary flex-1 text-xs"
                                    >
                                        Export All (Server)
                                    </button>
                                    <button
                                        onClick={() => window.open('/api/export?format=csv&type=all', '_blank')}
                                        className="btn-settings-secondary flex-1 text-xs"
                                    >
                                        Export All CSV
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Super-Card 4: Archive & Weekly Digest */}
                        <div className="dashboard-card p-6 space-y-5">
                            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                                <span className="text-primary">📦</span> Archive & Weekly Digest
                            </h2>
                            <hr className="super-card-divider" />

                            {/* Email Digest */}
                            <EmailDigest embedded />

                            <hr className="super-card-divider" />

                            {/* Snapshots */}
                            <div className="space-y-3">
                                <SnapshotManager />
                            </div>

                            {/* Archived Goals */}
                            {archivedGoals.length > 0 && (
                                <>
                                    <hr className="super-card-divider" />
                                <div className="space-y-3">
                                    <h3 className="text-sm font-medium text-foreground/80">Archived Goals</h3>
                                    <div className="space-y-2 max-h-48 overflow-y-auto">
                                        {archivedGoals.map(goal => (
                                            <div
                                                key={goal.id}
                                                className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg"
                                            >
                                                <div className="min-w-0">
                                                    <span className="font-medium text-sm truncate block">{goal.name}</span>
                                                    <span className="text-[11px] text-muted-foreground">{goal.type}</span>
                                                </div>
                                                <div className="flex gap-2 shrink-0">
                                                    <button
                                                        onClick={() => handleRestoreGoal(goal.id)}
                                                        className="text-primary hover:underline text-xs"
                                                    >
                                                        Restore
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteArchivedGoal(goal.id)}
                                                        className="text-destructive hover:underline text-xs"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                </>
                            )}
                        </div>

                        {/* Super-Card 5: Sessions & Security */}
                        <div className="dashboard-card p-6 space-y-5">
                            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                                <span className="text-primary">🔐</span> Sessions & Security
                            </h2>
                            <hr className="super-card-divider" />

                            <div className="space-y-3">
                                <h3 className="text-sm font-medium text-foreground/80">Active Sessions</h3>
                                <p className="text-xs text-muted-foreground">
                                    Devices currently logged into your account. Revoke sessions you don't recognize.
                                </p>
                                <SessionManager />
                            </div>
                        </div>

                    </div>

                </div>

                {/* ═══ Full-Width Footer: Account & Support ═══ */}
                <div className="dashboard-card p-6">
                    <h2 className="text-lg font-semibold text-foreground mb-4">Account & Support</h2>
                    <div className="flex flex-col sm:flex-row gap-3">
                        <button
                            onClick={restartOnboarding}
                            className="btn-settings-secondary flex-1"
                        >
                            Restart Tour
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
                            className="btn-settings-secondary flex-1"
                        >
                            Reset Stale Streaks
                        </button>
                        <button
                            onClick={handleLogout}
                            disabled={saving}
                            className="btn-settings-danger flex-1"
                        >
                            {saving ? 'Logging out...' : 'Logout'}
                        </button>
                        <button
                            onClick={handleDeleteAccount}
                            disabled={saving}
                            className="btn-settings-danger flex-1"
                        >
                            {saving ? 'Deleting...' : 'Delete Account'}
                        </button>
                    </div>
                </div>

                {/* ═══ Save Button ═══ */}
                <div className="flex justify-center pb-4">
                    <Link
                        href="/changelog"
                        className="text-sm text-muted-foreground/60 hover:text-foreground transition-colors"
                    >
                        View Changelog →
                    </Link>
                </div>
                <div className="flex justify-center pb-8">
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="btn-settings-primary px-12 py-3 text-base"
                    >
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>

            </div>
        </ParchmentWrapper>
    )
}
