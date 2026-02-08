/**
 * Data export utilities for CSV and PDF
 */

interface Goal {
    name: string
    type: string
    status: string
    currentStreak: number
    longestStreak: number
    progressValue: number
    targetValue: number | null
}

interface FocusSession {
    goalName: string | null
    duration: number
    completedAt: string
}

/**
 * Export goals data to CSV format
 */
export function exportGoalsToCSV(goals: Goal[]): string {
    const headers = ['Name', 'Type', 'Status', 'Current Streak', 'Longest Streak', 'Progress', 'Target']
    const rows = goals.map(g => [
        g.name,
        g.type,
        g.status,
        g.currentStreak.toString(),
        g.longestStreak.toString(),
        g.progressValue.toString(),
        g.targetValue?.toString() || 'N/A'
    ])

    return [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n')
}

/**
 * Export focus sessions to CSV format
 */
export function exportSessionsToCSV(sessions: FocusSession[]): string {
    const headers = ['Goal', 'Duration (min)', 'Completed At']
    const rows = sessions.map(s => [
        s.goalName || 'General Focus',
        s.duration.toString(),
        new Date(s.completedAt).toLocaleString()
    ])

    return [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n')
}

/**
 * Download a string as a file
 */
export function downloadFile(content: string, filename: string, mimeType: string = 'text/csv') {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
}

/**
 * Export combined stats report
 */
export function exportStatsReport(data: {
    goals: Goal[],
    sessions: FocusSession[],
    totalXP: number,
}): string {
    const date = new Date().toLocaleDateString()
    let report = `Learning OS Progress Report - ${date}\n\n`

    report += `=== OVERVIEW ===\n`
    report += `Total XP: ${data.totalXP}\n`
    report += `Active Goals: ${data.goals.filter(g => g.status === 'ACTIVE').length}\n`
    report += `Focus Sessions: ${data.sessions.length}\n`
    report += `Total Focus Time: ${data.sessions.reduce((sum, s) => sum + s.duration, 0)} minutes\n\n`

    report += `=== GOALS ===\n`
    data.goals.forEach(g => {
        report += `\n${g.name} (${g.type})\n`
        report += `  Status: ${g.status}\n`
        report += `  Streak: ${g.currentStreak} days (Best: ${g.longestStreak})\n`
        if (g.targetValue) {
            report += `  Progress: ${g.progressValue}/${g.targetValue}\n`
        }
    })

    report += `\n=== RECENT FOCUS SESSIONS ===\n`
    data.sessions.slice(0, 10).forEach(s => {
        report += `${s.goalName || 'General'} - ${s.duration}min - ${new Date(s.completedAt).toLocaleDateString()}\n`
    })

    return report
}
