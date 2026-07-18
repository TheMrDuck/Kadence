import { format, addDays, startOfWeek, addWeeks } from 'date-fns'

export interface CalendarEvent {
    id: string
    title: string
    description?: string
    start: Date
    end: Date
    location?: string
    color?: string
    category?: 'study' | 'university' | 'focus'
}

function formatICalDate(date: Date): string {
    return format(date, "yyyyMMdd'T'HHmmss")
}

function escapeICalText(text: string): string {
    return text
        .replace(/\\/g, '\\\\')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,')
        .replace(/\n/g, '\\n')
}

export function generateICal(events: CalendarEvent[], calendarName = 'Daily Schedule'): string {
    const lines: string[] = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Daily Schedule App//EN',
        `X-WR-CALNAME:${escapeICalText(calendarName)}`,
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
    ]

    events.forEach(event => {
        lines.push('BEGIN:VEVENT')
        lines.push(`UID:${event.id}@daily-schedule`)
        lines.push(`DTSTAMP:${formatICalDate(new Date())}`)
        lines.push(`DTSTART:${formatICalDate(event.start)}`)
        lines.push(`DTEND:${formatICalDate(event.end)}`)
        lines.push(`SUMMARY:${escapeICalText(event.title)}`)
        
        if (event.description) {
            lines.push(`DESCRIPTION:${escapeICalText(event.description)}`)
        }
        
        if (event.location) {
            lines.push(`LOCATION:${escapeICalText(event.location)}`)
        }
        
        lines.push('END:VEVENT')
    })

    lines.push('END:VCALENDAR')
    return lines.join('\r\n')
}

export function downloadICalFile(events: CalendarEvent[], filename = 'daily-schedule.ics'): void {
    const icalContent = generateICal(events)
    const blob = new Blob([icalContent], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
}

export function generateComprehensiveICal(
    studyBlocks: Array<{
        id: string
        title: string
        date: string
        startTime?: string
        plannedMinutes: number
        goalName?: string
    }>,
    scheduleItems: Array<{
        id: string
        title: string
        dayOfWeek: string
        startTime: string
        endTime: string
        type?: string
    }>,
    category: 'study' | 'university' | 'focus' = 'university'
): string {
    const events: CalendarEvent[] = []

    // Convert weekly schedule items to recurring events
    const dayMap: Record<string, number> = {
        'Sunday': 0, 'Monday': 1, 'Tuesday': 2, 'Wednesday': 3,
        'Thursday': 4, 'Friday': 5, 'Saturday': 6
    }

    // Generate events for the current week
    const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 }) // Monday

    scheduleItems.forEach(item => {
        const dayIndex = dayMap[item.dayOfWeek]
        if (dayIndex === undefined) return

        // Create event for each week (next 12 weeks)
        for (let week = 0; week < 12; week++) {
            const eventDate = addWeeks(weekStart, week)
            eventDate.setDate(eventDate.getDate() + dayIndex)

            const [startHours, startMinutes] = item.startTime.split(':').map(Number)
            const [endHours, endMinutes] = item.endTime.split(':').map(Number)

            const start = new Date(eventDate)
            start.setHours(startHours, startMinutes, 0)

            const end = new Date(eventDate)
            end.setHours(endHours, endMinutes, 0)

            events.push({
                id: `schedule-${item.id}-week${week}`,
                title: item.title,
                description: item.type ? `Type: ${item.type}` : undefined,
                start,
                end,
                category,
            })
        }
    })

    // Add study blocks
    studyBlocks.forEach(block => {
        const date = new Date(block.date)
        let start: Date
        let end: Date

        if (block.startTime) {
            const [hours, minutes] = block.startTime.split(':').map(Number)
            start = new Date(date)
            start.setHours(hours, minutes, 0)
            end = new Date(start.getTime() + block.plannedMinutes * 60 * 1000)
        } else {
            start = new Date(date)
            start.setHours(9, 0, 0)
            end = new Date(start.getTime() + block.plannedMinutes * 60 * 1000)
        }

        events.push({
            id: `block-${block.id}`,
            title: block.title,
            description: block.goalName ? `Goal: ${block.goalName}` : undefined,
            start,
            end,
            category: 'study',
        })
    })

    return generateICal(events, 'My Full Schedule')
}

export function generateWeeklyBlocksICal(
    blocks: Array<{
        id: string
        title: string
        date: string
        startTime?: string
        plannedMinutes: number
        goalName?: string
    }>
): CalendarEvent[] {
    return blocks.map(block => {
        const date = new Date(block.date)
        let start: Date
        let end: Date

        if (block.startTime) {
            const [hours, minutes] = block.startTime.split(':').map(Number)
            start = new Date(date)
            start.setHours(hours, minutes, 0)
            end = new Date(start.getTime() + block.plannedMinutes * 60 * 1000)
        } else {
            start = new Date(date)
            start.setHours(9, 0, 0)
            end = new Date(start.getTime() + block.plannedMinutes * 60 * 1000)
        }

        return {
            id: `block-${block.id}`,
            title: block.title,
            description: block.goalName ? `Goal: ${block.goalName}` : undefined,
            start,
            end,
            category: 'study' as const,
        }
    })
}

export function generateScheduleItemsICal(
    items: Array<{
        id: string
        title: string
        dayOfWeek: string
        startTime: string
        endTime: string
        type?: string
    }>,
    category: 'study' | 'university' | 'focus' = 'university'
): CalendarEvent[] {
    const events: CalendarEvent[] = []
    const dayMap: Record<string, number> = {
        'Sunday': 0, 'Monday': 1, 'Tuesday': 2, 'Wednesday': 3,
        'Thursday': 4, 'Friday': 5, 'Saturday': 6
    }

    const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 })

    items.forEach(item => {
        const dayIndex = dayMap[item.dayOfWeek]
        if (dayIndex === undefined) return

        for (let week = 0; week < 12; week++) {
            const eventDate = addWeeks(weekStart, week)
            eventDate.setDate(eventDate.getDate() + dayIndex)

            const [startHours, startMinutes] = item.startTime.split(':').map(Number)
            const [endHours, endMinutes] = item.endTime.split(':').map(Number)

            const start = new Date(eventDate)
            start.setHours(startHours, startMinutes, 0)

            const end = new Date(eventDate)
            end.setHours(endHours, endMinutes, 0)

            events.push({
                id: `schedule-${item.id}-week${week}`,
                title: item.title,
                description: item.type ? `Type: ${item.type}` : undefined,
                start,
                end,
                category,
            })
        }
    })

    return events
}

export function generateFocusSessionsICal(
    sessions: Array<{
        id: string
        durationMinutes: number
        startTime: string
        completedAt: string
        goalName?: string
        note?: string
    }>
): string {
    const events: CalendarEvent[] = sessions.map(session => {
        const start = new Date(session.startTime)
        const end = new Date(start.getTime() + session.durationMinutes * 60 * 1000)

        return {
            id: `focus-${session.id}`,
            title: `Focus: ${session.goalName || 'General'}`,
            description: session.note || `${session.durationMinutes} min focus session`,
            start,
            end,
            category: 'focus',
        }
    })

    return generateICal(events, 'Focus Sessions')
}
