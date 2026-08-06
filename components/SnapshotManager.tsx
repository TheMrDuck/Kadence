'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'

interface Snapshot {
    id: string
    label: string
    createdAt: string
    hasGoals: boolean
}

export default function SnapshotManager() {
    const [snapshots, setSnapshots] = useState<Snapshot[]>([])
    const [loading, setLoading] = useState(false)
    const [saving, setSaving] = useState(false)
    const [label, setLabel] = useState('')
    const [pendingAction, setPendingAction] = useState<{ id: string; type: 'restore' | 'delete' } | null>(null)

    const fetchSnapshots = async () => {
        setLoading(true)
        try {
            const res = await fetch('/api/snapshots')
            const data = await res.json()
            if (data.success) {
                setSnapshots(data.data)
            }
        } catch (error) {
            console.error('Error fetching snapshots:', error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchSnapshots()
    }, [])

    const handleSave = async () => {
        setSaving(true)
        try {
            const res = await fetch('/api/snapshots', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'save', label: label || undefined })
            })
            const data = await res.json()
            if (data.success) {
                toast.success('Snapshot saved!')
                setLabel('')
                fetchSnapshots()
            } else {
                toast.error(data.error || 'Failed to save snapshot')
            }
        } catch (error) {
            console.error('Error saving snapshot:', error)
            toast.error('Failed to save snapshot')
        } finally {
            setSaving(false)
        }
    }

    const handleRestore = async (snapshotId: string) => {
        setPendingAction(null)
        setSaving(true)
        try {
            const res = await fetch('/api/snapshots', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'restore', snapshotId })
            })
            const data = await res.json()
            if (data.success) {
                toast.success('Snapshot restored!')
                window.location.reload()
            } else {
                toast.error(data.error || 'Failed to restore snapshot')
            }
        } catch (error) {
            console.error('Error restoring snapshot:', error)
            toast.error('Failed to restore snapshot')
        } finally {
            setSaving(false)
        }
    }

    const handleDelete = async (snapshotId: string) => {
        setPendingAction(null)
        try {
            const res = await fetch(`/api/snapshots?id=${snapshotId}`, { method: 'DELETE' })
            const data = await res.json()
            if (data.success) {
                toast.success('Snapshot deleted')
                fetchSnapshots()
            } else {
                toast.error(data.error || 'Failed to delete snapshot')
            }
        } catch (error) {
            console.error('Error deleting snapshot:', error)
            toast.error('Failed to delete snapshot')
        }
    }

    return (
        <div className="space-y-4">
            <h2 className="text-lg md:text-xl font-semibold flex items-center gap-2">
                💾 Snapshots
            </h2>
            <p className="text-sm text-muted-foreground">
                Save your goals and progress to restore later
            </p>

            {/* Save new snapshot */}
            <div className="flex flex-col sm:flex-row gap-2">
                <input
                    type="text"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="Snapshot label (optional)"
                    className="flex-1 input-standard"
                />
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition disabled:opacity-50"
                >
                    {saving ? 'Saving...' : 'Save Snapshot'}
                </button>
            </div>

            {/* Snapshot list */}
            {loading ? (
                <div className="animate-pulse space-y-2">
                    <div className="h-16 bg-secondary rounded-lg"></div>
                    <div className="h-16 bg-secondary rounded-lg"></div>
                </div>
            ) : snapshots.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                    No snapshots yet. Save your first one!
                </div>
            ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                    {snapshots.map((snapshot) => (
                        <div
                            key={snapshot.id}
                            className="flex items-center justify-between p-3 bg-card border border-border rounded-lg"
                        >
                            <div>
                                <p className="font-medium">{snapshot.label}</p>
                                <p className="text-xs text-muted-foreground">
                                    {new Date(snapshot.createdAt).toLocaleString()}
                                </p>
                            </div>
                            <div className="flex gap-2 items-center">
                                {pendingAction?.id === snapshot.id ? (
                                    <span className="flex items-center gap-1">
                                        <button
                                            onClick={() => pendingAction.type === 'restore' ? handleRestore(snapshot.id) : handleDelete(snapshot.id)}
                                            disabled={saving}
                                            className="px-2 py-1 text-[10px] text-destructive font-medium rounded hover:bg-destructive/10 transition disabled:opacity-50"
                                        >
                                            Confirm
                                        </button>
                                        <button
                                            onClick={() => setPendingAction(null)}
                                            className="px-2 py-1 text-[10px] text-muted-foreground font-medium rounded hover:bg-muted transition"
                                        >
                                            Cancel
                                        </button>
                                    </span>
                                ) : (
                                    <>
                                        <button
                                            onClick={() => setPendingAction({ id: snapshot.id, type: 'restore' })}
                                            disabled={saving}
                                            className="px-3 py-1 text-sm bg-secondary text-foreground rounded hover:bg-secondary/80 transition disabled:opacity-50"
                                        >
                                            Restore
                                        </button>
                                        <button
                                            onClick={() => setPendingAction({ id: snapshot.id, type: 'delete' })}
                                            className="px-3 py-1 text-sm text-destructive hover:bg-destructive/10 rounded transition"
                                        >
                                            Delete
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
