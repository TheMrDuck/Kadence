'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner' // Requires updating import if not installed, but usually part of shadcn or similar. Assuming simple alert if not.
// Actually, let's use simple alert or simple UI feedback if sonner not installed.

export default function SettingsPage() {
    const [pin, setPin] = useState('')
    const [themeAccent, setThemeAccent] = useState('blue')
    const [pomodoroWork, setPomodoroWork] = useState(25)

    // Load settings (Mock load for now, would fetch from API)
    useEffect(() => {
        // fetch('/api/settings')...
    }, [])

    const handleSave = () => {
        // Save to API
        // For now just simulate
        alert('Settings saved! (Simulation)')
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
