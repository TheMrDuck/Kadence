'use client'

import { useState, useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { generateComprehensiveICal, generateWeeklyBlocksICal, generateScheduleItemsICal, generateFocusSessionsICal, downloadICalFile, CalendarEvent } from '@/lib/ical-export'
import { useRoleLabels } from '@/hooks/useRoleLabels'

interface CalendarExportProps {
    compact?: boolean
    embedded?: boolean
}

interface ExportStats {
    studyBlocks: number
    scheduleItems: number
    focusSessions: number
}

export default function CalendarExport({ compact = false, embedded = false }: CalendarExportProps) {
    const [loading, setLoading] = useState<string | null>(null)
    const [stats, setStats] = useState<ExportStats>({ studyBlocks: 0, scheduleItems: 0, focusSessions: 0 })
    const [lastSync, setLastSync] = useState<Date | null>(null)
    const fetchedOnceRef = useRef(false)
    const { classes, class: className, study, schedule, icalCategory } = useRoleLabels()

    const refreshData = async () => {
        // Prevent repeated calls
        if (loading) return
        
        setLoading('refresh')
        try {
            // Fetch weekly blocks
            const blocksRes = await fetch('/api/blocks')
            let blocksData = { success: false, data: [] }
            if (blocksRes.ok) {
                try {
                    blocksData = await blocksRes.json()
                } catch {
                    blocksData = { success: false, data: [] }
                }
            } else if (blocksRes.status === 401) {
                // Auth required - stop trying
                // Auth required, stopping sync
                setLoading(null)
                return
            }

            // Fetch schedule items
            const scheduleRes = await fetch('/api/schedule')
            let scheduleData = { success: false, data: [] }
            if (scheduleRes.ok) {
                try {
                    scheduleData = await scheduleRes.json()
                } catch {
                    scheduleData = { success: false, data: [] }
                }
            }

            // Count focus sessions from localStorage
            const stored = localStorage.getItem('focusSessions')
            const sessions = stored ? JSON.parse(stored) : []

            setStats({
                studyBlocks: blocksData.success ? (blocksData.data?.length || 0) : 0,
                scheduleItems: scheduleData.success ? (scheduleData.data?.length || 0) : 0,
                focusSessions: sessions.length,
            })

            setLastSync(new Date())
            fetchedOnceRef.current = true
        } catch (error) {
            console.error('[CalendarExport] Error fetching calendar data:', error)
        } finally {
            setLoading(null)
        }
    }

    useEffect(() => {
        // Only fetch once on mount
        if (!fetchedOnceRef.current) {
            fetchedOnceRef.current = true
            refreshData()
        }
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    const exportComprehensive = async () => {
        if (loading) return
        setLoading('comprehensive')
        try {
            const [blocksRes, scheduleRes] = await Promise.all([
                fetch('/api/blocks'),
                fetch('/api/schedule'),
            ])

            let blocksData = { success: false, data: [] }
            let scheduleData = { success: false, data: [] }

            // Check auth error
            if (blocksRes.status === 401 || scheduleRes.status === 401) {
                toast.error('Authentication required. Please log in.')
                setLoading(null)
                return
            }

            if (blocksRes.ok) {
                try { blocksData = await blocksRes.json() } catch { blocksData = { success: false, data: [] } }
            }
            if (scheduleRes.ok) {
                try { scheduleData = await scheduleRes.json() } catch { scheduleData = { success: false, data: [] } }
            }

            const blocks = blocksData.success ? (blocksData.data || []) : []
            const scheduleItems = scheduleData.success ? (scheduleData.data || []) : []

            if (blocks.length === 0 && scheduleItems.length === 0) {
                toast.error('No schedule data to export. Add some blocks or schedule items first!')
                setLoading(null)
                return
            }

            const blocksEvents = generateWeeklyBlocksICal(blocks)
            const scheduleEvents = generateScheduleItemsICal(scheduleItems, icalCategory)
            const allEvents: CalendarEvent[] = [...scheduleEvents, ...blocksEvents]

            const icalContent = generateComprehensiveICal(blocks, scheduleItems, icalCategory)
            const blob = new Blob([icalContent], { type: 'text/calendar' })
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = 'my-full-schedule.ics'
            link.click()
            URL.revokeObjectURL(url)

            toast.success(`Exported ${allEvents.length} events!`)
        } catch (error) {
            console.error('Error exporting comprehensive calendar:', error)
            toast.error('Failed to export calendar')
        } finally {
            setLoading(null)
        }
    }

    const exportWeeklyBlocks = async () => {
        if (loading) return
        setLoading('blocks')
        try {
            const response = await fetch('/api/blocks')
            let data = { success: false, data: [] }
            if (response.ok) {
                try { data = await response.json() } catch { data = { success: false, data: [] } }
            }

            if (response.status === 401) {
                toast.error('Authentication required. Please log in.')
                setLoading(null)
                return
            }

            if (data.success && data.data && data.data.length > 0) {
                const blocks = data.data
                const events = generateWeeklyBlocksICal(blocks)
                downloadICalFile(events, `weekly-${study.toLowerCase()}-blocks.ics`)
                toast.success(`Exported ${blocks.length} ${study.toLowerCase()} blocks!`)
            } else {
                toast.error(`No ${study.toLowerCase()} blocks to export`)
            }
        } catch (error) {
            console.error('Error exporting blocks:', error)
            toast.error('Failed to export calendar')
        } finally {
            setLoading(null)
        }
    }

    const exportUniversitySchedule = async () => {
        setLoading('university')
        try {
            const response = await fetch('/api/schedule')
            let data = { success: false, data: [] }
            if (response.ok) {
                try { data = await response.json() } catch { data = { success: false, data: [] } }
            }

            if (data.success && data.data && data.data.length > 0) {
                const events = generateScheduleItemsICal(data.data, icalCategory)
                downloadICalFile(events, `${schedule.toLowerCase()}.ics`)
                toast.success(`Exported ${data.data.length} ${className.toLowerCase()}s!`)
            } else {
                toast.error(`No ${schedule.toLowerCase()} to export`)
            }
        } catch (error) {
            console.error('Error exporting schedule:', error)
            toast.error('Failed to export calendar')
        } finally {
            setLoading(null)
        }
    }

    const exportFocusSessions = async () => {
        setLoading('sessions')
        try {
            const stored = localStorage.getItem('focusSessions')
            const sessions = stored ? JSON.parse(stored) : []

            if (sessions.length > 0) {
                const formattedSessions = sessions.slice(0, 30).map((s: { id: string; duration: number; completedAt: string; goalName?: string }) => ({
                    id: s.id,
                    durationMinutes: s.duration,
                    startTime: s.completedAt,
                    completedAt: s.completedAt,
                    goalName: s.goalName,
                }))

                const icalContent = generateFocusSessionsICal(formattedSessions)
                const blob = new Blob([icalContent], { type: 'text/calendar' })
                const url = URL.createObjectURL(blob)
                const link = document.createElement('a')
                link.href = url
                link.download = 'focus-sessions.ics'
                link.click()
                URL.revokeObjectURL(url)

                toast.success(`${sessions.length} focus sessions exported!`)
            } else {
                toast.error('No focus sessions to export')
            }
        } catch (error) {
            console.error('Error exporting sessions:', error)
            toast.error('Failed to export calendar')
        } finally {
            setLoading(null)
        }
    }

    const generateICalFromEvents = (events: CalendarEvent[]): string => {
        const lines: string[] = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Daily Schedule App//EN',
            `X-WR-CALNAME:${study} Blocks`,
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH',
        ]

        events.forEach(event => {
            const formatDate = (d: Date) => format(d, "yyyyMMdd'T'HHmmss")
            const escape = (t: string) => t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')

            lines.push('BEGIN:VEVENT')
            lines.push(`UID:${event.id}@daily-schedule`)
            lines.push(`DTSTAMP:${formatDate(new Date())}`)
            lines.push(`DTSTART:${formatDate(event.start)}`)
            lines.push(`DTEND:${formatDate(event.end)}`)
            lines.push(`SUMMARY:${escape(event.title)}`)
            if (event.description) lines.push(`DESCRIPTION:${escape(event.description)}`)
            lines.push('END:VEVENT')
        })

        lines.push('END:VCALENDAR')
        return lines.join('\r\n')
    }

    if (compact) {
        return (
            <div className="flex gap-2">
                <button
                    onClick={exportComprehensive}
                    disabled={loading === 'comprehensive'}
                    className="px-3 py-1.5 text-xs bg-secondary rounded-lg hover:bg-secondary/80 transition-colors disabled:opacity-50"
                >
                    {loading === 'comprehensive' ? '...' : '📅 Export Full'}
                </button>
            </div>
        )
    }

    const totalEvents = stats.studyBlocks + (stats.scheduleItems * 12) // Schedule repeats weekly

    const content = (
        <>
            <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-lg flex items-center gap-2">
                    <span>📅</span> Calendar Export
                </h3>
                <button
                    onClick={refreshData}
                    disabled={loading === 'refresh'}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                >
                    🔄 {loading === 'refresh' ? 'Syncing...' : 'Sync'}
                </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="bg-secondary/50 rounded-lg p-2 text-center">
                    <p className="text-lg font-bold">{stats.studyBlocks}</p>
                    <p className="text-[10px] text-muted-foreground">{study} Blocks</p>
                </div>
                <div className="bg-secondary/50 rounded-lg p-2 text-center">
                    <p className="text-lg font-bold">{stats.scheduleItems}</p>
                    <p className="text-[10px] text-muted-foreground">{className}s/Week</p>
                </div>
                <div className="bg-secondary/50 rounded-lg p-2 text-center">
                    <p className="text-lg font-bold">{stats.focusSessions}</p>
                    <p className="text-[10px] text-muted-foreground">Focus Sessions</p>
                </div>
            </div>

            <p className="text-sm text-muted-foreground mb-4">
                Export your schedule to Google Calendar, Apple Calendar, or any iCal-compatible app.
                {totalEvents > 0 && ` You'll get ~${totalEvents} events.`}
            </p>

            <div className="space-y-3">
                <button
                    onClick={exportComprehensive}
                    disabled={loading === 'comprehensive'}
                    className="w-full py-3 px-4 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                    {loading === 'comprehensive' ? (
                        'Generating...'
                    ) : (
                        <>
                            <span>🚀</span>
                            Export Full Schedule
                        </>
                    )}
                </button>

                <div className="grid grid-cols-2 gap-2">
                    <button
                        onClick={exportWeeklyBlocks}
                        disabled={loading === 'blocks'}
                        className="py-2 px-3 bg-secondary text-foreground rounded-lg text-sm font-medium hover:bg-secondary/80 transition-colors disabled:opacity-50"
                    >
                        {loading === 'blocks' ? '...' : `📚 ${study} Blocks`}
                    </button>

                    <button
                        onClick={exportUniversitySchedule}
                        disabled={loading === 'university'}
                        className="py-2 px-3 bg-secondary text-foreground rounded-lg text-sm font-medium hover:bg-secondary/80 transition-colors disabled:opacity-50"
                    >
                        {loading === 'university' ? '...' : `📅 ${schedule}`}
                    </button>
                </div>

                <button
                    onClick={exportFocusSessions}
                    disabled={loading === 'sessions'}
                    className="w-full py-2 px-4 bg-secondary text-foreground rounded-lg text-sm font-medium hover:bg-secondary/80 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                    {loading === 'sessions' ? (
                        'Generating...'
                    ) : (
                        <>
                            <span>🍅</span>
                            Export Focus Sessions
                        </>
                    )}
                </button>
            </div>

            {lastSync && (
                <p className="text-[10px] text-muted-foreground mt-3 text-center">
                    Last synced: {lastSync.toLocaleTimeString()}
                </p>
            )}
        </>
    )

    if (embedded) {
        return <div className="space-y-1">{content}</div>
    }

    return (
        <div className="bg-card rounded-2xl p-5 border border-border">
            {content}
        </div>
    )
}

function format(date: Date, formatStr: string): string {
    const d = new Date(date)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const hours = String(d.getHours()).padStart(2, '0')
    const minutes = String(d.getMinutes()).padStart(2, '0')
    const seconds = String(d.getSeconds()).padStart(2, '0')
    
    return formatStr
        .replace('yyyy', String(year))
        .replace('MM', month)
        .replace('dd', day)
        .replace('HH', hours)
        .replace('mm', minutes)
        .replace('ss', seconds)
        .replace('T', '')
}
