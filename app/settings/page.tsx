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
import { ArrowLeft, ChevronRight } from 'lucide-react'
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
    const [expandedSection, setExpandedSection] = useState<string | null>('preferences')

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

        const savedTimezone = localStorage.getItem('userTimezone') || Intl.DateTimeFormat().resolvedOptions().timeZone
        setTimezone(savedTimezone)
    }, [])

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
                toast.success('Settings saved!')
            } else {
                throw new Error('Failed to save')
            }
        } catch (e) {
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
        sendNotification('Test', 'Notifications are working!', '/settings')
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
                exportDate: new Date().toISOString(), version: '1.0',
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
            toast.success('Data exported!')
        } catch (e) {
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
                toast.success('Data imported! Refresh to see changes.')
            } catch (e) {
                toast.error('Failed to import data.')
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
            }
        } catch { toast.error('Failed to restore') }
    }

    const handleDeleteArchivedGoal = async (goalId: string) => {
        const goal = archivedGoals.find(g => g.id === goalId)
        if (!goal) return
        try {
            const res = await fetch(`/api/goals?goalId=${goalId}`, { method: 'DELETE' })
            const data = await res.json()
            if (data.success) {
                setArchivedGoals(prev => prev.filter(g => g.id !== goalId))
                toast.success(`"${goal.name}" deleted`)
            }
        } catch { toast.error('Failed to delete') }
    }

    const toggleDay = (list: string[], setList: (v: string[]) => void, day: string, minCount: number = 1) => {
        if (list.includes(day)) {
            if (list.length > minCount) setList(list.filter(d => d !== day))
        } else {
            setList([...list, day])
        }
    }

    const handleLogout = async () => {
        if (!confirm('Are you sure you want to logout?')) return
        setSaving(true)
        try {
            const response = await fetch('/api/auth/logout', { method: 'POST' })
            if (!response.ok) throw new Error('Logout failed')
            toast.success('Logged out')
            setTimeout(() => { window.location.href = '/login' }, 500)
        } catch { toast.error('Failed to logout') } finally { setSaving(false) }
    }

    const handleDeleteAccount = async () => {
        if (!confirm('Delete your account? This cannot be undone.')) return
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
            <ParchmentWrapper>
                <div className="max-w-5xl mx-auto">
                    <div className="animate-pulse space-y-4">
                        <div className="h-8 bg-secondary rounded w-1/4" />
                        <div className="h-64 bg-secondary rounded" />
                    </div>
                </div>
            </ParchmentWrapper>
        )
    }

    const sections = [
        { id: 'preferences', title: 'Preferences & Schedule', icon: '📋' },
        { id: 'appearance', title: 'Appearance & Theme', icon: '🎨' },
        { id: 'integrations', title: 'Integrations & Sync', icon: '🔗' },
        { id: 'archive', title: 'Archive & Weekly Digest', icon: '📦' },
        { id: 'security', title: 'Sessions & Security', icon: '🔐' },
    ]

    return (
        <ParchmentWrapper>
            <div className="max-w-5xl mx-auto space-y-3 md:space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 bg-primary/10 border border-primary/20 rounded-xl flex items-center justify-center">
                            <span className="text-base">⚙️</span>
                        </div>
                        <div>
                            <h1 className="font-serif text-lg md:text-2xl text-foreground italic">Settings</h1>
                            <p className="text-[10px] md:text-xs text-muted-foreground tabular-mono">App configurations</p>
                        </div>
                    </div>
                    <Link href="/" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors min-h-[44px] py-2">
                        <ArrowLeft size={14} />
                        <span className="hidden md:inline">Dashboard</span>
                    </Link>
                </div>

                {/* Mobile: Accordion Sections */}
                <div className="md:hidden space-y-2">
                    {sections.map(section => (
                        <div key={section.id} className="compact-card overflow-hidden">
                            <button
                                onClick={() => setExpandedSection(expandedSection === section.id ? null : section.id)}
                                className="w-full flex items-center justify-between p-3 text-left"
                            >
                                <span className="flex items-center gap-2 text-sm font-medium">
                                    <span>{section.icon}</span>
                                    {section.title}
                                </span>
                                <ChevronRight
                                    size={16}
                                    className={`text-muted-foreground transition-transform ${expandedSection === section.id ? 'rotate-90' : ''}`}
                                />
                            </button>
                            {expandedSection === section.id && (
                                <div className="px-3 pb-3 border-t border-border/30 pt-3">
                                    {section.id === 'preferences' && (
                                        <div className="space-y-4">
                                            <div className="grid grid-cols-2 gap-3">
                                                <div>
                                                    <label className="block text-[10px] text-muted-foreground mb-1">Work (min)</label>
                                                    <input type="number" value={pomodoroWork} onChange={(e) => setPomodoroWork(Number(e.target.value))}
                                                        className="mobile-compact-input w-full bg-muted border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary" min={1} max={120} />
                                                </div>
                                                <div>
                                                    <label className="block text-[10px] text-muted-foreground mb-1">Break (min)</label>
                                                    <input type="number" value={pomodoroBreak} onChange={(e) => setPomodoroBreak(Number(e.target.value))}
                                                        className="mobile-compact-input w-full bg-muted border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary" min={1} max={30} />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-[10px] text-muted-foreground mb-1">Your Role</label>
                                                <select value={role} onChange={(e) => setRole(e.target.value)}
                                                    className="mobile-compact-input w-full bg-muted border border-border rounded-xl text-sm focus:outline-none focus:border-primary">
                                                    <option value="STUDENT">Student</option>
                                                    <option value="PROFESSIONAL">Professional</option>
                                                    <option value="FREELANCER">Freelancer</option>
                                                    <option value="HOBBYIST">Hobbyist</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-[10px] text-muted-foreground mb-1.5">Active Days</label>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {DAYS_OF_WEEK.map(day => (
                                                        <button key={day} onClick={() => toggleDay(activeDays, setActiveDays, day, 0)}
                                                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${activeDays.includes(day) ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                                                            {day.slice(0, 3)}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-[10px] text-muted-foreground mb-1.5">Rest Days</label>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {DAYS_OF_WEEK.map(day => (
                                                        <button key={day} onClick={() => toggleDay(restDays, setRestDays, day, 0)}
                                                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${restDays.includes(day) ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                                                            {day.slice(0, 3)}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    {section.id === 'appearance' && (
                                        <div className="space-y-4">
                                            <ThemeScheduler embedded />
                                            <ThemeCustomizer embedded />
                                        </div>
                                    )}
                                    {section.id === 'integrations' && (
                                        <div className="space-y-4">
                                            {notificationPermission !== 'granted' ? (
                                                <button onClick={handleEnableNotifications} className="w-full h-10 bg-primary text-primary-foreground rounded-xl text-sm font-medium">
                                                    Enable Push Notifications
                                                </button>
                                            ) : (
                                                <div className="space-y-3">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-sm">Push Notifications</span>
                                                        <button onClick={() => setNotificationsEnabled(!notificationsEnabled)}
                                                            className={`relative w-11 h-6 rounded-full transition-colors ${notificationsEnabled ? 'bg-primary' : 'bg-muted'}`}>
                                                            <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${notificationsEnabled ? 'translate-x-5' : ''}`} />
                                                        </button>
                                                    </div>
                                                    {notificationsEnabled && (
                                                        <>
                                                            <div className="flex items-center justify-between">
                                                                <span className="text-sm">Daily Reminder</span>
                                                                <button onClick={() => setDailyReminder(!dailyReminder)}
                                                                    className={`relative w-11 h-6 rounded-full transition-colors ${dailyReminder ? 'bg-primary' : 'bg-muted'}`}>
                                                                    <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${dailyReminder ? 'translate-x-5' : ''}`} />
                                                                </button>
                                                            </div>
                                                            {dailyReminder && (
                                                                <input type="time" value={reminderTime} onChange={(e) => setReminderTime(e.target.value)}
                                                                    className="mobile-compact-input w-full bg-muted border border-border rounded-xl text-sm" />
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            )}
                                            <CalendarExport embedded />
                                            <div className="space-y-2">
                                                <button onClick={handleExport} disabled={exporting}
                                                    className="w-full h-10 bg-primary text-primary-foreground rounded-xl text-sm font-medium disabled:opacity-50">
                                                    {exporting ? 'Exporting...' : 'Export JSON'}
                                                </button>
                                                <label className="block">
                                                    <input type="file" accept=".json" onChange={handleImport} className="hidden" />
                                                    <span className="block w-full h-10 bg-muted text-foreground rounded-xl text-sm font-medium text-center leading-10 cursor-pointer">Import JSON</span>
                                                </label>
                                            </div>
                                        </div>
                                    )}
                                    {section.id === 'archive' && (
                                        <div className="space-y-3">
                                            <EmailDigest embedded />
                                            <SnapshotManager />
                                            {archivedGoals.length > 0 && (
                                                <div className="space-y-2 max-h-40 overflow-y-auto">
                                                    {archivedGoals.map(goal => (
                                                        <div key={goal.id} className="flex items-center justify-between p-2 bg-secondary/30 rounded-lg">
                                                            <div className="min-w-0">
                                                                <span className="font-medium text-xs truncate block">{goal.name}</span>
                                                                <span className="text-[10px] text-muted-foreground">{goal.type}</span>
                                                            </div>
                                                            <div className="flex gap-2 shrink-0">
                                                                <button onClick={() => handleRestoreGoal(goal.id)} className="text-primary text-[11px]">Restore</button>
                                                                <button onClick={() => handleDeleteArchivedGoal(goal.id)} className="text-destructive text-[11px]">Delete</button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                    {section.id === 'security' && <SessionManager />}
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Desktop: 2-Column Grid */}
                <div className="hidden md:grid grid-cols-2 gap-5">
                    <div className="space-y-5">
                        <div className="dashboard-card p-6 space-y-5">
                            <h2 className="text-lg font-semibold flex items-center gap-2"><span className="text-primary">📋</span> Preferences & Schedule</h2>
                            <hr className="super-card-divider" />
                            <div className="space-y-3">
                                <h3 className="text-sm font-medium">Focus Timer</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs text-muted-foreground mb-1">Work (min)</label>
                                        <input type="number" value={pomodoroWork} onChange={(e) => setPomodoroWork(Number(e.target.value))} className="journal-input" min={1} max={120} />
                                    </div>
                                    <div>
                                        <label className="block text-xs text-muted-foreground mb-1">Break (min)</label>
                                        <input type="number" value={pomodoroBreak} onChange={(e) => setPomodoroBreak(Number(e.target.value))} className="journal-input" min={1} max={30} />
                                    </div>
                                </div>
                            </div>
                            <hr className="super-card-divider" />
                            <div className="space-y-3">
                                <h3 className="text-sm font-medium">Your Role</h3>
                                <select value={role} onChange={(e) => setRole(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-muted/30 border border-border/30 text-sm">
                                    <option value="STUDENT">Student</option>
                                    <option value="PROFESSIONAL">Professional</option>
                                    <option value="FREELANCER">Freelancer</option>
                                    <option value="HOBBYIST">Hobbyist</option>
                                </select>
                            </div>
                            <hr className="super-card-divider" />
                            <div className="space-y-3">
                                <label className="block text-sm font-medium">{schedule} Days</label>
                                <div className="flex flex-wrap gap-2">
                                    {DAYS_OF_WEEK.map(day => (
                                        <button key={day} onClick={() => toggleDay(activeDays, setActiveDays, day, 0)}
                                            className={`min-h-[44px] px-3 py-1.5 rounded-lg text-sm font-medium transition ${activeDays.includes(day) ? 'bg-primary text-primary-foreground' : 'bg-secondary'}`}>
                                            {day.slice(0, 3)}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className="dashboard-card p-6 space-y-5">
                            <h2 className="text-lg font-semibold flex items-center gap-2"><span className="text-primary">🎨</span> Appearance</h2>
                            <hr className="super-card-divider" />
                            <ThemeScheduler embedded />
                            <hr className="super-card-divider" />
                            <ThemeCustomizer embedded />
                        </div>
                    </div>
                    <div className="space-y-5">
                        <div className="dashboard-card p-6 space-y-5">
                            <h2 className="text-lg font-semibold flex items-center gap-2"><span className="text-primary">🔗</span> Integrations</h2>
                            <hr className="super-card-divider" />
                            {notificationPermission !== 'granted' ? (
                                <button onClick={handleEnableNotifications} className="btn-settings-primary w-full">Enable Push Notifications</button>
                            ) : (
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium">Push Notifications</span>
                                        <button onClick={() => setNotificationsEnabled(!notificationsEnabled)}
                                            className={`relative w-12 h-6 rounded-full transition-colors ${notificationsEnabled ? 'bg-primary' : 'bg-muted'}`}>
                                            <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${notificationsEnabled ? 'translate-x-6' : ''}`} />
                                        </button>
                                    </div>
                                </div>
                            )}
                            <hr className="super-card-divider" />
                            <CalendarExport embedded />
                            <hr className="super-card-divider" />
                            <div className="space-y-3">
                                <h3 className="text-sm font-medium">Data Management</h3>
                                <div className="flex gap-2">
                                    <button onClick={handleExport} disabled={exporting} className="btn-settings-primary flex-1">{exporting ? 'Exporting...' : 'Export JSON'}</button>
                                    <label className="flex-1">
                                        <input type="file" accept=".json" onChange={handleImport} className="hidden" />
                                        <span className="btn-settings-secondary block text-center cursor-pointer">Import JSON</span>
                                    </label>
                                </div>
                            </div>
                        </div>
                        <div className="dashboard-card p-6 space-y-5">
                            <h2 className="text-lg font-semibold flex items-center gap-2"><span className="text-primary">📦</span> Archive</h2>
                            <hr className="super-card-divider" />
                            <EmailDigest embedded />
                            <hr className="super-card-divider" />
                            <SnapshotManager />
                        </div>
                        <div className="dashboard-card p-6 space-y-5">
                            <h2 className="text-lg font-semibold flex items-center gap-2"><span className="text-primary">🔐</span> Security</h2>
                            <hr className="super-card-divider" />
                            <SessionManager />
                        </div>
                    </div>
                </div>

                {/* Account & Support */}
                <div className="dashboard-card p-4 md:p-6">
                    <h2 className="text-base md:text-lg font-semibold mb-3">Account & Support</h2>
                    <div className="grid grid-cols-2 md:flex md:flex-row gap-2">
                        <button onClick={restartOnboarding} className="btn-settings-secondary text-xs md:text-sm">Restart Tour</button>
                        <button onClick={handleLogout} disabled={saving} className="btn-settings-danger text-xs md:text-sm">{saving ? 'Logging out...' : 'Logout'}</button>
                        <button onClick={handleDeleteAccount} disabled={saving} className="btn-settings-danger text-xs md:text-sm col-span-2 md:col-span-1">{saving ? 'Deleting...' : 'Delete Account'}</button>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex flex-col items-center gap-2 pb-8">
                    <Link href="/changelog" className="text-xs text-muted-foreground hover:text-foreground transition-colors">View Changelog</Link>
                    <button onClick={handleSave} disabled={saving}
                        className="mobile-compact-btn-lg bg-primary text-primary-foreground hover:bg-primary/90 w-full md:w-auto">
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </div>
        </ParchmentWrapper>
    )
}
