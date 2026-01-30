'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner' // Requires updating import if not installed, but usually part of shadcn or similar. Assuming simple alert if not.
// Actually, let's use simple alert or simple UI feedback if sonner not installed.

export default function SettingsPage() {
    const [pin, setPin] = useState('')
    const [themeAccent, setThemeAccent] = useState('blue')
    const [pomodoroWork, setPomodoroWork] = useState(25)

    // Loadsettings
    useEffect(() => {
        fetch('/api/settings')
            .then(res => res.json())
            .then(data => {
                if (data.success && data.data) {
                    setPomodoroWork(data.data.pomodoroWork || 25)
                }
            })
    }, [])

    const handleSave = async () => {
        try {
            const res = await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    pin,
                    pomodoroWork
                })
            })
            if (res.ok) {
                alert('Settings saved successfully!')
                if (pin) alert('Please restart app to apply new PIN (simulation)')
            }
        } catch (e) {
            console.error(e)
            alert('Failed to save.')
        }
    }

    return (
        <div className="max-w-2xl mx-auto space-y-8">
            <h1 className="text-3xl font-bold">Settings</h1>

            <div className="space-y-4 bg-card p-6 rounded-xl border border-border">
                <h2 className="text-xl font-semibold">Security</h2>
                <div>
                    <label className="block text-sm font-medium mb-1">Update PIN</label>
                    <input
                        type="password"
                        value={pin}
                        onChange={(e) => setPin(e.target.value)}
                        placeholder="Enter new 4-digit PIN"
                        className="w-full p-2 rounded bg-input border border-input"
                        maxLength={4}
                    />
                    <p className="text-xs text-muted-foreground mt-1">Leave empty to keep current PIN.</p>
                </div>
            </div>

            <div className="space-y-4 bg-card p-6 rounded-xl border border-border">
                <h2 className="text-xl font-semibold">Focus Mode Configuration</h2>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Work Duration (min)</label>
                        <input
                            type="number"
                            value={pomodoroWork}
                            onChange={(e) => setPomodoroWork(Number(e.target.value))}
                            className="w-full p-2 rounded bg-input border border-input"
                        />
                    </div>
                </div>
            </div>

            <button
                onClick={handleSave}
                className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition"
            >
                Save Changes
            </button>
        </div>
    )
}
