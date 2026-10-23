'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { DrawablyButton, DrawablyInput } from 'drawably/react'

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
                toast.success('Snapshot saved')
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
                toast.success('Snapshot restored')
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
                Snapshots
            </h2>
            <p className="text-sm text-muted-foreground">
                Save your goals and progress to restore later
            </p>

            {/* Save new snapshot */}
            <div className="flex flex-col sm:flex-row gap-2">
                <DrawablyInput
                    type="text"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="Snapshot label (optional)"
                    className="flex-1"
                    aria-label="Snapshot label"
                />
                <DrawablyButton
                    onClick={handleSave}
                    disabled={saving}
                    variant="solid"
                >
                    {saving ? 'Saving...' : 'Save Snapshot'}
                </DrawablyButton>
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
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-card border border-border rounded-lg max-w-full overflow-hidden"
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
                                        <DrawablyButton
                                            onClick={() => pendingAction.type === 'restore' ? handleRestore(snapshot.id) : handleDelete(snapshot.id)}
                                            disabled={saving}
                                            variant="solid"
                                            tone="danger"
                                            className="text-xs"
                                        >
                                            Confirm
                                        </DrawablyButton>
                                        <DrawablyButton
                                            onClick={() => setPendingAction(null)}
                                            variant="outline"
                                            tone="neutral"
                                            className="text-xs"
                                        >
                                            Cancel
                                        </DrawablyButton>
                                    </span>
                                ) : (
                                    <>
                                        <DrawablyButton
                                            onClick={() => setPendingAction({ id: snapshot.id, type: 'restore' })}
                                            disabled={saving}
                                            variant="outline"
                                            tone="neutral"
                                            className="text-sm"
                                        >
                                            Restore
                                        </DrawablyButton>
                                        <DrawablyButton
                                            onClick={() => setPendingAction({ id: snapshot.id, type: 'delete' })}
                                            variant="solid"
                                            tone="danger"
                                            className="text-sm"
                                        >
                                            Delete
                                        </DrawablyButton>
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
