'use client'

import { useState, useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { Mail, Copy, Send } from 'lucide-react'
import { DrawablyButton } from 'drawably/react'

interface WeeklyStats {
    totalFocusMinutes: number
    sessionsCompleted: number
    blocksCompleted: number
    blocksPlanned: number
    checkIns: number
    currentStreak: number
    topGoals: Array<{ name: string; progress: number }>
    moodData?: { average: number; entries: number }
}

export default function EmailDigest({ embedded = false }: { embedded?: boolean }) {
    const [loading, setLoading] = useState(true)
    const [stats, setStats] = useState<WeeklyStats | null>(null)
    const [emailContent, setEmailContent] = useState('')
    const [copied, setCopied] = useState(false)
    const fetchedOnceRef = useRef(false)

    useEffect(() => {
        if (!fetchedOnceRef.current) {
            fetchedOnceRef.current = true
            loadWeeklyStats()
        }
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    const loadWeeklyStats = async () => {
        try {
            // Get focus sessions from localStorage
            const storedSessions = localStorage.getItem('focusSessions')
            const sessions = storedSessions ? JSON.parse(storedSessions) : []

            // Get blocks from API - with auth check
            const blocksRes = await fetch('/api/blocks')
            let blocksData: { success: boolean; data: any[] } = { success: false, data: [] }
            if (blocksRes.ok) {
                try { blocksData = await blocksRes.json() } catch { blocksData = { success: false, data: [] } }
            } else if (blocksRes.status === 401) {
                // Auth required - load what we can from localStorage
                // Auth required for blocks
                setLoading(false)
                fetchedOnceRef.current = true
                return
            }

            // Get goals from API
            const goalsRes = await fetch('/api/goals')
            let goalsData: { success: boolean; data: any[] } = { success: false, data: [] }
            if (goalsRes.ok) {
                try { goalsData = await goalsRes.json() } catch { goalsData = { success: false, data: [] } }
            }

            // Calculate week stats
            const weekAgo = new Date()
            weekAgo.setDate(weekAgo.getDate() - 7)

            const weekSessions = sessions.filter((s: { completedAt: string }) => 
                new Date(s.completedAt) >= weekAgo
            )

            const totalFocusMinutes = weekSessions.reduce((sum: number, s: { duration: number }) => sum + s.duration, 0)
            const blocks = blocksData.success ? (blocksData.data || []) : []
            const goals = goalsData.success ? (goalsData.data || []) : []

            const weekBlocks = blocks.filter((b: { date: string }) => {
                const blockDate = new Date(b.date)
                return blockDate >= weekAgo
            })

            const blocksCompleted = weekBlocks.filter((b: { isCompleted: boolean }) => b.isCompleted).length

            // Get mood data
            const moodRes = await fetch('/api/moods?days=7')
            let moodData: { success: boolean; data: any } = { success: false, data: null }
            if (moodRes.ok) {
                try { moodData = await moodRes.json() } catch { moodData = { success: false, data: null } }
            }

            setStats({
                totalFocusMinutes,
                sessionsCompleted: weekSessions.length,
                blocksCompleted,
                blocksPlanned: weekBlocks.length,
                checkIns: weekSessions.length > 0 ? 1 : 0,
                currentStreak: goals[0]?.currentStreak || 0,
                topGoals: goals.slice(0, 3).map((g: { name: string; progressValue: number }) => ({
                    name: g.name,
                    progress: g.progressValue || 0,
                })),
                moodData: moodData.success && moodData.data ? {
                    average: moodData.data.averageMood,
                    entries: moodData.data.totalEntries,
                } : undefined,
            })

            // Generate email content
            generateEmailContent({
                totalFocusMinutes,
                sessionsCompleted: weekSessions.length,
                blocksCompleted,
                blocksPlanned: weekBlocks.length,
                checkIns: weekSessions.length > 0 ? 1 : 0,
                currentStreak: goals[0]?.currentStreak || 0,
                topGoals: goals.slice(0, 3).map((g: { name: string; progressValue: number }) => ({
                    name: g.name,
                    progress: g.progressValue || 0,
                })),
                moodData: moodData.success && moodData.data ? {
                    average: moodData.data.averageMood,
                    entries: moodData.data.totalEntries,
                } : undefined,
            })
        } catch (error) {
            console.error('Error loading stats:', error)
        } finally {
            setLoading(false)
            fetchedOnceRef.current = true
        }
    }

    const generateEmailContent = (data: WeeklyStats) => {
        const hours = Math.floor(data.totalFocusMinutes / 60)
        const mins = data.totalFocusMinutes % 60
        const completionRate = data.blocksPlanned > 0 
            ? Math.round((data.blocksCompleted / data.blocksPlanned) * 100) 
            : 0

        const moodEmoji = data.moodData && data.moodData.average >= 4 ? '[Happy]' 
            : data.moodData && data.moodData.average >= 3 ? '[Neutral]' 
            : data.moodData && data.moodData.average > 0 ? '[Sad]' : '[Unknown]'

        const content = `
Weekly Progress Report
━━━━━━━━━━━━━━━━━━━━━━━━

Focus Time
• Total: ${hours}h ${mins}m
• Sessions: ${data.sessionsCompleted}

Task Completion
• Completed: ${data.blocksCompleted}/${data.blocksPlanned} blocks
• Rate: ${completionRate}%

Goals Progress
${data.topGoals.map((g, i) => `  ${i + 1}. ${g.name}: ${g.progress}%`).join('\n')}

Streak: ${data.currentStreak} days

Mood: ${moodEmoji} ${data.moodData ? data.moodData.average.toFixed(1) + '/5' : 'Not tracked'}

━━━━━━━━━━━━━━━━━━━━━━━━
Generated by Daily Schedule App
        `.trim()

        setEmailContent(content)
    }

    const copyToClipboard = async () => {
        try {
            await navigator.clipboard.writeText(emailContent)
            setCopied(true)
            toast.success('Email content copied')
            setTimeout(() => setCopied(false), 2000)
        } catch (error) {
            toast.error('Failed to copy')
        }
    }

    const [showPreview, setShowPreview] = useState(false)

    if (loading) {
        if (embedded) {
            return (
                <div className="space-y-3">
                    <div className="animate-pulse space-y-3">
                        <div className="h-6 bg-secondary rounded w-1/3"></div>
                        <div className="h-20 bg-secondary rounded"></div>
                    </div>
                </div>
            )
        }
        return (
            <div className="bg-card rounded-2xl p-5 border border-border">
                <div className="animate-pulse space-y-3">
                    <div className="h-6 bg-secondary rounded w-1/3"></div>
                    <div className="h-40 bg-secondary rounded"></div>
                </div>
            </div>
        )
    }

    const digestContent = (
        <>
            <h3 className="font-bold text-lg flex items-center gap-2 mb-4">
                <Mail size={18} /> Weekly Digest
            </h3>

            {/* Stats Preview */}
            {stats && (
                <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="bg-secondary/50 rounded-lg p-3 text-center">
                        <p className="text-2xl font-bold">
                            {Math.floor(stats.totalFocusMinutes / 60)}h
                        </p>
                        <p className="text-xs text-muted-foreground">Focus Time</p>
                    </div>
                    <div className="bg-secondary/50 rounded-lg p-3 text-center">
                        <p className="text-2xl font-bold">
                            {stats.blocksPlanned > 0 
                                ? Math.round((stats.blocksCompleted / stats.blocksPlanned) * 100)
                                : 0}%
                        </p>
                        <p className="text-xs text-muted-foreground">Completion</p>
                    </div>
                </div>
            )}

            {/* Collapsible Email Preview */}
            {embedded && (
                <div className="mb-4">
                    <DrawablyButton
                        type="button"
                        variant="outline"
                        tone="neutral"
                        onClick={() => setShowPreview(!showPreview)}
                        className="text-xs px-2.5 py-0.5 mb-2 cursor-pointer"
                    >
                        {showPreview ? '▾ Hide preview' : '▸ Show preview'}
                    </DrawablyButton>
                    {showPreview && (
                        <div className="bg-secondary/30 rounded-xl p-4 animate-fade-in">
                            <pre className="text-xs whitespace-pre-wrap font-mono text-muted-foreground">
                                {emailContent}
                            </pre>
                        </div>
                    )}
                </div>
            )}

            {/* Full Email Preview (non-embedded) */}
            {!embedded && (
                <div className="bg-secondary/30 rounded-xl p-4 mb-4">
                    <pre className="text-xs whitespace-pre-wrap font-mono text-muted-foreground">
                        {emailContent}
                    </pre>
                </div>
            )}

            {/* Actions */}
            <DrawablyButton
                onClick={copyToClipboard}
                variant={copied ? 'solid' : 'outline'}
                tone={copied ? undefined : 'neutral'}
                className="w-full"
            >
                {copied ? '✓ Copied!' : <span className="flex items-center justify-center gap-1"><Copy size={14} /> Copy Email Content</span>}
            </DrawablyButton>

            <p className="text-xs text-muted-foreground mt-3 text-center">
                After copying, open your email and paste (Ctrl+V) to share
            </p>
        </>
    )

    if (embedded) {
        return <div className="space-y-1">{digestContent}</div>
    }

    return (
        <div className="bg-card rounded-2xl p-5 border border-border">
            {digestContent}
        </div>
    )
}
