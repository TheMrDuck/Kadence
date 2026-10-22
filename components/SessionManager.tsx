'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { DrawablyButton } from 'drawably/react'

interface Session {
  id: string
  device: string
  ip: string | null
  lastUsed: string
  createdAt: string
  expiresAt: string
  isCurrent: boolean
}

export default function SessionManager() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [revoking, setRevoking] = useState<string | null>(null)

  useEffect(() => {
    fetchSessions()
  }, [])

  const fetchSessions = async () => {
    try {
      const res = await fetch('/api/auth/sessions')
      const data = await res.json()
      if (data.success) {
        setSessions(data.data)
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }

  const handleRevoke = async (sessionId: string) => {
    setRevoking(sessionId)
    try {
      const res = await fetch('/api/auth/sessions', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      })
      const data = await res.json()
      if (data.success) {
        setSessions(prev => prev.filter(s => s.id !== sessionId))
        if (data.isCurrentSession) {
          toast.success('Session ended. Redirecting...')
          setTimeout(() => { window.location.href = '/login' }, 1000)
        } else {
          toast.success('Session revoked')
        }
      } else {
        toast.error(data.error || 'Failed to revoke session')
      }
    } catch {
      toast.error('Failed to revoke session')
    } finally {
      setRevoking(null)
    }
  }

  const handleRevokeAllOthers = async () => {
    const otherSessions = sessions.filter(s => !s.isCurrent)
    if (otherSessions.length === 0) {
      toast('No other active sessions')
      return
    }
    for (const session of otherSessions) {
      await handleRevoke(session.id)
    }
    toast.success(`Revoked ${otherSessions.length} other session(s)`)
  }

  const formatDate = (iso: string) => {
    const d = new Date(iso)
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  const getDeviceIcon = (device: string) => {
    const lower = device.toLowerCase()
    if (lower.includes('chrome') || lower.includes('edge') || lower.includes('firefox') || lower.includes('safari')) return 'browser'
    if (lower.includes('mobile') || lower.includes('iphone') || lower.includes('android')) return 'mobile'
    if (lower.includes('postman') || lower.includes('curl')) return 'api'
    return 'desktop'
  }

  if (loading) {
    return (
      <div className="space-y-2">
        <div className="h-10 bg-secondary/30 rounded animate-pulse" />
        <div className="h-10 bg-secondary/30 rounded animate-pulse" />
      </div>
    )
  }

  if (sessions.length === 0) {
    return <p className="text-sm text-muted-foreground">No active sessions</p>
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
        {sessions.map(session => (
          <div
            key={session.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-secondary/20 rounded-lg max-w-full overflow-hidden"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-lg shrink-0">{getDeviceIcon(session.device)}</span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium truncate">{session.device}</span>
                  {session.isCurrent && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/20 text-primary font-medium">
                      Current
                    </span>
                  )}
                </div>
                <div className="text-xs text-muted-foreground flex flex-wrap gap-x-2">
                  <span>Last used: {formatDate(session.lastUsed)}</span>
                  <span>·</span>
                  <span>Expires: {formatDate(session.expiresAt)}</span>
                </div>
              </div>
            </div>
            <DrawablyButton
              onClick={() => handleRevoke(session.id)}
              disabled={revoking === session.id}
              variant="solid" tone="danger"

              className="text-xs shrink-0 ml-2"
            >
              {revoking === session.id ? 'Revoking...' : 'Revoke'}
            </DrawablyButton>
          </div>
        ))}
      </div>

      {sessions.filter(s => !s.isCurrent).length > 0 && (
        <DrawablyButton
          onClick={handleRevokeAllOthers}
          variant="solid" tone="danger"
          className="w-full text-xs"
        >
          Revoke All Other Sessions
        </DrawablyButton>
      )}
    </div>
  )
}
