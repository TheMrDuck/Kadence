'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import ThemeScheduler from '@/components/ThemeScheduler'
import { restartOnboarding } from '@/components/OnboardingFlow'
import SessionManager from '@/components/SessionManager'
import SnapshotManager from '@/components/SnapshotManager'
import { enableNotifications, sendNotification, usePWA } from '@/hooks/usePWA'
import CalendarExport from '@/components/CalendarExport'
import EmailDigest from '@/components/EmailDigest'
import ThemeCustomizer from '@/components/ThemeCustomizer'

import { DrawablyButton } from 'drawably/react'
import Link from 'next/link'
import {
    Save,
    Bell,
    Calendar,
    Shield,
    Palette,
    Clock,
    Download,
    Upload,
    RotateCcw,
    LogOut,
    Trash2,
    Check,
    Loader2,
} from 'lucide-react'
import { useRoleLabels } from '@/hooks/useRoleLabels'

interface ArchivedGoal {
    id: string
    name: string
    type: string
    archivedAt?: string
}

const DAYS_OF_WEEK = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']

export default function SettingsPage() {
    const [pomodoroWork, setPomodoroWork] = useState(25)
    const [pomodoroBreak, setPomodoroBreak] = useState(5)
    const [notificationSound, setNotificationSound] = useState('bell')
    const [activeDays, setActiveDays] = useState<string[]>(['Saturday', 'Sunday', 'Monday', 'Tuesday'])
    const [restDays, setRestDays] = useState<string[]>(['Friday'])
    const [role, setRole] = useState<string>('HOBBYIST')
    const { schedule } = useRoleLabels()
    const { pushSubscription, subscribeToPush, unsubscribeFromPush } = usePWA()

    const [notificationsEnabled, setNotificationsEnabled] = useState(false)
    const [dailyReminder, setDailyReminder] = useState(true)
    const [reminderTime, setReminderTime] = useState('09:00')
    const [streakReminder, setStreakReminder] = useState(true)
    const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default')
    const [pushSubscribed, setPushSubscribed] = useState(false)
    const [pushSubscribing, setPushSubscribing] = useState(false)

    const [archivedGoals, setArchivedGoals] = useState<ArchivedGoal[]>([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [exporting, setExporting] = useState(false)

    const [animationsEnabled, setAnimationsEnabledState] = useState(true)
    const [pendingLogout, setPendingLogout] = useState(false)

    useEffect(() => {
        const stored = localStorage.getItem('dashboard_animations_enabled')
        if (stored !== null) {
            setAnimationsEnabledState(stored !== 'false')
        }
    }, [])

    const setAnimationsEnabled = (enabled: boolean) => {
        setAnimationsEnabledState(enabled)
        localStorage.setItem('dashboard_animations_enabled', enabled.toString())
    }

    // Also import useEffect at top
    const [pendingDeleteAccount, setPendingDeleteAccount] = useState(false)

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
                        id: g.id, name: g.name, type: g.type, archivedAt: g.updatedAt
                    })))
                }
            })
            .catch(() => {
                const archived = localStorage.getItem('archivedGoals')
                if (archived) setArchivedGoals(JSON.parse(archived))
            })

        if ('Notification' in window) setNotificationPermission(Notification.permission)

        const savedSettings = localStorage.getItem('notificationSettings')
        if (savedSettings) {
            const settings = JSON.parse(savedSettings)
            setNotificationsEnabled(settings.enabled)
            setDailyReminder(settings.dailyReminder)
            setReminderTime(settings.reminderTime)
            setStreakReminder(settings.streakReminder)
        }

        setPushSubscribed(!!pushSubscription)
    }, [pushSubscription])

    const handleSave = async () => {
        setSaving(true)
        try {
            const res = await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ pomodoroWork, pomodoroBreak, notificationSound, activeDays, restDays, role })
            })
            if (res.ok) {
                localStorage.setItem('notificationSettings', JSON.stringify({
                    enabled: notificationsEnabled, dailyReminder, reminderTime, streakReminder,
                }))
                toast.success('Settings saved successfully')
            } else {
                throw new Error('Failed to save')
            }
        } catch {
            toast.error('Failed to save settings')
        } finally {
            setSaving(false)
        }
    }

    const handleEnableNotifications = async () => {
        // enableNotifications already shows a toast — don't show another one here
        const granted = await enableNotifications()
        if (granted) {
            setNotificationPermission('granted')
            setNotificationsEnabled(true)
        }
    }

    const handleExport = async () => {
        setExporting(true)
        try {
            const [goalsRes, weeklyPlanRes, statsRes, habitsRes, todosRes] = await Promise.all([
                fetch('/api/goals'), fetch('/api/weekly-plan'), fetch('/api/stats'), fetch('/api/habits'), fetch('/api/todos'),
            ])
            const goals = await goalsRes.json()
            const weeklyPlan = await weeklyPlanRes.json()
            const stats = await statsRes.json()
            const habits = habitsRes.ok ? await habitsRes.json() : { data: [] }
            const todos = todosRes.ok ? await todosRes.json() : { data: [] }
            const exportData = {
                exportDate: new Date().toISOString(), version: '2.0',
                goals: goals.data || [], weeklyPlan: weeklyPlan.data || null,
                habits: habits.data || [], todos: todos.data || [], stats,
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
            toast.success('Data backup downloaded')
        } catch {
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
                if (!data.version) throw new Error('Invalid backup file')
                toast.success('Data imported. Refreshing...')
                setTimeout(() => window.location.reload(), 1000)
            } catch {
                toast.error('Failed to import backup file')
            }
        }
        reader.readAsText(file)
    }

    const toggleDay = (list: string[], setList: (v: string[]) => void, day: string) => {
        if (list.includes(day)) {
            setList(list.filter(d => d !== day))
        } else {
            setList([...list, day])
        }
    }

    const handleLogout = async () => {
        setPendingLogout(false)
        setSaving(true)
        try {
            const response = await fetch('/api/auth/logout', { method: 'POST' })
            if (!response.ok) throw new Error('Logout failed')
            toast.success('Logged out successfully')
            setTimeout(() => { window.location.href = '/login' }, 500)
        } catch { toast.error('Failed to logout') } finally { setSaving(false) }
    }

    const handleDeleteAccount = async () => {
        setPendingDeleteAccount(false)
        const finalConfirm = prompt('Type "DELETE MY ACCOUNT" to confirm:')
        if (finalConfirm !== 'DELETE MY ACCOUNT') { toast.error('Cancelled'); return }
        setSaving(true)
        try {
            const response = await fetch('/api/users/delete', {
                method: 'DELETE', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ confirmDelete: true }),
            })
            if (!response.ok) throw new Error('Failed')
            toast.success('Account deleted')
            setTimeout(() => { window.location.href = '/login' }, 500)
        } catch { toast.error('Failed to delete account') } finally { setSaving(false) }
    }

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="journal-page-header">
                    <div className="h-8 bg-muted animate-pulse rounded w-1/3" />
                </div>
                <div className="journal-card p-6 h-64 animate-pulse" />
            </div>
        )
    }

    return (
        <div className="space-y-8">
                {/* ── Journal Page Header ── */}
                <div className="journal-page-header flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                        <p className="type-overline" style={{ marginBottom: '0.25rem' }}>Preferences</p>
                        <h1 className="journal-page-date">Sanctuary Settings</h1>
                        <p className="journal-page-entry-line">
                            Configure your schedule, timer defaults, theme, and data backups.
                        </p>
                    </div>

                    {/* Primary Save Action */}
                    <DrawablyButton
                        variant="solid"
                        onClick={handleSave}
                        disabled={saving}
                        className="px-4 py-2 font-semibold text-xs self-start md:self-auto shrink-0 cursor-pointer"
                    >
                        <span className="flex items-center gap-1.5">
                            <Save size={16} aria-hidden="true" />
                            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                        </span>
                    </DrawablyButton>
                </div>

            {/* ── 2-Column Editorial Grid ── */}
            <div className="editorial-grid">

                {/* Column 1: Preferences & Appearance */}
                <div className="journal-section">

                    {/* Schedule & Focus Defaults */}
                    <div className="journal-card p-4 sm:p-6 paper-grain max-w-full overflow-hidden">
                        <div className="chapter-header mb-5">

                            <span className="chapter-title flex items-center gap-2">
                                <Clock size={18} className="text-primary" />
                                Schedule & Focus Timer
                            </span>
                        </div>

                        <div className="space-y-6">
                            {/* Focus Timer */}
                            <div>
                                <label className="type-overline block mb-2" htmlFor="pomodoro-work">Pomodoro Intervals</label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                                    <div>
                                        <span className="type-caption block mb-1">Focus Duration (min)</span>
                                        <input
                                            type="number"
                                            value={pomodoroWork}
                                            onChange={(e) => setPomodoroWork(Number(e.target.value))}
                                            className="field-input"
                                            aria-label="Focus duration in minutes"
                                            min={1}
                                            max={120}
                                        />
                                    </div>
                                    <div>
                                        <span className="type-caption block mb-1">Break Duration (min)</span>
                                        <input
                                            type="number"
                                            value={pomodoroBreak}
                                            onChange={(e) => setPomodoroBreak(Number(e.target.value))}
                                            className="field-input"
                                            aria-label="Break duration in minutes"
                                            min={1}
                                            max={30}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* User Role */}
                            <div>
                                <label className="type-overline block mb-2" htmlFor="role-select">Persona / Profile Role</label>
                                <select
                                    id="role-select"
                                    value={role}
                                    onChange={(e) => setRole(e.target.value)}
                                    className="field-input"
                                >
                                    <option value="HOBBYIST">Hobbyist / Personal Planner</option>
                                    <option value="STUDENT">Student</option>
                                    <option value="PROFESSIONAL">Professional</option>
                                    <option value="FREELANCER">Freelancer</option>
                                </select>
                            </div>

                            {/* Active Days */}
                            <div>
                                <label className="type-overline block mb-2">{schedule} Active Days</label>
                                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                                    {DAYS_OF_WEEK.map(day => {
                                        const isActive = activeDays.includes(day)
                                        return (
                                            <DrawablyButton
                                                key={day}
                                                type="button"
                                                variant={isActive ? 'solid' : 'outline'}
                                                tone={isActive ? undefined : 'neutral'}
                                                onClick={() => toggleDay(activeDays, setActiveDays, day)}
                                                className="text-xs px-2.5 py-1 cursor-pointer"
                                            >
                                                {day.slice(0, 3)}
                                            </DrawablyButton>
                                        )
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Appearance & Themes */}
                    <div className="journal-card p-4 sm:p-6 paper-grain max-w-full overflow-hidden">
                        <div className="chapter-header mb-5">

                            <span className="chapter-title flex items-center gap-2">
                                <Palette size={18} className="text-primary" />
                                Appearance & Themes
                            </span>
                        </div>

                        <div className="space-y-6">
                            <ThemeScheduler embedded />
                            <div className="rule-line" />
                            <ThemeCustomizer embedded />
                            <div className="rule-line" />
                            <div className="flex items-center justify-between py-2">
                                <span className="type-label">Section Animations</span>
                                <span className="touch-target-sm">
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={animationsEnabled}
                                        aria-label="Enable section animations"
                                        onClick={() => setAnimationsEnabled(!animationsEnabled)}
                                        className={`relative w-11 h-6 rounded-full transition-colors ${animationsEnabled ? 'bg-primary' : 'bg-muted'}`}
                                    >
                                        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-card shadow transition-transform ${animationsEnabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
                                    </button>
                                </span>
                            </div>
                        </div>
                    </div>

                </div>

                {/* Column 2: Integrations, Backup & Account */}
                <div className="journal-section">

                    {/* Notifications & Export */}
                    <div className="journal-card p-4 sm:p-6 paper-grain max-w-full overflow-hidden">
                        <div className="chapter-header mb-5">

                            <span className="chapter-title flex items-center gap-2">
                                <Bell size={18} className="text-primary" />
                                Notifications & Sync
                            </span>
                        </div>

                        <div className="space-y-6">
                            {/* Push notifications */}
                            <div>
                                {notificationPermission !== 'granted' ? (
                                    <DrawablyButton
                                        variant="outline"
                                        tone="neutral"
                                        onClick={handleEnableNotifications}
                                        className="w-full py-2 text-xs font-semibold cursor-pointer"
                                    >
                                        <span className="flex items-center justify-center gap-2">
                                            <Bell size={15} />
                                            <span>Enable Push Notifications</span>
                                        </span>
                                    </DrawablyButton>
                                ) : (
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between py-2">
                                            <span className="type-label">Push Notifications</span>
                                            <span className="touch-target-sm">
                                                <button
                                                    type="button"
                                                    role="switch"
                                                    aria-checked={notificationsEnabled}
                                                    aria-label="Enable push notifications"
                                                    onClick={() => setNotificationsEnabled(!notificationsEnabled)}
                                                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                                                        notificationsEnabled
                                                            ? 'bg-primary border-primary'
                                                            : 'bg-muted-foreground/25 dark:bg-zinc-800 border-border/80'
                                                    }`}
                                                >
                                                    <span
                                                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background dark:bg-foreground shadow-sm ring-0 transition duration-200 ease-in-out mt-[1px] ml-[1px] ${
                                                            notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
                                                        }`}
                                                    />
                                                </button>
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-between py-2">
                                            <span className="type-label">Background Push (works offline)</span>
                                            {pushSubscribed ? (
                                                <DrawablyButton
                                                    variant="outline"
                                                    tone="neutral"
                                                    type="button"
                                                    onClick={async () => {
                                                        setPushSubscribing(true)
                                                        await unsubscribeFromPush()
                                                        setPushSubscribed(false)
                                                        setPushSubscribing(false)
                                                    }}
                                                    disabled={pushSubscribing}
                                                    className="px-3 py-1 text-xs font-medium cursor-pointer"
                                                >
                                                    <span className="flex items-center gap-2">
                                                        {pushSubscribing ? (
                                                            <Loader2 size={14} className="animate-spin" />
                                                        ) : (
                                                            <Check size={14} className="text-verdigris" />
                                                        )}
                                                        <span>{pushSubscribing ? 'Unsubscribing...' : 'Subscribed'}</span>
                                                    </span>
                                                </DrawablyButton>
                                            ) : (
                                                <DrawablyButton
                                                    variant="solid"
                                                    type="button"
                                                    onClick={async () => {
                                                        setPushSubscribing(true)
                                                        const success = await subscribeToPush()
                                                        if (success) setPushSubscribed(true)
                                                        setPushSubscribing(false)
                                                    }}
                                                    disabled={pushSubscribing}
                                                    className="px-3 py-1 text-xs font-medium cursor-pointer"
                                                >
                                                    <span className="flex items-center gap-2">
                                                        {pushSubscribing ? (
                                                            <Loader2 size={14} className="animate-spin" />
                                                        ) : (
                                                            <Bell size={14} />
                                                        )}
                                                        <span>{pushSubscribing ? 'Subscribing...' : 'Subscribe'}</span>
                                                    </span>
                                                </DrawablyButton>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="rule-line" />
                            <CalendarExport embedded />
                        </div>
                    </div>

                    {/* Data Backup & Restore */}
                    <div className="journal-card p-4 sm:p-6 paper-grain max-w-full overflow-hidden">
                        <div className="chapter-header mb-5">

                            <span className="chapter-title flex items-center gap-2">
                                <Download size={18} className="text-primary" />
                                Data & Backups
                            </span>
                        </div>

                        <div className="space-y-4">
                            <div className="flex flex-col sm:flex-row gap-3">
                                <DrawablyButton
                                    onClick={handleExport}
                                    disabled={exporting}
                                    variant="outline" tone="neutral"
                                    className="flex-1"
                                >
                                    <Download size={16} className="mr-1.5" />
                                    <span>{exporting ? 'Exporting...' : 'Export Backup JSON'}</span>
                                </DrawablyButton>
                                <label className="flex-1 cursor-pointer">
                                    <input type="file" accept=".json" onChange={handleImport} className="hidden" />
                                    <DrawablyButton
                                        type="button"
                                        variant="outline" tone="neutral"
                                        className="w-full pointer-events-none"
                                    >
                                        <Upload size={16} className="mr-1.5" />
                                        <span>Import Backup</span>
                                    </DrawablyButton>
                                </label>
                            </div>
                            <div className="rule-line" />
                            <EmailDigest embedded />
                            <div className="rule-line" />
                            <SnapshotManager />
                        </div>
                    </div>

                    {/* Security & Account */}
                    <div className="journal-card p-4 sm:p-6 paper-grain max-w-full overflow-hidden">
                        <div className="chapter-header mb-5">

                            <span className="chapter-title flex items-center gap-2">
                                <Shield size={18} className="text-primary" />
                                Account & Security
                            </span>
                        </div>

                        <div className="space-y-6">
                            <SessionManager />
                            <div className="rule-line" />
                            <div className="flex flex-wrap gap-3">
                                <DrawablyButton
                                    type="button"
                                    onClick={restartOnboarding}
                                    variant="outline" tone="neutral"
                                >
                                    <RotateCcw size={14} className="mr-1.5" />
                                    <span>Restart Tour</span>
                                </DrawablyButton>

                                {pendingLogout ? (
                                    <span className="flex items-center gap-2">
                                        <DrawablyButton type="button" onClick={handleLogout} disabled={saving} variant="solid" tone="danger">
                                            Confirm logout
                                        </DrawablyButton>
                                        <DrawablyButton type="button" onClick={() => setPendingLogout(false)} variant="outline" tone="neutral">
                                            Cancel
                                        </DrawablyButton>
                                    </span>
                                ) : (
                                    <DrawablyButton
                                        type="button"
                                        onClick={() => setPendingLogout(true)}
                                        disabled={saving}
                                        variant="outline" tone="neutral"

                                    >
                                        <LogOut size={14} className="mr-1.5" />
                                        <span>Log Out</span>
                                    </DrawablyButton>
                                )}

                                {pendingDeleteAccount ? (
                                    <span className="flex items-center gap-2">
                                        <DrawablyButton type="button" onClick={handleDeleteAccount} disabled={saving} variant="solid" tone="danger">
                                            Confirm delete
                                        </DrawablyButton>
                                        <DrawablyButton type="button" onClick={() => setPendingDeleteAccount(false)} variant="outline" tone="neutral">
                                            Cancel
                                        </DrawablyButton>
                                    </span>
                                ) : (
                                    <DrawablyButton
                                        type="button"
                                        onClick={() => setPendingDeleteAccount(true)}
                                        disabled={saving}
                                        variant="solid" tone="danger"

                                    >
                                        <Trash2 size={14} className="mr-1.5" />
                                        <span>Delete Account</span>
                                    </DrawablyButton>
                                )}
                            </div>
                        </div>
                    </div>

                </div>

            </div>

            {/* Bottom Save Action Bar */}
            <div className="flex items-center justify-between pt-6 border-t border-border/40">
                <Link
                    href="/changelog"
                    className="type-caption hover:text-foreground transition-colors"
                >
                    View Changelog
                </Link>

                <DrawablyButton
                    variant="solid"
                    onClick={handleSave}
                    disabled={saving}
                    className="px-5 py-2 font-semibold text-xs cursor-pointer"
                >
                    <span className="flex items-center gap-1.5">
                        <Save size={16} aria-hidden="true" />
                        <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                    </span>
                </DrawablyButton>
            </div>
        </div>
    )
}
